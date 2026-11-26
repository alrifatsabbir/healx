import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from '../models/User.js';
import { connectDB } from '../config/db.js';

dotenv.config({ path: ['.env.local', '.env'] });

export async function seedAdmin() {
    const adminEmail = process.env.ADMIN_EMAIL;
    const adminUsername = (process.env.ADMIN_USERNAME).toLowerCase();
    const adminPassword = process.env.ADMIN_PASSWORD;
    const adminName = process.env.ADMIN_NAME;

    const existingAdmin = await User.findOne({
        $or: [{ email: adminEmail }, { username: adminUsername }, { role: 'admin' }],
    });

    if (existingAdmin) {
        console.log(`[Seed] Admin user already exists: ${existingAdmin.username} (${existingAdmin.email})`);
        return existingAdmin;
    }

    const admin = await User.create({
        fullName: adminName,
        username: adminUsername,
        email: adminEmail,
        password: adminPassword,
        role: 'admin',
        phone: '+8801688525596',
        dateOfBirth: new Date('2006-09-25'),
        isEmailVerified: true,
        isActive: true,
    });

    console.log(`=================================================`);
    console.log(`  Super Admin Seeded Successfully!`);
    console.log(` • Username: ${admin.username}`);
    console.log(` • Email:    ${admin.email}`);
    console.log(` • Role:     ${admin.role}`);
    console.log(`=================================================`);

    return admin;
}

// Standalone execution support
if (process.argv[1] && process.argv[1].endsWith('adminSeed.js')) {
    connectDB()
        .then(() => seedAdmin())
        .then(() => {
            console.log('[Seed] Admin seed finished.');
            process.exit(0);
        })
        .catch((err) => {
            console.error('[Seed Error]', err);
            process.exit(1);
        });
}

