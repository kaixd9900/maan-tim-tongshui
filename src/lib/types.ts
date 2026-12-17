export type TemperatureOption = 'hot' | 'cold';

export type SweetnessOption = '正常甜' | '少甜' | '微甜' | '走甜';

export type PaymentMethod = 'card' | 'fps' | 'payme' | 'ewallet';

export type PaymentStatus = 'pending' | 'paid' | 'failed';

export type OrderStatus =
  | 'pending_payment'
  | 'confirmed'
  | 'preparing'
  | 'ready'
  | 'completed'
  | 'cancelled';

export interface User {
  id: number;
  name: string;
  email: string;
  phone: string;
  points: number;
  default_sweetness: SweetnessOption;
  default_temp: TemperatureOption;
  created_at: string;
}

export interface Category {
  id: number;
  slug: string;
  name_zh: string;
  name_en: string;
  description: string;
  sort_order: number;
}

export interface Product {
  id: number;
  category_id: number;
  category_slug?: string;
  slug: string;
  name_zh: string;
  name_en: string;
  description: string;
  price_hkd: number;
  image_url: string;
  allowed_temps: TemperatureOption[];
  default_temp: TemperatureOption;
  badge: string | null;
  in_stock: number;
  sort_order: number;
}

export interface Topping {
  id: number;
  name_zh: string;
  name_en: string;
  price_hkd: number;
  sort_order: number;
  in_stock: number;
}

export interface CartTopping {
  id: number;
  name_zh: string;
  price_hkd: number;
}

export interface CartItem {
  id: string;
  productId: number;
  name_zh: string;
  name_en: string;
  image_url: string;
  unitPriceHkd: number;
  temperature: TemperatureOption;
  sweetness: SweetnessOption;
  toppings: CartTopping[];
  note: string;
  quantity: number;
}

export interface OrderItem {
  id: number;
  order_id: number;
  product_id: number;
  product_name: string;
  unit_price_hkd: number;
  quantity: number;
  temperature: TemperatureOption;
  sweetness: SweetnessOption;
  toppings: CartTopping[];
  item_note: string;
  line_total_hkd: number;
}

export interface Order {
  id: number;
  order_code: string;
  pickup_number: string;
  user_id: number | null;
  customer_name: string;
  customer_phone: string;
  pickup_slot: string;
  cutlery_needed: number;
  order_note: string;
  subtotal_hkd: number;
  points_redeemed: number;
  discount_hkd: number;
  total_hkd: number;
  points_earned: number;
  payment_method: PaymentMethod;
  payment_status: PaymentStatus;
  payment_reference: string | null;
  order_status: OrderStatus;
  created_at: string;
  updated_at: string;
  items?: OrderItem[];
}

export interface PointsLedgerEntry {
  id: number;
  user_id: number;
  order_id: number | null;
  delta_points: number;
  reason: string;
  created_at: string;
}

export const SWEETNESS_OPTIONS: SweetnessOption[] = [
  '正常甜',
  '少甜',
  '微甜',
  '走甜',
];

export const TEMP_LABELS: Record<TemperatureOption, string> = {
  hot: '熱食',
  cold: '凍食',
};

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending_payment: '待付款',
  confirmed: '已接單確認',
  preparing: '廚房製作中',
  ready: '已完成・請取餐',
  completed: '已取餐',
  cancelled: '已取消',
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  card: '信用卡 / 扣帳卡',
  fps: 'FPS 轉數快',
  payme: 'PayMe',
  ewallet: 'AlipayHK / WeChat Pay HK',
};
