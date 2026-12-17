import React from 'react';
import MenuStorefront from '@/components/MenuStorefront';
import { ensureDbReady } from '@/lib/db';
import type { Category, Product, TemperatureOption, Topping } from '@/lib/types';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const db = await ensureDbReady();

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
  const products: Product[] = prodRes.rows.map((r) => {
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

  return (
    <MenuStorefront
      categories={categories}
      products={products}
      toppings={toppings}
    />
  );
}
