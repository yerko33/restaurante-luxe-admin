import crypto from 'crypto';
import type { SessionUser, UserRole } from './types.js';

export const SESSION_COOKIE_NAME = 'luxe_admin_session';

interface SessionPayload extends SessionUser {
  exp: number;
}

function getSessionSecret(): string {
  return process.env.AUTH_SECRET || 'luxe-admin-session-secret-2026';
}

export function authenticateUser(email: string, password: string): SessionUser | null {
  const normalized = email.trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD || 'admin123';
  const receptionistPassword = process.env.RECEPTIONIST_PASSWORD || 'recepcion123';

  if (normalized === 'admin@luxe.com' && password === adminPassword) {
    return {
      id: 'usr-admin',
      email: 'admin@luxe.com',
      name: 'Alexander Sterling (Administrador)',
      role: 'admin',
    };
  }

  if (normalized === 'recepcion@luxe.com' && password === receptionistPassword) {
    return {
      id: 'usr-recepcion',
      email: 'recepcion@luxe.com',
      name: 'Sofía Valdés (Recepcionista)',
      role: 'receptionist',
    };
  }

  return null;
}

export function signSessionToken(user: SessionUser): string {
  const payload: SessionPayload = {
    ...user,
    exp: Date.now() + 1000 * 60 * 60 * 24 * 7,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token: string | undefined): SessionUser | null {
  if (!token) return null;
  const [encoded, sig] = token.split('.');
  if (!encoded || !sig) return null;

  const expected = crypto
    .createHmac('sha256', getSessionSecret())
    .update(encoded)
    .digest('base64url');

  if (sig.length !== expected.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;

  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as SessionPayload;
    if (parsed.exp < Date.now()) return null;
    return {
      id: parsed.id,
      email: parsed.email,
      name: parsed.name,
      role: parsed.role as UserRole,
    };
  } catch {
    return null;
  }
}

export function parseCookie(cookieHeader: string | undefined, name: string): string | undefined {
  if (!cookieHeader) return undefined;
  const parts = cookieHeader.split(';');
  for (const part of parts) {
    const [k, ...rest] = part.trim().split('=');
    if (k === name) {
      return decodeURIComponent(rest.join('='));
    }
  }
  return undefined;
}
