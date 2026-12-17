import { NextRequest, NextResponse } from 'next/server';
import { ensureDbReady } from '@/lib/db';
import { getOrderByCode } from '@/lib/order-queries';
import type { OrderStatus } from '@/lib/types';

const ALLOWED_STATUSES: OrderStatus[] = [
  'confirmed',
  'preparing',
  'ready',
  'completed',
  'cancelled',
];

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ orderCode: string }> }
) {
  try {
    const { orderCode } = await context.params;
    const body = await request.json().catch(() => null);
    const status = String(body?.status || '') as OrderStatus;

    if (!ALLOWED_STATUSES.includes(status)) {
      return NextResponse.json({ error: '無效的訂單狀態' }, { status: 400 });
    }

    const db = await ensureDbReady();
    const existing = await getOrderByCode(db, orderCode);
    if (!existing) {
      return NextResponse.json({ error: '找不到此訂單' }, { status: 404 });
    }

    await db.execute({
      sql: `UPDATE orders SET order_status = ?, updated_at = datetime('now') WHERE order_code = ?`,
      args: [status, orderCode],
    });

    const updated = await getOrderByCode(db, orderCode);
    return NextResponse.json({ order: updated });
  } catch (err) {
    console.error('PATCH /api/staff/orders/[orderCode] error:', err);
    return NextResponse.json({ error: '更新訂單狀態失敗' }, { status: 500 });
  }
}
