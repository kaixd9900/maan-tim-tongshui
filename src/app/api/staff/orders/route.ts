import { NextResponse } from 'next/server';
import { ensureDbReady } from '@/lib/db';
import { hydrateOrdersWithItems } from '@/lib/order-queries';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const db = await ensureDbReady();
    const ordersRes = await db.execute(
      `SELECT * FROM orders ORDER BY id DESC LIMIT 60`
    );
    const orders = await hydrateOrdersWithItems(
      db,
      ordersRes.rows as Record<string, unknown>[]
    );
    return NextResponse.json({ orders });
  } catch (err) {
    console.error('GET /api/staff/orders error:', err);
    return NextResponse.json({ error: '讀取接單列表失敗' }, { status: 500 });
  }
}
