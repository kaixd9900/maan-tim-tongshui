import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { ensureDbReady } from '@/lib/db';
import { getOrderByCode } from '@/lib/order-queries';
import {
  SWEETNESS_OPTIONS,
  type CartTopping,
  type PaymentMethod,
  type SweetnessOption,
  type TemperatureOption,
} from '@/lib/types';

interface IncomingOrderItem {
  productId: number;
  quantity: number;
  temperature: TemperatureOption;
  sweetness: SweetnessOption;
  toppingIds?: number[];
  note?: string;
}

function getHongKongDateCode(): string {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Hong_Kong',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return formatter.format(new Date()).replace(/-/g, '');
}

async function nextPickupNumber(): Promise<string> {
  const db = await ensureDbReady();
  const res = await db.execute(`SELECT pickup_number FROM orders`);
  let maxNum = 101;
  for (const row of res.rows) {
    const raw = String(row.pickup_number || '');
    const match = /^A(\d+)$/.exec(raw);
    if (match) {
      const n = Number(match[1]);
      if (n > maxNum) maxNum = n;
    }
  }
  return `A${maxNum + 1}`;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ error: '無效的訂單資料' }, { status: 400 });
    }

    const currentUser = await getCurrentUser();

    const customerName = String(body.customerName || '').trim();
    const customerPhone = String(body.customerPhone || '').replace(/\s+/g, '').trim();
    const pickupSlot = String(body.pickupSlot || '盡快取餐（約 15–20 分鐘）').trim();
    const cutleryNeeded = body.cutleryNeeded === false || body.cutleryNeeded === 0 ? 0 : 1;
    const orderNote = String(body.orderNote || '').trim().slice(0, 200);
    const paymentMethod = String(body.paymentMethod || 'fps') as PaymentMethod;
    const redeemPoints = Number(body.redeemPoints || 0);
    const incomingItems = Array.isArray(body.items) ? (body.items as IncomingOrderItem[]) : [];

    if (customerName.length < 1 || customerName.length > 40) {
      return NextResponse.json({ error: '請填寫取餐人姓名或稱呼' }, { status: 400 });
    }
    if (!/^[456789]\d{7}$/.test(customerPhone)) {
      return NextResponse.json(
        { error: '請填寫有效的 8 位香港聯絡電話（例如 91234567）' },
        { status: 400 }
      );
    }
    if (!['card', 'fps', 'payme', 'ewallet'].includes(paymentMethod)) {
      return NextResponse.json({ error: '無效的付款方式' }, { status: 400 });
    }
    if (incomingItems.length === 0) {
      return NextResponse.json({ error: '外賣車不可為空，請先選擇糖水' }, { status: 400 });
    }

    const db = await ensureDbReady();

    // Load products & toppings from DB to enforce server-side prices and availability
    const prodRes = await db.execute(`SELECT * FROM products`);
    const productById = new Map<number, Record<string, unknown>>();
    for (const r of prodRes.rows) {
      productById.set(Number(r.id), r as Record<string, unknown>);
    }

    const topRes = await db.execute(`SELECT * FROM toppings WHERE in_stock = 1`);
    const toppingById = new Map<number, CartTopping>();
    for (const r of topRes.rows) {
      toppingById.set(Number(r.id), {
        id: Number(r.id),
        name_zh: String(r.name_zh),
        price_hkd: Number(r.price_hkd),
      });
    }

    let subtotalHkd = 0;
    const preparedItems: {
      productId: number;
      productName: string;
      unitPriceHkd: number;
      quantity: number;
      temperature: TemperatureOption;
      sweetness: SweetnessOption;
      toppings: CartTopping[];
      itemNote: string;
      lineTotalHkd: number;
    }[] = [];

    for (const rawItem of incomingItems) {
      const productId = Number(rawItem.productId);
      const quantity = Math.floor(Number(rawItem.quantity));
      if (!Number.isInteger(productId) || quantity < 1 || quantity > 20) {
        return NextResponse.json({ error: '訂單商品數量不正確（每項最多 20 份）' }, { status: 400 });
      }

      const product = productById.get(productId);
      if (!product) {
        return NextResponse.json({ error: '部分糖水項目已不存在，請重新整理餐牌' }, { status: 400 });
      }
      if (Number(product.in_stock) !== 1) {
        return NextResponse.json(
          { error: `「${String(product.name_zh)}」暫時售罄，請移除後再落單` },
          { status: 400 }
        );
      }

      let allowedTemps: TemperatureOption[] = ['hot'];
      try {
        const parsed = JSON.parse(String(product.allowed_temps));
        if (Array.isArray(parsed) && parsed.length > 0) {
          allowedTemps = parsed as TemperatureOption[];
        }
      } catch {
        allowedTemps = ['hot'];
      }

      const temperature: TemperatureOption = allowedTemps.includes(rawItem.temperature)
        ? rawItem.temperature
        : (String(product.default_temp) as TemperatureOption);

      const sweetness: SweetnessOption = SWEETNESS_OPTIONS.includes(rawItem.sweetness)
        ? rawItem.sweetness
        : '少甜';

      const uniqueToppingIds = Array.from(
        new Set((Array.isArray(rawItem.toppingIds) ? rawItem.toppingIds : []).map(Number))
      );
      const chosenToppings: CartTopping[] = [];
      let toppingsSum = 0;

      for (const tid of uniqueToppingIds) {
        const foundTopping = toppingById.get(tid);
        if (foundTopping) {
          chosenToppings.push(foundTopping);
          toppingsSum += foundTopping.price_hkd;
        }
      }

      const unitBasePrice = Number(product.price_hkd);
      const lineTotal = (unitBasePrice + toppingsSum) * quantity;
      subtotalHkd += lineTotal;

      preparedItems.push({
        productId,
        productName: String(product.name_zh),
        unitPriceHkd: unitBasePrice,
        quantity,
        temperature,
        sweetness,
        toppings: chosenToppings,
        itemNote: String(rawItem.note || '').trim().slice(0, 100),
        lineTotalHkd: lineTotal,
      });
    }

    // Validate member points redemption (50 points = HK$5, multiples of 50)
    let validRedeemPoints = 0;
    let discountHkd = 0;

    if (redeemPoints > 0) {
      if (!currentUser) {
        return NextResponse.json({ error: '請先登入會員先可使用積分扣減' }, { status: 401 });
      }
      if (!Number.isInteger(redeemPoints) || redeemPoints % 50 !== 0) {
        return NextResponse.json({ error: '兌換積分須為 50 分之倍數' }, { status: 400 });
      }
      if (redeemPoints > currentUser.points) {
        return NextResponse.json({ error: '你的會員積分不足以進行今次兌換' }, { status: 400 });
      }
      const proposedDiscount = (redeemPoints / 50) * 5;
      if (proposedDiscount >= subtotalHkd) {
        return NextResponse.json(
          { error: '積分扣減金額不可大於或等於商品總額（最少需實付 HK$1）' },
          { status: 400 }
        );
      }
      validRedeemPoints = redeemPoints;
      discountHkd = proposedDiscount;
    }

    const totalHkd = subtotalHkd - discountHkd;
    const pointsEarned = currentUser ? Math.floor(totalHkd / 10) : 0;

    const dateCode = getHongKongDateCode();
    const randSuffix = crypto.randomBytes(2).toString('hex').toUpperCase();
    const orderCode = `MT-${dateCode}-${randSuffix}`;
    const pickupNumber = await nextPickupNumber();

    const orderInsert = await db.execute({
      sql: `
        INSERT INTO orders (
          order_code, pickup_number, user_id, customer_name, customer_phone,
          pickup_slot, cutlery_needed, order_note,
          subtotal_hkd, points_redeemed, discount_hkd, total_hkd, points_earned,
          payment_method, payment_status, order_status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', 'pending_payment')
      `,
      args: [
        orderCode,
        pickupNumber,
        currentUser ? currentUser.id : null,
        customerName,
        customerPhone,
        pickupSlot,
        cutleryNeeded,
        orderNote,
        subtotalHkd,
        validRedeemPoints,
        discountHkd,
        totalHkd,
        pointsEarned,
        paymentMethod,
      ],
    });

    const newOrderId = Number(orderInsert.lastInsertRowid);

    for (const item of preparedItems) {
      await db.execute({
        sql: `
          INSERT INTO order_items (
            order_id, product_id, product_name, unit_price_hkd, quantity,
            temperature, sweetness, toppings_json, item_note, line_total_hkd
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `,
        args: [
          newOrderId,
          item.productId,
          item.productName,
          item.unitPriceHkd,
          item.quantity,
          item.temperature,
          item.sweetness,
          JSON.stringify(item.toppings),
          item.itemNote,
          item.lineTotalHkd,
        ],
      });
    }

    const createdOrder = await getOrderByCode(db, orderCode);
    return NextResponse.json({ order: createdOrder }, { status: 201 });
  } catch (err) {
    console.error('POST /api/orders error:', err);
    return NextResponse.json(
      { error: '建立外賣訂單失敗，請稍後再試' },
      { status: 500 }
    );
  }
}
