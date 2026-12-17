import { NextRequest, NextResponse } from 'next/server';
import { ensureDbReady } from '@/lib/db';
import { getOrderByCode } from '@/lib/order-queries';

export const dynamic = 'force-dynamic';

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ orderCode: string }> }
) {
  try {
    const { orderCode } = await context.params;
    const db = await ensureDbReady();
    const order = await getOrderByCode(db, orderCode);

    if (!order) {
      return NextResponse.json({ error: '找不到此取餐訂單' }, { status: 404 });
    }

    return NextResponse.json({ order });
  } catch (err) {
    console.error('GET /api/orders/[orderCode] error:', err);
    return NextResponse.json({ error: '讀取訂單詳情失敗' }, { status: 500 });
  }
}
