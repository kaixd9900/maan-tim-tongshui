import crypto from 'node:crypto';
import { cookies } from 'next/headers';
import type { Client } from '@libsql/client';
import { hashSessionToken } from './crypto';
import { ensureDbReady } from './db';
import type { SweetnessOption, TemperatureOption, User } from './types';

export { hashPassword, verifyPassword, hashSessionToken } from './crypto';

export const SESSION_COOKIE_NAME = 'tongshui_session';
const SESSION_TTL_DAYS = 14;

export async function createSessionForUser(
  db: Client,
  userId: number
): Promise<{ rawToken: string; expiresAt: Date }> {
  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashSessionToken(rawToken);
  const expiresAt = new Date(Date.now() + SESSION_TTL_DAYS * 24 * 60 * 60 * 1000);

  await db.execute({
    sql: `INSERT INTO sessions (user_id, token_hash, expires_at) VALUES (?, ?, ?)`,
    args: [userId, tokenHash, expiresAt.toISOString()],
  });

  return { rawToken, expiresAt };
}

export async function setSessionCookie(rawToken: string, expiresAt: Date): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, rawToken, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production' && process.env.ALLOW_INSECURE_LOCAL_COOKIE !== 'true' && Boolean(process.env.VERCEL || process.env.CF_PAGES),
    path: '/',
    expires: expiresAt,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, '', {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  });
}

export function mapUserRow(row: Record<string, unknown>): User {
  return {
    id: Number(row.id),
    name: String(row.name),
    email: String(row.email),
    phone: String(row.phone),
    points: Number(row.points),
    default_sweetness: (String(row.default_sweetness) as SweetnessOption) || '少甜',
    default_temp: (String(row.default_temp) as TemperatureOption) || 'hot',
    created_at: String(row.created_at),
  };
}

export async function getCurrentUser(): Promise<User | null> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!rawToken) return null;

  const db = await ensureDbReady();
  const tokenHash = hashSessionToken(rawToken);

  const result = await db.execute({
    sql: `
      SELECT u.id, u.name, u.email, u.phone, u.points, u.default_sweetness, u.default_temp, u.created_at, s.expires_at
      FROM sessions s
      JOIN users u ON u.id = s.user_id
      WHERE s.token_hash = ?
      LIMIT 1
    `,
    args: [tokenHash],
  });

  if (result.rows.length === 0) return null;

  const row = result.rows[0] as Record<string, unknown>;
  const expiresAt = new Date(String(row.expires_at));
  if (Number.isNaN(expiresAt.getTime()) || expiresAt.getTime() < Date.now()) {
    await db.execute({
      sql: `DELETE FROM sessions WHERE token_hash = ?`,
      args: [tokenHash],
    });
    return null;
  }

  return mapUserRow(row);
}

export async function revokeCurrentSession(): Promise<void> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (rawToken) {
    const db = await ensureDbReady();
    const tokenHash = hashSessionToken(rawToken);
    await db.execute({
      sql: `DELETE FROM sessions WHERE token_hash = ?`,
      args: [tokenHash],
    });
  }
  await clearSessionCookie();
}
