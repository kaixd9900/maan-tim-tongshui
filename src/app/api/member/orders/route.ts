import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { ensureDbReady } from '@/lib/db';
import { hydrateOrdersWithItems } from '@/lib/order-queries';
import type { PointsLedgerEntry } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: '請先登入會員帳號' }, { status: 401 });
    }

    const db = await ensureDbReady();
    const ordersRes = await db.execute({
      sql: `SELECT * FROM orders WHERE user_id = ? ORDER BY id DESC LIMIT 30`,
      args: [user.id],
    });

    const orders = await hydrateOrdersWithItems(
      db,
      ordersRes.rows as Record<string, unknown>[]
    );

    const ledgerRes = await db.execute({
      sql: `SELECT id, user_id, order_id, delta_points, reason, created_at FROM points_ledger WHERE user_id = ? ORDER BY id DESC LIMIT 50`,
      args: [user.id],
    });

    const ledger: PointsLedgerEntry[] = ledgerRes.rows.map((r) => ({
      id: Number(r.id),
      user_id: Number(r.user_id),
      order_id: r.order_id === null || r.order_id === undefined ? null : Number(r.order_id),
      delta_points: Number(r.delta_points),
      reason: String(r.reason),
      created_at: String(r.created_at),
    }));

    return NextResponse.json({ orders, ledger });
  } catch (err) {
    console.error('GET /api/member/orders error:', err);
    return NextResponse.json(
      { error: '讀取會員訂單失敗' },
      { status: 500 }
    );
  }
}
