import fs from 'node:fs';
import path from 'node:path';
import { createClient, type Client } from '@libsql/client';
import { seedDatabaseIfEmpty } from './seed';

const globalForDb = globalThis as unknown as {
  __tongshuiClient?: Client;
  __tongshuiInitPromise?: Promise<void>;
};

function resolveDatabaseUrl(): string {
  return process.env.DATABASE_URL || 'file:./data/tongshui.db';
}

function ensureLocalDirectory(url: string): void {
  if (!url.startsWith('file:')) return;
  const rawPath = url.slice('file:'.length);
  if (!rawPath || rawPath === ':memory:') return;
  const absPath = path.isAbsolute(rawPath)
    ? rawPath
    : path.resolve(/*turbopackIgnore: true*/ process.cwd(), rawPath);
  const dir = path.dirname(absPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

export function getDb(): Client {
  if (globalForDb.__tongshuiClient) {
    return globalForDb.__tongshuiClient;
  }

  const url = resolveDatabaseUrl();
  ensureLocalDirectory(url);

  const client = createClient({
    url,
    authToken: process.env.DATABASE_AUTH_TOKEN || undefined,
  });

  globalForDb.__tongshuiClient = client;
  return client;
}

async function initSchemaAndSeed(db: Client): Promise<void> {
  const url = resolveDatabaseUrl();

  await db.execute('PRAGMA foreign_keys = ON;');
  if (url.startsWith('file:')) {
    await db.execute('PRAGMA journal_mode = WAL;');
  }

  await db.executeMultiple(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      phone TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      points INTEGER NOT NULL DEFAULT 0,
      default_sweetness TEXT NOT NULL DEFAULT '少甜',
      default_temp TEXT NOT NULL DEFAULT 'hot',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      token_hash TEXT NOT NULL UNIQUE,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_sessions_token_hash ON sessions(token_hash);
    CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id);

    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT NOT NULL UNIQUE,
      name_zh TEXT NOT NULL,
      name_en TEXT NOT NULL,
      description TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      category_id INTEGER NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
      slug TEXT NOT NULL UNIQUE,
      name_zh TEXT NOT NULL,
      name_en TEXT NOT NULL,
      description TEXT NOT NULL,
      price_hkd INTEGER NOT NULL,
      image_url TEXT NOT NULL,
      allowed_temps TEXT NOT NULL,
      default_temp TEXT NOT NULL DEFAULT 'hot',
      badge TEXT,
      in_stock INTEGER NOT NULL DEFAULT 1,
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE INDEX IF NOT EXISTS idx_products_category_id ON products(category_id);

    CREATE TABLE IF NOT EXISTS toppings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name_zh TEXT NOT NULL,
      name_en TEXT NOT NULL,
      price_hkd INTEGER NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0,
      in_stock INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_code TEXT NOT NULL UNIQUE,
      pickup_number TEXT NOT NULL,
      user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      customer_name TEXT NOT NULL,
      customer_phone TEXT NOT NULL,
      pickup_slot TEXT NOT NULL,
      cutlery_needed INTEGER NOT NULL DEFAULT 1,
      order_note TEXT NOT NULL DEFAULT '',
      subtotal_hkd INTEGER NOT NULL,
      points_redeemed INTEGER NOT NULL DEFAULT 0,
      discount_hkd INTEGER NOT NULL DEFAULT 0,
      total_hkd INTEGER NOT NULL,
      points_earned INTEGER NOT NULL DEFAULT 0,
      payment_method TEXT NOT NULL,
      payment_status TEXT NOT NULL DEFAULT 'pending',
      payment_reference TEXT,
      order_status TEXT NOT NULL DEFAULT 'pending_payment',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_orders_order_code ON orders(order_code);
    CREATE INDEX IF NOT EXISTS idx_orders_user_id ON orders(user_id);
    CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders(created_at);

    CREATE TABLE IF NOT EXISTS order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      product_id INTEGER NOT NULL REFERENCES products(id),
      product_name TEXT NOT NULL,
      unit_price_hkd INTEGER NOT NULL,
      quantity INTEGER NOT NULL,
      temperature TEXT NOT NULL,
      sweetness TEXT NOT NULL,
      toppings_json TEXT NOT NULL DEFAULT '[]',
      item_note TEXT NOT NULL DEFAULT '',
      line_total_hkd INTEGER NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON order_items(order_id);

    CREATE TABLE IF NOT EXISTS points_ledger (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      order_id INTEGER REFERENCES orders(id) ON DELETE SET NULL,
      delta_points INTEGER NOT NULL,
      reason TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_points_ledger_user_id ON points_ledger(user_id);
  `);

  await seedDatabaseIfEmpty(db);
}

export async function ensureDbReady(): Promise<Client> {
  const db = getDb();
  if (!globalForDb.__tongshuiInitPromise) {
    globalForDb.__tongshuiInitPromise = initSchemaAndSeed(db).catch((err) => {
      globalForDb.__tongshuiInitPromise = undefined;
      throw err;
    });
  }
  await globalForDb.__tongshuiInitPromise;
  return db;
}
