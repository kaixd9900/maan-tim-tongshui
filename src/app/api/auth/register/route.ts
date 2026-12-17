import { NextRequest, NextResponse } from 'next/server';
import {
  createSessionForUser,
  hashPassword,
  mapUserRow,
  setSessionCookie,
} from '@/lib/auth';
import { ensureDbReady } from '@/lib/db';

const WELCOME_POINTS = 50;

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ error: '請提供有效註冊資料' }, { status: 400 });
    }

    const name = String(body.name || '').trim();
    const email = String(body.email || '').trim().toLowerCase();
    const phone = String(body.phone || '').replace(/\s+/g, '').trim();
    const password = String(body.password || '');

    if (name.length < 2 || name.length > 40) {
      return NextResponse.json({ error: '請輸入真實姓名或稱呼（2–40 字）' }, { status: 400 });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: '請輸入有效的電郵地址' }, { status: 400 });
    }
    if (!/^[456789]\d{7}$/.test(phone)) {
      return NextResponse.json(
        { error: '請輸入 8 位香港手提／聯絡電話（例如 91234567）' },
        { status: 400 }
      );
    }
    if (password.length < 6) {
      return NextResponse.json({ error: '密碼長度需至少 6 個字元' }, { status: 400 });
    }

    const db = await ensureDbReady();

    const existing = await db.execute({
      sql: `SELECT id FROM users WHERE email = ? LIMIT 1`,
      args: [email],
    });
    if (existing.rows.length > 0) {
      return NextResponse.json(
        { error: '此電郵已經註冊，請直接登入或更換電郵' },
        { status: 409 }
      );
    }

    const passwordHash = hashPassword(password);

    const insertRes = await db.execute({
      sql: `
        INSERT INTO users (name, email, phone, password_hash, points, default_sweetness, default_temp)
        VALUES (?, ?, ?, ?, ?, '少甜', 'hot')
      `,
      args: [name, email, phone, passwordHash, WELCOME_POINTS],
    });

    const newUserId = Number(insertRes.lastInsertRowid);

    await db.execute({
      sql: `INSERT INTO points_ledger (user_id, order_id, delta_points, reason) VALUES (?, NULL, ?, ?)`,
      args: [newUserId, WELCOME_POINTS, '新會員迎新獎賞'],
    });

    const userRes = await db.execute({
      sql: `SELECT id, name, email, phone, points, default_sweetness, default_temp, created_at FROM users WHERE id = ? LIMIT 1`,
      args: [newUserId],
    });

    const user = mapUserRow(userRes.rows[0] as Record<string, unknown>);
    const { rawToken, expiresAt } = await createSessionForUser(db, user.id);
    await setSessionCookie(rawToken, expiresAt);

    return NextResponse.json({ user }, { status: 201 });
  } catch (err) {
    console.error('POST /api/auth/register error:', err);
    return NextResponse.json(
      { error: '會員註冊失敗，請稍後再試' },
      { status: 500 }
    );
  }
}
