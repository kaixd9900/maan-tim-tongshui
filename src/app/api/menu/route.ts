import { NextRequest, NextResponse } from 'next/server';
import { ensureDbReady } from '@/lib/db';
import type { Category, Product, TemperatureOption, Topping } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const db = await ensureDbReady();
    const { searchParams } = new URL(request.url);
    const categorySlug = searchParams.get('category')?.trim() || '';
    const query = searchParams.get('q')?.trim().toLowerCase() || '';
    const temp = searchParams.get('temp')?.trim() || '';
    const badgeOnly = searchParams.get('badge') === '1';
    const includeOutOfStock = searchParams.get('includeOutOfStock') === '1';

    const catRes = await db.execute(
      `SELECT id, slug, name_zh, name_en, description, sort_order FROM categories ORDER BY sort_order ASC`
    );
    const categories: Category[] = catRes.rows.map((r) => ({
      id: Number(r.id),
      slug: String(r.slug),
      name_zh: String(r.name_zh),
      name_en: String(r.name_en),
      description: String(r.description),
      sort_order: Number(r.sort_order),
    }));

    const prodRes = await db.execute(`
      SELECT p.*, c.slug AS category_slug
      FROM products p
      JOIN categories c ON c.id = p.category_id
      ORDER BY c.sort_order ASC, p.sort_order ASC, p.id ASC
    `);

    let products: Product[] = prodRes.rows.map((r) => {
      let allowedTemps: TemperatureOption[] = ['hot'];
      try {
        const parsed = JSON.parse(String(r.allowed_temps));
        if (Array.isArray(parsed) && parsed.length > 0) {
          allowedTemps = parsed as TemperatureOption[];
        }
      } catch {
        allowedTemps = ['hot'];
      }

      return {
        id: Number(r.id),
        category_id: Number(r.category_id),
        category_slug: String(r.category_slug),
        slug: String(r.slug),
        name_zh: String(r.name_zh),
        name_en: String(r.name_en),
        description: String(r.description),
        price_hkd: Number(r.price_hkd),
        image_url: String(r.image_url),
        allowed_temps: allowedTemps,
        default_temp: String(r.default_temp) as TemperatureOption,
        badge: r.badge ? String(r.badge) : null,
        in_stock: Number(r.in_stock),
        sort_order: Number(r.sort_order),
      };
    });

    if (!includeOutOfStock) {
      // Keep out-of-stock products visible with sold-out indicator unless explicitly filtered,
      // so shoppers can see full menu availability. No removal needed unless requested.
    }

    if (categorySlug && categorySlug !== 'all') {
      products = products.filter((p) => p.category_slug === categorySlug);
    }

    if (temp === 'hot' || temp === 'cold') {
      products = products.filter((p) => p.allowed_temps.includes(temp));
    }

    if (badgeOnly) {
      products = products.filter((p) => Boolean(p.badge));
    }

    if (query) {
      products = products.filter(
        (p) =>
          p.name_zh.toLowerCase().includes(query) ||
          p.name_en.toLowerCase().includes(query) ||
          p.description.toLowerCase().includes(query)
      );
    }

    const topRes = await db.execute(
      `SELECT id, name_zh, name_en, price_hkd, sort_order, in_stock FROM toppings WHERE in_stock = 1 ORDER BY sort_order ASC`
    );
    const toppings: Topping[] = topRes.rows.map((r) => ({
      id: Number(r.id),
      name_zh: String(r.name_zh),
      name_en: String(r.name_en),
      price_hkd: Number(r.price_hkd),
      sort_order: Number(r.sort_order),
      in_stock: Number(r.in_stock),
    }));

    return NextResponse.json({ categories, products, toppings });
  } catch (err) {
    console.error('GET /api/menu error:', err);
    return NextResponse.json(
      { error: '載入糖水餐牌失敗，請稍後再試' },
      { status: 500 }
    );
  }
}
