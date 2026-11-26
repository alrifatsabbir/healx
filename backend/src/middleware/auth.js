import jwt from 'jsonwebtoken';
import { getCookie, setCookie, deleteCookie } from 'hono/cookie';
import User from '../models/User.js';
import dotenv from 'dotenv';

dotenv.config({ path: ['.env.local', '.env'] });

export const AUTH_COOKIE_NAME = 'healiix_auth';

const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET && process.env.NODE_ENV === 'production') {
    throw new Error('FATAL SECURITY CONFIGURATION: JWT_SECRET environment variable is missing in production.');
}
export const ACTIVE_JWT_SECRET = JWT_SECRET || 'healiix-dev-local-jwt-secret-do-not-use-in-production';

export function generateToken(userId, role) {
    return jwt.sign({ id: userId, role }, ACTIVE_JWT_SECRET, {
        expiresIn: '7d',
    });
}

function getCookieSecurityOptions(c) {
    const isHttps =
        c.req.header('x-forwarded-proto') === 'https' ||
        c.req.url.startsWith('https://') ||
        process.env.NODE_ENV === 'production';

    return {
        httpOnly: true,
        path: '/',
        secure: isHttps,
        sameSite: isHttps ? 'None' : 'Lax',
    };
}

export function setAuthCookie(c, token) {
    setCookie(c, AUTH_COOKIE_NAME, token, {
        ...getCookieSecurityOptions(c),
        maxAge: 60 * 60 * 24 * 7, // 7 days matching JWT expiry
    });
}

export function clearAuthCookie(c) {
    deleteCookie(c, AUTH_COOKIE_NAME, getCookieSecurityOptions(c));
}

export function extractAuthToken(c) {
    const authHeader = c.req.header('authorization') || c.req.header('Authorization');
    if (authHeader && authHeader.startsWith('Bearer ')) {
        return authHeader.split(' ')[1];
    }
    return getCookie(c, AUTH_COOKIE_NAME) || null;
}

// Middleware: Verify JWT (Bearer header OR HttpOnly Cookie) and attach user to context
export async function requireAuth(c, next) {
    const token = extractAuthToken(c);

    if (!token) {
        return c.json({
            success: false,
            message: 'Access denied. Authentication token missing.',
        }, 401);
    }

    try {
        const decoded = jwt.verify(token, ACTIVE_JWT_SECRET);
        const user = await User.findById(decoded.id).select('-password');

        if (!user || !user.isActive) {
            return c.json({
                success: false,
                message: 'User account not found or deactivated.',
            }, 401);
        }

        c.set('user', user);
        await next();
    } catch (err) {
        return c.json({
            success: false,
            message: 'Invalid or expired authentication token.',
        }, 401);
    }
}

// Middleware: Restrict access by roles (e.g. requireRole('admin', 'doctor'))
export function requireRole(...roles) {
    return async (c, next) => {
        const user = c.get('user');
        if (!user || !roles.includes(user.role)) {
            return c.json({
                success: false,
                message: `Forbidden. Requires one of roles: ${roles.join(', ')}`,
            }, 403);
        }
        await next();
    };
}

