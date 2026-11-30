import mongoose from 'mongoose';
import { computeDefaultFollowUpFee, getDoctorHierarchyRank } from '../utils/doctorUtils.js';

const chamberSchema = new mongoose.Schema({
    hospitalName: {
        type: String,
        required: true,
        trim: true,
    },
    address: {
        type: String,
        required: true,
    },
    city: {
        type: String,
        required: true,
    },
    district: {
        type: String,
        required: true,
        default: 'Dhaka',
    },
    fee: {
        type: Number,
        required: true,
        default: 1000,
    },
    followUpFee: {
        type: Number,
        min: 0,
    },
    followUpWindowDays: {
        type: Number,
        default: 30,
        min: 1,
        max: 90,
    },
    visitingDays: [{
        type: String,
    }],
    visitingHours: {
        type: String,
    },
    contactPhone: {
        type: String,
        trim: true,
        default: '',
    },
    mapUrl: {
        type: String,
        trim: true,
        default: '',
    },
    slots: [{
        type: String,
    }],
});

const doctorSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
    },
    username: {
        type: String,
        required: [true, 'Doctor username is required'],
        unique: true,
        lowercase: true,
        trim: true,
        match: [/^[a-z0-9_.-]+$/, 'Username can only contain lowercase letters, numbers, underscores, dashes, and periods'],
    },
    name: {
        type: String,
        required: true,
        trim: true,
    },
    email: {
        type: String,
        required: true,
        lowercase: true,
    },
    phone: {
        type: String,
        required: true,
    },
    dateOfBirth: {
        type: Date,
        required: true,
    },
    bmdcNumber: {
        type: String,
        required: [true, 'BMDC Registration Number is required'],
        unique: true,
        trim: true,
    },
    specialty: {
        type: String,
        required: [true, 'Primary specialty is required'],
        trim: true,
    },
    subSpecialties: [{
        type: String,
    }],
    degrees: [{
        type: String,
    }],
    experienceYears: {
        type: Number,
        default: 1,
    },
    about: {
        type: String,
        default: '',
    },
    designation: {
        type: String,
        default: 'Consultant Specialist',
    },
    currentWorkplace: {
        type: String,
        default: '',
    },
    photoUrl: {
        type: String,
        default: '', 
        validate: {
            validator: (v) => !v || !v.startsWith('data:image'),
            message: 'Base64 image is not allowed. Images must be hosted on Cloudinary as WebP.',
        },
    },
    bmdcCertImageUrl: {
        type: String,
        default: '',
        validate: {
            validator: (v) => !v || !v.startsWith('data:image'),
            message: 'Base64 image is not allowed. Images must be hosted on Cloudinary as WebP.',
        },
    },
    govtIdType: {
        type: String,
        enum: ['NID', 'Passport', 'Driving License', 'Other'],
        default: 'NID',
    },
    govtIdImageUrl: {
        type: String,
        default: '',
        validate: {
            validator: (v) => !v || !v.startsWith('data:image'),
            message: 'Base64 image is not allowed. Images must be hosted on Cloudinary as WebP.',
        },
    },
    degreeCertImageUrl: {
        type: String,
        default: '',
        validate: {
            validator: (v) => !v || !v.startsWith('data:image'),
            message: 'Base64 image is not allowed. Images must be hosted on Cloudinary as WebP.',
        },
    },
    chambers: [chamberSchema],
    rating: {
        type: Number,
        default: 0,
        min: 0,
        max: 5,
    },
    totalReviews: {
        type: Number,
        default: 0,
    },
    isVerified: {
        type: Boolean,
        default: false,
    },
    verificationStatus: {
        type: String,
        enum: ['pending', 'approved', 'rejected'],
        default: 'pending',
    },
    verificationNotes: {
        type: String,
        default: '',
    },
    gender: {
        type: String,
        enum: ['Male', 'Female', 'Other'],
        default: 'Male',
    },
    hierarchyRank: {
        type: Number,
        default: 7,
        index: true,
    },
}, {
    timestamps: true,
});

doctorSchema.pre('save', function () {
    this.hierarchyRank = getDoctorHierarchyRank(this).tier;
    if (Array.isArray(this.chambers)) {
        for (const ch of this.chambers) {
            if (ch.followUpFee === undefined || ch.followUpFee === null) {
                ch.followUpFee = computeDefaultFollowUpFee(ch.fee);
            }
            if (!ch.followUpWindowDays) {
                ch.followUpWindowDays = 30;
            }
        }
    }
});

doctorSchema.index({
    username: 1,
    name: 'text',
    specialty: 'text',
    bmdcNumber: 1,
});

export const Doctor = mongoose.model('Doctor', doctorSchema);
export default Doctor;
