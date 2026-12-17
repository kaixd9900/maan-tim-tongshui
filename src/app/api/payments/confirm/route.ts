import { NextRequest, NextResponse } from 'next/server';
import { ensureDbReady } from '@/lib/db';
import { getOrderByCode } from '@/lib/order-queries';
import { paymentProvider } from '@/lib/payment-provider';
import type { PaymentMethod } from '@/lib/types';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ error: '請提供付款確認資料' }, { status: 400 });
    }

    const orderCode = String(body.orderCode || '').trim();
    if (!orderCode) {
      return NextResponse.json({ error: '缺少訂單編號' }, { status: 400 });
    }

    const db = await ensureDbReady();
    const order = await getOrderByCode(db, orderCode);
    if (!order) {
      return NextResponse.json({ error: '找不到相關訂單' }, { status: 404 });
    }

    if (order.payment_status === 'paid') {
      return NextResponse.json({
        order,
        payment: {
          success: true,
          reference: order.payment_reference || '',
          providerLabel: '已完成付款',
          paidAt: order.updated_at,
          alreadyPaid: true,
        },
      });
    }

    const method = (
      body.paymentMethod && ['card', 'fps', 'payme', 'ewallet'].includes(String(body.paymentMethod))
        ? String(body.paymentMethod)
        : order.payment_method
    ) as PaymentMethod;

    const paymentResult = await paymentProvider.confirmPayment({
      orderCode: order.order_code,
      amountHkd: order.total_hkd,
      method,
      details: body.paymentDetails,
    });

    if (!paymentResult.success) {
      return NextResponse.json(
        { error: paymentResult.errorMessage || '付款驗證失敗' },
        { status: 400 }
      );
    }

    // Atomic guard so concurrent requests cannot double-award or double-deduct points
    const updateRes = await db.execute({
      sql: `
        UPDATE orders
        SET payment_method = ?,
            payment_status = 'paid',
            payment_reference = ?,
            order_status = 'confirmed',
            updated_at = datetime('now')
        WHERE id = ? AND payment_status = 'pending'
      `,
      args: [method, paymentResult.reference, order.id],
    });

    if (updateRes.rowsAffected === 1 && order.user_id !== null) {
      if (order.points_redeemed > 0) {
        await db.execute({
          sql: `UPDATE users SET points = MAX(0, points - ?) WHERE id = ?`,
          args: [order.points_redeemed, order.user_id],
        });
        await db.execute({
          sql: `INSERT INTO points_ledger (user_id, order_id, delta_points, reason) VALUES (?, ?, ?, ?)`,
          args: [
            order.user_id,
            order.id,
            -order.points_redeemed,
            `自取訂單 #${order.pickup_number} 積分扣減`,
          ],
        });
      }

      if (order.points_earned > 0) {
        await db.execute({
          sql: `UPDATE users SET points = points + ? WHERE id = ?`,
          args: [order.points_earned, order.user_id],
        });
        await db.execute({
          sql: `INSERT INTO points_ledger (user_id, order_id, delta_points, reason) VALUES (?, ?, ?, ?)`,
          args: [
            order.user_id,
            order.id,
            order.points_earned,
            `自取訂單 #${order.pickup_number} 消費積分`,
          ],
        });
      }
    }

    const updatedOrder = await getOrderByCode(db, orderCode);
    return NextResponse.json({ order: updatedOrder, payment: paymentResult });
  } catch (err) {
    console.error('POST /api/payments/confirm error:', err);
    return NextResponse.json(
      { error: '處理模擬付款時發生錯誤' },
      { status: 500 }
    );
  }
}
