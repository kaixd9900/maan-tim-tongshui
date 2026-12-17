import { NextRequest, NextResponse } from 'next/server';
import { ensureDbReady } from '@/lib/db';

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const productId = Number(id);
    if (!Number.isInteger(productId) || productId <= 0) {
      return NextResponse.json({ error: '無效商品編號' }, { status: 400 });
    }

    const body = await request.json().catch(() => null);
    const inStock = body?.in_stock === true || body?.in_stock === 1 ? 1 : 0;

    const db = await ensureDbReady();
    const res = await db.execute({
      sql: `UPDATE products SET in_stock = ? WHERE id = ?`,
      args: [inStock, productId],
    });

    if (res.rowsAffected === 0) {
      return NextResponse.json({ error: '找不到此商品' }, { status: 404 });
    }

    return NextResponse.json({ id: productId, in_stock: inStock });
  } catch (err) {
    console.error('PATCH /api/staff/products/[id] error:', err);
    return NextResponse.json({ error: '更新庫存狀態失敗' }, { status: 500 });
  }
}
