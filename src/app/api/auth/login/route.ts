import { NextRequest, NextResponse } from 'next/server';
import {
  createSessionForUser,
  mapUserRow,
  setSessionCookie,
  verifyPassword,
} from '@/lib/auth';
import { ensureDbReady } from '@/lib/db';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ error: '請提供電郵及密碼' }, { status: 400 });
    }

    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');

    if (!email || !password) {
      return NextResponse.json({ error: '請輸入電郵地址和密碼' }, { status: 400 });
    }

    const db = await ensureDbReady();
    const userRes = await db.execute({
      sql: `
        SELECT id, name, email, phone, password_hash, points, default_sweetness, default_temp, created_at
        FROM users
        WHERE email = ?
        LIMIT 1
      `,
      args: [email],
    });

    if (userRes.rows.length === 0) {
      return NextResponse.json({ error: '電郵或密碼不正確' }, { status: 401 });
    }

    const row = userRes.rows[0] as Record<string, unknown>;
    const valid = verifyPassword(password, String(row.password_hash));
    if (!valid) {
      return NextResponse.json({ error: '電郵或密碼不正確' }, { status: 401 });
    }

    const user = mapUserRow(row);
    const { rawToken, expiresAt } = await createSessionForUser(db, user.id);
    await setSessionCookie(rawToken, expiresAt);

    return NextResponse.json({ user });
  } catch (err) {
    console.error('POST /api/auth/login error:', err);
    return NextResponse.json(
      { error: '登入時發生錯誤，請稍後再試' },
      { status: 500 }
    );
  }
}
