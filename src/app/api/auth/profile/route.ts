import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser, mapUserRow } from '@/lib/auth';
import { ensureDbReady } from '@/lib/db';
import { SWEETNESS_OPTIONS, type SweetnessOption, type TemperatureOption } from '@/lib/types';

export async function PATCH(request: NextRequest) {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser) {
      return NextResponse.json({ error: '請先登入會員帳號' }, { status: 401 });
    }

    const body = await request.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ error: '無效的更新資料' }, { status: 400 });
    }

    const name = String(body.name ?? currentUser.name).trim();
    const phone = String(body.phone ?? currentUser.phone).replace(/\s+/g, '').trim();
    const defaultSweetness = String(
      body.default_sweetness ?? currentUser.default_sweetness
    ) as SweetnessOption;
    const defaultTemp = String(
      body.default_temp ?? currentUser.default_temp
    ) as TemperatureOption;

    if (name.length < 2 || name.length > 40) {
      return NextResponse.json({ error: '稱呼長度需為 2–40 字' }, { status: 400 });
    }
    if (!/^[456789]\d{7}$/.test(phone)) {
      return NextResponse.json({ error: '請輸入有效 8 位香港電話號碼' }, { status: 400 });
    }
    if (!SWEETNESS_OPTIONS.includes(defaultSweetness)) {
      return NextResponse.json({ error: '無效的甜度選項' }, { status: 400 });
    }
    if (defaultTemp !== 'hot' && defaultTemp !== 'cold') {
      return NextResponse.json({ error: '無效的冷熱選項' }, { status: 400 });
    }

    const db = await ensureDbReady();
    await db.execute({
      sql: `
        UPDATE users
        SET name = ?, phone = ?, default_sweetness = ?, default_temp = ?
        WHERE id = ?
      `,
      args: [name, phone, defaultSweetness, defaultTemp, currentUser.id],
    });

    const updatedRes = await db.execute({
      sql: `SELECT id, name, email, phone, points, default_sweetness, default_temp, created_at FROM users WHERE id = ? LIMIT 1`,
      args: [currentUser.id],
    });

    const user = mapUserRow(updatedRes.rows[0] as Record<string, unknown>);
    return NextResponse.json({ user });
  } catch (err) {
    console.error('PATCH /api/auth/profile error:', err);
    return NextResponse.json({ error: '更新會員資料失敗' }, { status: 500 });
  }
}
