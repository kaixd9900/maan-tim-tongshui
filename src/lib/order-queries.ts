import type { Client } from '@libsql/client';
import type {
  CartTopping,
  Order,
  OrderItem,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  SweetnessOption,
  TemperatureOption,
} from './types';

function safeParseToppings(raw: unknown): CartTopping[] {
  if (typeof raw !== 'string') return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function mapOrderRow(row: Record<string, unknown>, items: OrderItem[] = []): Order {
  return {
    id: Number(row.id),
    order_code: String(row.order_code),
    pickup_number: String(row.pickup_number),
    user_id: row.user_id === null || row.user_id === undefined ? null : Number(row.user_id),
    customer_name: String(row.customer_name),
    customer_phone: String(row.customer_phone),
    pickup_slot: String(row.pickup_slot),
    cutlery_needed: Number(row.cutlery_needed),
    order_note: String(row.order_note || ''),
    subtotal_hkd: Number(row.subtotal_hkd),
    points_redeemed: Number(row.points_redeemed),
    discount_hkd: Number(row.discount_hkd),
    total_hkd: Number(row.total_hkd),
    points_earned: Number(row.points_earned),
    payment_method: String(row.payment_method) as PaymentMethod,
    payment_status: String(row.payment_status) as PaymentStatus,
    payment_reference: row.payment_reference ? String(row.payment_reference) : null,
    order_status: String(row.order_status) as OrderStatus,
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
    items,
  };
}

export function mapOrderItemRow(row: Record<string, unknown>): OrderItem {
  return {
    id: Number(row.id),
    order_id: Number(row.order_id),
    product_id: Number(row.product_id),
    product_name: String(row.product_name),
    unit_price_hkd: Number(row.unit_price_hkd),
    quantity: Number(row.quantity),
    temperature: String(row.temperature) as TemperatureOption,
    sweetness: String(row.sweetness) as SweetnessOption,
    toppings: safeParseToppings(row.toppings_json),
    item_note: String(row.item_note || ''),
    line_total_hkd: Number(row.line_total_hkd),
  };
}

export async function getOrderByCode(
  db: Client,
  orderCode: string
): Promise<Order | null> {
  const orderRes = await db.execute({
    sql: `SELECT * FROM orders WHERE order_code = ? LIMIT 1`,
    args: [orderCode],
  });
  if (orderRes.rows.length === 0) return null;

  const orderRow = orderRes.rows[0] as Record<string, unknown>;
  const itemsRes = await db.execute({
    sql: `SELECT * FROM order_items WHERE order_id = ? ORDER BY id ASC`,
    args: [Number(orderRow.id)],
  });

  const items = itemsRes.rows.map((r) => mapOrderItemRow(r as Record<string, unknown>));
  return mapOrderRow(orderRow, items);
}

export async function hydrateOrdersWithItems(
  db: Client,
  orderRows: Record<string, unknown>[]
): Promise<Order[]> {
  if (orderRows.length === 0) return [];
  const orderIds = orderRows.map((r) => Number(r.id));
  const placeholders = orderIds.map(() => '?').join(',');

  const itemsRes = await db.execute({
    sql: `SELECT * FROM order_items WHERE order_id IN (${placeholders}) ORDER BY id ASC`,
    args: orderIds,
  });

  const itemsByOrderId = new Map<number, OrderItem[]>();
  for (const rawItem of itemsRes.rows) {
    const item = mapOrderItemRow(rawItem as Record<string, unknown>);
    const list = itemsByOrderId.get(item.order_id) || [];
    list.push(item);
    itemsByOrderId.set(item.order_id, list);
  }

  return orderRows.map((row) =>
    mapOrderRow(row, itemsByOrderId.get(Number(row.id)) || [])
  );
}
