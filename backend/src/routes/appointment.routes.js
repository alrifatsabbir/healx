import { Hono } from 'hono';
import Appointment from '../models/Appointment.js';
import Doctor from '../models/Doctor.js';
import { requireAuth, extractAuthToken, ACTIVE_JWT_SECRET } from '../middleware/auth.js';
import {
    sendAppointmentEmail,
    sendDoctorNewBookingEmail,
    sendAppointmentStatusEmail,
} from '../config/mailer.js';
import { computeDefaultFollowUpFee } from '../utils/doctorUtils.js';

const appointment = new Hono();

// Helper to generate unique booking reference
function generateBookingRef() {
    return `HLX-${Math.floor(10000 + Math.random() * 90000)}`;
}

// POST /api/appointments/book - Create live appointment
appointment.post('/book', async (c) => {
    try {
        const body = await c.req.json();
        const {
            doctorId,
            hospitalName,
            appointmentDate,
            timeSlot,
            patientName,
            patientPhone,
            patientEmail,
            patientAge,
            patientGender,
            symptomsDescription,
            prescriptionUrl,
            consultationFee,
            visitType = 'initial',
        } = body;

        if (!doctorId || !appointmentDate || !timeSlot || !patientName || !patientPhone) {
            return c.json({
                success: false,
                message: 'Doctor, date, time slot, patient name, and phone are required.',
            }, 400);
        }

        const doctor = await Doctor.findById(doctorId);
        if (!doctor) {
            return c.json({ success: false, message: 'Selected doctor not found.' }, 404);
        }

        // Try to get logged-in user if Bearer token or HttpOnly cookie is present
        let patientId = null;
        const optToken = extractAuthToken(c);
        if (optToken) {
            try {
                const jwt = (await import('jsonwebtoken')).default;
                const decoded = jwt.verify(optToken, ACTIVE_JWT_SECRET);
                patientId = decoded.id;
            } catch (_) {}
        }

        const bookingRef = generateBookingRef();
        const normalizedVisitType = visitType === 'followup' ? 'followup' : 'initial';
        const matchedChamber = (doctor.chambers || []).find(
            (ch) => hospitalName && ch.hospitalName?.toLowerCase() === hospitalName.toLowerCase()
        ) || doctor.chambers?.[0];
        const baseInitialFee = matchedChamber?.fee || 1000;
        const baseFollowUpFee = matchedChamber?.followUpFee ?? computeDefaultFollowUpFee(baseInitialFee);
        const authoritativeFee = normalizedVisitType === 'followup'
            ? baseFollowUpFee
            : (matchedChamber ? baseInitialFee : (Number(consultationFee) || baseInitialFee));

        const newAppointment = await Appointment.create({
            bookingRef,
            patientId,
            doctorId: doctor._id,
            doctorName: doctor.name,
            doctorUsername: doctor.username || '',
            doctorPhoto: doctor.photoUrl || '',
            hospitalName: hospitalName || (doctor.chambers[0]?.hospitalName || 'Main Chamber'),
            appointmentDate: new Date(appointmentDate),
            timeSlot,
            patientName,
            patientPhone,
            patientEmail: patientEmail || '',
            patientAge: patientAge ? Number(patientAge) : undefined,
            patientGender,
            symptomsDescription: symptomsDescription || '',
            prescriptionUrl: prescriptionUrl || '',
            visitType: normalizedVisitType,
            consultationFee: authoritativeFee,
            status: 'pending',
        });

        // Trigger confirmation email to patient & booking alert to doctor
        const emailTasks = [];
        if (patientEmail) {
            emailTasks.push(sendAppointmentEmail({
                to: patientEmail,
                patientName,
                doctorName: doctor.name,
                bookingRef,
                date: appointmentDate,
                slot: timeSlot,
                hospitalName: newAppointment.hospitalName,
                fee: newAppointment.consultationFee,
            }));
        }
        if (doctor.email) {
            emailTasks.push(sendDoctorNewBookingEmail({
                to: doctor.email,
                doctorName: doctor.name,
                patientName,
                patientPhone,
                bookingRef,
                date: appointmentDate,
                slot: timeSlot,
                symptoms: symptomsDescription,
            }));
        }
        if (emailTasks.length) Promise.all(emailTasks).catch(console.error);

        return c.json({
            success: true,
            message: 'Appointment booked successfully.',
            bookingRef,
            appointment: newAppointment,
        }, 201);
    } catch (err) {
        return c.json({ success: false, message: err.message }, 500);
    }
});

// GET /api/appointments/my - Get user's appointments
appointment.get('/my', requireAuth, async (c) => {
    try {
        const user = c.get('user');
        const appointments = await Appointment.find({
            $or: [{ patientId: user._id }, { patientEmail: user.email }, { patientPhone: user.phone }],
        }).sort({ appointmentDate: -1 }).lean();

        // Backfill doctorUsername / doctorPhoto for legacy appointments created before these fields existed
        const needsBackfill = appointments.filter(a => (!a.doctorUsername || !a.doctorPhoto) && a.doctorId);
        if (needsBackfill.length) {
            const ids = [...new Set(needsBackfill.map(a => a.doctorId.toString()))];
            const doctors = await Doctor.find({ _id: { $in: ids } }).select('_id username photoUrl').lean();
            const docMap = Object.fromEntries(doctors.map(d => [d._id.toString(), d]));
            for (const a of appointments) {
                const d = docMap[a.doctorId?.toString()];
                if (d) {
                    if (!a.doctorUsername) a.doctorUsername = d.username || '';
                    if (!a.doctorPhoto) a.doctorPhoto = d.photoUrl || '';
                }
            }
        }

        return c.json({
            success: true,
            count: appointments.length,
            appointments,
        });
    } catch (err) {
        return c.json({ success: false, message: err.message }, 500);
    }
});

// GET /api/appointments/doctor-appointments - For doctors
appointment.get('/doctor-appointments', requireAuth, async (c) => {
    try {
        const user = c.get('user');
        const doctor = await Doctor.findOne({ userId: user._id });

        if (!doctor) {
            return c.json({ success: false, message: 'Doctor profile not associated with this account.' }, 404);
        }

        const appointments = await Appointment.find({ doctorId: doctor._id })
            .sort({ appointmentDate: 1, timeSlot: 1 })
            .lean();

        return c.json({
            success: true,
            count: appointments.length,
            appointments,
        });
    } catch (err) {
        return c.json({ success: false, message: err.message }, 500);
    }
});

// PATCH /api/appointments/:id/status - Update booking status (SEC-03 Fix: Strict Ownership & Role Check)
const handleAppointmentStatus = async (c) => {
    try {
        const user = c.get('user');
        const id = c.req.param('id');
        const { status, cancelledReason } = await c.req.json();

        if (!['pending', 'confirmed', 'completed', 'cancelled'].includes(status)) {
            return c.json({ success: false, message: 'Invalid status value.' }, 400);
        }

        const appt = await Appointment.findById(id);
        if (!appt) {
            return c.json({ success: false, message: 'Appointment not found.' }, 404);
        }

        // Authorization check
        const isAdmin = user.role === 'admin';
        let isDoctor = false;
        if (user.role === 'doctor') {
            const doctor = await Doctor.findOne({ userId: user._id });
            if (doctor && appt.doctorId && appt.doctorId.toString() === doctor._id.toString()) {
                isDoctor = true;
            }
        }
        const isPatient = (appt.patientId && appt.patientId.toString() === user._id.toString()) ||
                          (appt.patientEmail && user.email && appt.patientEmail.toLowerCase() === user.email.toLowerCase()) ||
                          (appt.patientPhone && user.phone && appt.patientPhone === user.phone);

        if (!isAdmin && !isDoctor && !isPatient) {
            return c.json({
                success: false,
                message: 'Forbidden. You are not authorized to update this appointment status.',
            }, 403);
        }

        // Patients are only authorized to cancel their appointments
        if (isPatient && !isDoctor && !isAdmin) {
            if (status !== 'cancelled') {
                return c.json({
                    success: false,
                    message: 'Patients are only permitted to cancel appointments.',
                }, 403);
            }
        }

        appt.status = status;
        if (cancelledReason) appt.cancelledReason = cancelledReason;
        await appt.save();

        if (appt.patientEmail && ['confirmed', 'completed', 'cancelled'].includes(status)) {
            sendAppointmentStatusEmail({
                to: appt.patientEmail,
                patientName: appt.patientName,
                doctorName: appt.doctorName,
                bookingRef: appt.bookingRef,
                status,
                date: appt.appointmentDate,
                slot: appt.timeSlot,
                reason: cancelledReason || '',
            }).catch(console.error);
        }

        return c.json({
            success: true,
            message: `Appointment status updated to ${status}.`,
            appointment: appt,
        });
    } catch (err) {
        return c.json({ success: false, message: err.message }, 500);
    }
};

appointment.patch('/:id/status', requireAuth, handleAppointmentStatus);
appointment.post('/:id/status', requireAuth, handleAppointmentStatus);

export default appointment;

