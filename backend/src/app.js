import './polyfill.js';
import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { serveStatic } from '@hono/node-server/serve-static';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import env from './config/env.js';
import { connectDB } from './config/db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const FRONTEND_DIR = path.resolve(__dirname, '../../frontend');
import authRoutes from './routes/auth.routes.js';
import doctorRoutes from './routes/doctor.routes.js';
import appointmentRoutes from './routes/appointment.routes.js';
import reviewRoutes from './routes/review.routes.js';
import uploadRoutes from './routes/upload.routes.js';
import profileRoutes from './routes/profile.routes.js';
import contactRoutes from './routes/contact.routes.js';
import adminRoutes from './routes/admin.routes.js';
import notificationRoutes from './routes/notification.routes.js';
import botRoutes from './routes/bot.routes.js';
import { requireAuth, requireRole } from './middleware/auth.js';

export const app = new Hono();

// ============================================================================
// 1. DEFENSIVE HTTP SECURITY HEADERS (OWASP Recommended)
// ============================================================================
app.use('*', async (c, next) => {
    await next();
    c.res.headers.set('X-Frame-Options', 'DENY');
    c.res.headers.set('X-Content-Type-Options', 'nosniff');
    c.res.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
    c.res.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    if (env.isProduction) {
        c.res.headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    }
});

// ============================================================================
// 2. RESILIENT STRICT CORS WHITELIST (SEC-07 Fix)
// ============================================================================
const ALLOWED_ORIGIN_SET = new Set([
    'https://healiix.vercel.app',
    'https://healiix.alrifatsabbir.me',
    'http://localhost:5500',
    'http://127.0.0.1:5500',
    'http://localhost:5000',
    'http://127.0.0.1:5000',
    'http://localhost:3000',
    'http://127.0.0.1:3000',
    ...(env.ALLOWED_ORIGINS || []),
].filter(Boolean));

app.use('*', cors({
    origin: (origin) => {
        if (!origin) return 'http://localhost:5500';
        if (ALLOWED_ORIGIN_SET.has(origin) || origin.endsWith('.vercel.app')) {
            return origin;
        }
        return null; // Reject untrusted origins
    },
    allowMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'X-Mail-Bridge-Secret'],
    exposeHeaders: ['Content-Length'],
    credentials: true,
}));

// ============================================================================
// 3. IN-MEMORY SLIDING WINDOW RATE LIMITER (SEC-10 Fix)
// ============================================================================
const rateLimitStore = new Map();
function rateLimit({ windowMs = 60000, max = 30, message = 'Too many requests. Please slow down.' }) {
    return async (c, next) => {
        const ip = c.req.header('x-forwarded-for')?.split(',')[0].trim() || '127.0.0.1';
        const key = `${c.req.path}:${ip}`;
        const now = Date.now();
        const record = rateLimitStore.get(key) || { count: 0, resetAt: now + windowMs };

        if (now > record.resetAt) {
            record.count = 0;
            record.resetAt = now + windowMs;
        }

        record.count += 1;
        rateLimitStore.set(key, record);

        if (record.count > max) {
            c.res.headers.set('Retry-After', String(Math.ceil((record.resetAt - now) / 1000)));
            return c.json({ success: false, message }, 429);
        }
        await next();
    };
}

// Rate Limiting sensitive endpoints
app.use('/api/auth/login', rateLimit({ windowMs: 15 * 60 * 1000, max: 10, message: 'Too many login attempts. Please try again after 15 minutes.' }));
app.use('/api/auth/admin-login', rateLimit({ windowMs: 15 * 60 * 1000, max: 5, message: 'Too many admin login attempts. Please wait 15 minutes.' }));
app.use('/api/auth/patient/send-otp', rateLimit({ windowMs: 10 * 60 * 1000, max: 5, message: 'Too many OTP requests. Please wait 10 minutes.' }));
app.use('/api/auth/doctor/step-1', rateLimit({ windowMs: 10 * 60 * 1000, max: 5, message: 'Too many OTP requests. Please wait 10 minutes.' }));
app.use('/api/auth/forgot-password', rateLimit({ windowMs: 15 * 60 * 1000, max: 5, message: 'Too many password reset requests. Please wait 15 minutes.' }));
app.use('/api/auth/reset-password', rateLimit({ windowMs: 15 * 60 * 1000, max: 5, message: 'Too many verification attempts. Please wait 15 minutes.' }));
app.use('/api/contact', rateLimit({ windowMs: 15 * 60 * 1000, max: 5, message: 'Too many contact inquiries submitted. Please wait 15 minutes.' }));

// Logger middleware
app.use('*', async (c, next) => {
    const start = Date.now();
    await next();
    const ms = Date.now() - start;
    console.log(`[HTTP] ${c.req.method} ${c.req.url} -> ${c.res.status} (${ms}ms)`);
});

// Database Auto-Connect Middleware (For Serverless Vercel & Persistent Node)
app.use('/api/*', async (c, next) => {
    // Never block CORS preflight OPTIONS requests with DB connection
    if (c.req.method === 'OPTIONS' || c.req.path === '/api/diagnostic') {
        return next();
    }
    try {
        await connectDB();
    } catch (dbErr) {
        console.error('Database connection failed:', dbErr.message);
        return c.json({ error: 'Database unavailable', message: dbErr.message }, 503);
    }
    await next();
});

// Root & Healthcheck
app.get('/', (c) => {
    return c.json({
        service: 'HealiiX Healthcare & Doctor Directory API',
        status: 'online',
        version: '1.0.0',
        routes: {
            patientProfile: '/u/:username',
            doctorProfile: '/d/:username',
            adminProfile: '/admin/profile',
            api: '/api',
            doctors: '/api/doctors',
            auth: '/api/auth',
        },
    });
});

// Diagnostic endpoint to inspect environment (SEC-08 Fix: Restricted strictly to Administrator)
app.get('/api/diagnostic', requireAuth, requireRole('admin'), async (c) => {
    const hasUri = !!process.env.MONGODB_URI;
    const uriPrefix = process.env.MONGODB_URI ? process.env.MONGODB_URI.substring(0, 20) + '...' : 'MISSING';
    const hasJwt = !!process.env.JWT_SECRET;
    const hasCloudinary = !!process.env.CLOUDINARY_CLOUD_NAME;
    let dbStatus = 'disconnected';
    let dbError = null;

    try {
        const start = Date.now();
        await connectDB();
        dbStatus = `connected (${Date.now() - start}ms)`;
    } catch (err) {
        dbStatus = 'failed';
        dbError = err.message;
    }

    const mailerInfo = {
        hasMailerHost: !!process.env.MAILER_HOST,
        mailerHost: process.env.MAILER_HOST || 'NOT SET',
        mailerPort: process.env.MAILER_PORT || 'NOT SET',
        hasMailerUser: !!process.env.MAILER_USER,
        mailerUser: process.env.MAILER_USER ? process.env.MAILER_USER.substring(0, 6) + '...' : 'NOT SET',
        hasMailerPass: !!process.env.MAILER_PASSWORD,
        hasEmailUser: !!process.env.EMAIL_USER,
        disableMail: process.env.DISABLE_MAIL || 'false',
    };

    return c.json({
        timestamp: new Date().toISOString(),
        hasUri,
        uriPrefix,
        hasJwt,
        hasCloudinary,
        dbStatus,
        dbError,
        mailer: mailerInfo,
    });
});

app.get('/health', (c) => {
    return c.json({ status: 'healthy', timestamp: new Date().toISOString() });
});

// Mount API routes under /api (Dedicated API Routers FIRST)
app.route('/api/auth', authRoutes);
app.route('/api/doctors', doctorRoutes);
app.route('/api/appointments', appointmentRoutes);
app.route('/api/reviews', reviewRoutes);
app.route('/api/upload', uploadRoutes);
app.route('/api/contact', contactRoutes);
app.route('/api/admin', adminRoutes);
app.route('/api/notifications', notificationRoutes);
app.route('/api/bot', botRoutes);

// Direct clean profile & vanity URLs: /u/:username, /d/:username, /admin/*
app.route('/', profileRoutes);

// Serve Frontend Static Files cleanly from root (/) and /frontend/* alias (if frontend exists in directory)
if (fs.existsSync(FRONTEND_DIR)) {
    const relativeFrontendPath = path.relative(process.cwd(), FRONTEND_DIR).replace(/\\/g, '/') || './';
    app.use('/frontend/*', serveStatic({
        root: relativeFrontendPath,
        rewriteRequestPath: (p) => p.replace(/^\/frontend/, ''),
    }));
    app.use('/*', serveStatic({ root: relativeFrontendPath }));
}

// 404 Fallback - Smart Content Negotiation (HTML 404 page for all non-API web navigation, JSON for API)
app.notFound((c) => {
    const isApi = c.req.path.startsWith('/api/');
    const isGet = c.req.method === 'GET';

    if (!isApi && isGet && fs.existsSync(FRONTEND_DIR)) {
        const notFoundPath = path.join(FRONTEND_DIR, '404.html');
        if (fs.existsSync(notFoundPath)) {
            const html = fs.readFileSync(notFoundPath, 'utf8');
            return c.html(html, 404);
        }
    }

    return c.json({
        success: false,
        message: `Endpoint ${c.req.path} not found on this server.`,
    }, 404);
});

// Global Error Handler
app.onError((err, c) => {
    console.error('[Unhandled Error]', err);
    return c.json({
        success: false,
        message: err.message || 'Internal Server Error',
    }, 500);
});

export default app;
