import { SignJWT, jwtVerify } from 'jose';
import type { Role } from '../db/schema.ts';

export const SESSION_COOKIE = 'pufo_session';
export const SESSION_MAX_AGE = 60 * 60 * 24 * 14; // 14 days

export type SessionPayload = { userId: number; role: Role };

function secretKey() {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error('SESSION_SECRET must be set to at least 32 characters (see .env.example).');
  }
  return new TextEncoder().encode(secret);
}

export async function signSession(payload: SessionPayload) {
  return new SignJWT({ role: payload.role })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(String(payload.userId))
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE}s`)
    .sign(secretKey());
}

export async function verifySession(token: string | undefined): Promise<SessionPayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secretKey(), { algorithms: ['HS256'] });
    const userId = Number(payload.sub);
    if (!Number.isInteger(userId) || typeof payload.role !== 'string') return null;
    return { userId, role: payload.role as Role };
  } catch {
    return null;
  }
}
