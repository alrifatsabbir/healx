import { Hono } from 'hono';
import Doctor from '../models/Doctor.js';
import User from '../models/User.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { sendDoctorApprovalStatusEmail } from '../config/mailer.js';
import { compressAndUploadToWebP } from '../utils/imageCompressor.js';
import {
    compareDoctorsByHierarchy,
    normalizeChamberFees,
    normalizeDoctorRecord,
} from '../utils/doctorUtils.js';

const doctor = new Hono();

// Defensive helper: Escape user input for safe RegExp usage (SEC-12 Fix)
function escapeRegex(str) {
    if (!str) return '';
    return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// GET /api/doctors - Search & filter doctors (Sorted by Professor > Assoc. Prof > Asst. Prof > Consultant > Experience)
doctor.get('/', async (c) => {
    try {
        const {
            q,
            specialty,
            district,
            city,
            minFee,
            maxFee,
            minFollowUpFee,
            maxFollowUpFee,
            followUpRange,
            sortBy = 'recommended',
            page = '1',
            limit = '20',
        } = c.req.query();

        // Public directory ONLY exposes verified doctors
        const filter = { isVerified: true, verificationStatus: 'approved' };

        // Free-text search on name, specialty, designation, or degrees (SEC-12 ReDoS Protected)
        if (q && q.trim()) {
            const regex = new RegExp(escapeRegex(q.trim()), 'i');
            filter.$or = [
                { name: regex },
                { specialty: regex },
                { designation: regex },
                { degrees: regex },
                { 'chambers.hospitalName': regex },
                { 'chambers.city': regex },
            ];
        }

        // Exact/partial specialty filter
        if (specialty && specialty.trim()) {
            filter.specialty = new RegExp(escapeRegex(specialty.trim()), 'i');
        }

        // District / City filter inside chambers
        if (district && district.trim()) {
            filter['chambers.district'] = new RegExp(escapeRegex(district.trim()), 'i');
        }
        if (city && city.trim()) {
            filter['chambers.city'] = new RegExp(escapeRegex(city.trim()), 'i');
        }

        // Initial consultation fee range filter
        if (minFee || maxFee) {
            filter['chambers.fee'] = {};
            if (minFee) filter['chambers.fee'].$gte = Number(minFee);
            if (maxFee) filter['chambers.fee'].$lte = Number(maxFee);
        }

        const rawDoctors = await Doctor.find(filter)
            .select('-bmdcCertImageUrl -govtIdImageUrl -degreeCertImageUrl -email -phone -dateOfBirth')
            .lean();

        let processed = rawDoctors.map(normalizeDoctorRecord);

        // Follow-up / Report check fee filter (within 1 month / 30 days)
        if (minFollowUpFee || maxFollowUpFee || (followUpRange && followUpRange !== 'all')) {
            processed = processed.filter((doc) => {
                const chambers = doc.chambers || [];
                const minFu = chambers.length
                    ? Math.min(...chambers.map((ch) => Number(ch.followUpFee ?? 0)))
                    : 500;
                const minInit = chambers.length
                    ? Math.min(...chambers.map((ch) => Number(ch.fee ?? 1000)))
                    : 1000;

                if (minFollowUpFee && minFu < Number(minFollowUpFee)) return false;
                if (maxFollowUpFee && minFu > Number(maxFollowUpFee)) return false;
                if (followUpRange === 'under_500' && minFu >= 500) return false;
                if (followUpRange === '500_800' && (minFu < 500 || minFu > 800)) return false;
                if (followUpRange === 'above_800' && minFu <= 800) return false;
                if (followUpRange === 'half_or_less' && minFu > minInit * 0.5) return false;
                return true;
            });
        }

        // Sorting options: default maintains Clinical Hierarchy (Professor > Assoc. Prof > Asst. Prof > Consultant > Experience)
        if (sortBy === 'fee_asc') {
            processed.sort((a, b) => {
                const fa = a.chambers.length ? Math.min(...a.chambers.map((ch) => ch.fee || 1000)) : 1000;
                const fb = b.chambers.length ? Math.min(...b.chambers.map((ch) => ch.fee || 1000)) : 1000;
                return fa - fb || compareDoctorsByHierarchy(a, b);
            });
        } else if (sortBy === 'fee_desc') {
            processed.sort((a, b) => {
                const fa = a.chambers.length ? Math.min(...a.chambers.map((ch) => ch.fee || 1000)) : 1000;
                const fb = b.chambers.length ? Math.min(...b.chambers.map((ch) => ch.fee || 1000)) : 1000;
                return fb - fa || compareDoctorsByHierarchy(a, b);
            });
        } else if (sortBy === 'followup_asc') {
            processed.sort((a, b) => {
                const fa = a.chambers.length ? Math.min(...a.chambers.map((ch) => ch.followUpFee ?? 500)) : 500;
                const fb = b.chambers.length ? Math.min(...b.chambers.map((ch) => ch.followUpFee ?? 500)) : 500;
                return fa - fb || compareDoctorsByHierarchy(a, b);
            });
        } else if (sortBy === 'experience') {
            processed.sort((a, b) => (Number(b.experienceYears) || 0) - (Number(a.experienceYears) || 0) || compareDoctorsByHierarchy(a, b));
        } else if (sortBy === 'rating') {
            processed.sort((a, b) => {
                const ra = (a.totalReviews > 0 ? Number(a.rating) : 0) || 0;
                const rb = (b.totalReviews > 0 ? Number(b.rating) : 0) || 0;
                return rb - ra || compareDoctorsByHierarchy(a, b);
            });
        } else if (sortBy === 'newest') {
            processed.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        } else {
            // 'recommended' / 'hierarchy': strict clinical seniority hierarchy + experience
            processed.sort(compareDoctorsByHierarchy);
        }

        const total = processed.length;
        const pageNum = Math.max(1, parseInt(page, 10));
        const limitNum = Math.max(1, parseInt(limit, 10));
        const skip = (pageNum - 1) * limitNum;
        const doctors = processed.slice(skip, skip + limitNum);

        return c.json({
            success: true,
            total,
            page: pageNum,
            pages: Math.ceil(total / limitNum),
            doctors,
        });
    } catch (err) {
        return c.json({ success: false, message: err.message }, 500);
    }
});

// GET /api/doctors/me/profile - Logged-in Doctor's own profile (for Doctor Dashboard)
doctor.get('/me/profile', requireAuth, requireRole('doctor', 'admin'), async (c) => {
    try {
        const user = c.get('user');
        const doc = await Doctor.findOne({ userId: user._id }).lean();
        if (!doc) {
            return c.json({ success: false, message: 'Doctor profile not found for this account.' }, 404);
        }
        return c.json({ success: true, doctor: doc });
    } catch (err) {
        return c.json({ success: false, message: err.message }, 500);
    }
});

// PUT /api/doctors/me/profile - Update Doctor Dashboard details, chambers, or WebP avatar
doctor.put('/me/profile', requireAuth, requireRole('doctor', 'admin'), async (c) => {
    try {
        const user = c.get('user');
        const body = await c.req.json();
        const doc = await Doctor.findOne({ userId: user._id });

        if (!doc) {
            return c.json({ success: false, message: 'Doctor profile not found.' }, 404);
        }

        const {
            name,
            designation,
            currentWorkplace,
            specialty,
            experienceYears,
            about,
            degrees,
            chambers,
            profileImage,
        } = body;

        if (name) {
            doc.name = name.trim();
            await User.findByIdAndUpdate(user._id, { fullName: doc.name });
        }
        if (designation !== undefined) doc.designation = designation;
        if (currentWorkplace !== undefined) doc.currentWorkplace = currentWorkplace;
        if (specialty) doc.specialty = specialty;
        if (experienceYears !== undefined) doc.experienceYears = Number(experienceYears);
        if (about !== undefined) doc.about = about;
        if (Array.isArray(degrees)) doc.degrees = degrees;
        if (Array.isArray(chambers)) doc.chambers = chambers.map(normalizeChamberFees);

        if (profileImage) {
            const url = await compressAndUploadToWebP(profileImage, {
                folder: 'healiix_doctors/avatars',
                maxWidth: 800,
                quality: 75,
            });
            doc.photoUrl = url;
            await User.findByIdAndUpdate(user._id, { avatar: url });
        }

        await doc.save();

        return c.json({
            success: true,
            message: 'Doctor dashboard profile updated successfully.',
            doctor: doc,
        });
    } catch (err) {
        return c.json({ success: false, message: err.message }, 500);
    }
});

// GET /api/doctors/:id - Single Doctor Public Details (Private certificates stripped)
doctor.get('/:id', async (c) => {
    try {
        const id = c.req.param('id');
        const doc = await Doctor.findById(id)
            .select('-bmdcCertImageUrl -govtIdImageUrl -degreeCertImageUrl -email -phone -dateOfBirth')
            .lean();

        if (!doc) {
            return c.json({ success: false, message: 'Doctor profile not found.' }, 404);
        }

        return c.json({
            success: true,
            doctor: doc,
        });
    } catch (err) {
        return c.json({ success: false, message: err.message }, 500);
    }
});

// POST /api/doctors - Create / Onboard Doctor Profile (Doctor or Admin only)
doctor.post('/', requireAuth, requireRole('doctor', 'admin'), async (c) => {
    try {
        const user = c.get('user');
        const body = await c.req.json();

        const existingDoc = await Doctor.findOne({
            $or: [{ userId: user._id }, { bmdcNumber: body.bmdcNumber }],
        });

        if (existingDoc) {
            return c.json({
                success: false,
                message: 'A doctor profile already exists with this user account or BMDC number.',
            }, 409);
        }

        const newDoctor = await Doctor.create({
            ...body,
            userId: user._id,
            name: body.name || user.fullName,
        });

        return c.json({
            success: true,
            message: 'Doctor profile registered successfully.',
            doctor: newDoctor,
        }, 201);
    } catch (err) {
        return c.json({ success: false, message: err.message }, 500);
    }
});

// PUT /api/doctors/:id - Update Doctor Profile
doctor.put('/:id', requireAuth, async (c) => {
    try {
        const user = c.get('user');
        const id = c.req.param('id');
        const body = await c.req.json();

        const doc = await Doctor.findById(id);
        if (!doc) {
            return c.json({ success: false, message: 'Doctor not found.' }, 404);
        }

        // Only the doctor themselves or an admin can update
        if (doc.userId.toString() !== user._id.toString() && user.role !== 'admin') {
            return c.json({ success: false, message: 'Unauthorized to update this profile.' }, 403);
        }

        // Whitelist editable fields strictly to prevent self-verification / rating tampering
        const allowedFields = [
            'name', 'designation', 'currentWorkplace', 'specialty',
            'subSpecialties', 'degrees', 'experienceYears', 'about',
            'chambers', 'phone', 'photoUrl'
        ];
        allowedFields.forEach((field) => {
            if (body[field] !== undefined) {
                doc[field] = body[field];
            }
        });
        await doc.save();

        return c.json({
            success: true,
            message: 'Doctor profile updated successfully.',
            doctor: doc,
        });
    } catch (err) {
        return c.json({ success: false, message: err.message }, 500);
    }
});

// PATCH /api/doctors/:id/verify - Admin verifies/rejects doctor & sends status email
doctor.patch('/:id/verify', requireAuth, requireRole('admin'), async (c) => {
    try {
        const id = c.req.param('id');
        const { status, reason = '' } = await c.req.json();

        if (!['approved', 'rejected'].includes(status)) {
            return c.json({ success: false, message: 'Status must be "approved" or "rejected".' }, 400);
        }

        const doc = await Doctor.findById(id);
        if (!doc) {
            return c.json({ success: false, message: 'Doctor profile not found.' }, 404);
        }

        doc.verificationStatus = status;
        doc.isVerified = status === 'approved';
        await doc.save();

        sendDoctorApprovalStatusEmail({
            to: doc.email,
            doctorName: doc.name,
            username: doc.username,
            status,
            reason,
        }).catch(console.error);

        return c.json({
            success: true,
            message: `Doctor @${doc.username} verification updated to ${status}. Notification email dispatched.`,
            doctor: doc,
        });
    } catch (err) {
        return c.json({ success: false, message: err.message }, 500);
    }
});

export default doctor;

