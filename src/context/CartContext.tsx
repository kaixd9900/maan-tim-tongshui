'use client';

import React, { createContext, useCallback, useContext, useMemo, useState, useSyncExternalStore } from 'react';
import type { CartItem, Order } from '@/lib/types';

const STORAGE_KEY = 'maantim_cart_v1';
const CART_EVENT = 'maantim-cart-updated';
const EMPTY_CART: CartItem[] = [];

let cachedRaw: string | null = null;
let cachedItems: CartItem[] = EMPTY_CART;

function readCartFromStorage(): CartItem[] {
  if (typeof window === 'undefined') return EMPTY_CART;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === cachedRaw) return cachedItems;
    cachedRaw = raw;
    if (!raw) {
      cachedItems = EMPTY_CART;
      return cachedItems;
    }
    const parsed = JSON.parse(raw);
    cachedItems = Array.isArray(parsed) ? (parsed as CartItem[]) : EMPTY_CART;
    return cachedItems;
  } catch {
    return cachedItems;
  }
}

function writeCartToStorage(nextItems: CartItem[]): void {
  if (typeof window === 'undefined') return;
  const raw = JSON.stringify(nextItems);
  cachedRaw = raw;
  cachedItems = nextItems;
  try {
    window.localStorage.setItem(STORAGE_KEY, raw);
  } catch {
    // Fallback to in-memory cachedItems when localStorage is blocked (e.g. sandboxed iframe)
  }
  window.dispatchEvent(new Event(CART_EVENT));
}

function subscribeCart(callback: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const handler = () => callback();
  window.addEventListener('storage', handler);
  window.addEventListener(CART_EVENT, handler);
  return () => {
    window.removeEventListener('storage', handler);
    window.removeEventListener(CART_EVENT, handler);
  };
}

function getServerCartSnapshot(): CartItem[] {
  return EMPTY_CART;
}

interface CartContextValue {
  items: CartItem[];
  isDrawerOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
  addItem: (item: Omit<CartItem, 'id'>) => void;
  updateQuantity: (cartItemId: string, delta: number) => void;
  removeItem: (cartItemId: string) => void;
  clearCart: () => void;
  reorderFromOrder: (order: Order, imageMap?: Record<number, string>) => void;
  itemCount: number;
  subtotal: number;
}

const CartContext = createContext<CartContextValue | undefined>(undefined);

function computeLineTotal(item: CartItem): number {
  const toppingsSum = item.toppings.reduce((sum, t) => sum + t.price_hkd, 0);
  return (item.unitPriceHkd + toppingsSum) * item.quantity;
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const items = useSyncExternalStore(
    subscribeCart,
    readCartFromStorage,
    getServerCartSnapshot
  );
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  const openDrawer = useCallback(() => setIsDrawerOpen(true), []);
  const closeDrawer = useCallback(() => setIsDrawerOpen(false), []);

  const addItem = useCallback((newItem: Omit<CartItem, 'id'>) => {
    const prev = readCartFromStorage();
    const sortedToppingIds = [...newItem.toppings]
      .map((t) => t.id)
      .sort((a, b) => a - b)
      .join(',');

    const existingIdx = prev.findIndex((item) => {
      const itemToppingIds = [...item.toppings]
        .map((t) => t.id)
        .sort((a, b) => a - b)
        .join(',');
      return (
        item.productId === newItem.productId &&
        item.temperature === newItem.temperature &&
        item.sweetness === newItem.sweetness &&
        item.note === newItem.note &&
        itemToppingIds === sortedToppingIds
      );
    });

    let next: CartItem[];
    if (existingIdx > -1) {
      next = [...prev];
      next[existingIdx] = {
        ...next[existingIdx],
        quantity: Math.min(20, next[existingIdx].quantity + newItem.quantity),
      };
    } else {
      const id = `${newItem.productId}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      next = [...prev, { ...newItem, id }];
    }

    writeCartToStorage(next);
  }, []);

  const updateQuantity = useCallback((cartItemId: string, delta: number) => {
    const prev = readCartFromStorage();
    const next = prev
      .map((item) => {
        if (item.id !== cartItemId) return item;
        const nextQty = item.quantity + delta;
        if (nextQty <= 0) return null;
        return { ...item, quantity: Math.min(20, nextQty) };
      })
      .filter((x): x is CartItem => x !== null);
    writeCartToStorage(next);
  }, []);

  const removeItem = useCallback((cartItemId: string) => {
    const prev = readCartFromStorage();
    writeCartToStorage(prev.filter((item) => item.id !== cartItemId));
  }, []);

  const clearCart = useCallback(() => {
    writeCartToStorage(EMPTY_CART);
  }, []);

  const reorderFromOrder = useCallback(
    (order: Order, imageMap: Record<number, string> = {}) => {
      if (!order.items || order.items.length === 0) return;
      for (const orderItem of order.items) {
        addItem({
          productId: orderItem.product_id,
          name_zh: orderItem.product_name,
          name_en: '',
          image_url: imageMap[orderItem.product_id] || '/images/sesame_paste.jpg',
          unitPriceHkd: orderItem.unit_price_hkd,
          temperature: orderItem.temperature,
          sweetness: orderItem.sweetness,
          toppings: orderItem.toppings || [],
          note: orderItem.item_note || '',
          quantity: orderItem.quantity,
        });
      }
      setIsDrawerOpen(true);
    },
    [addItem]
  );

  const itemCount = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items]
  );

  const subtotal = useMemo(
    () => items.reduce((sum, item) => sum + computeLineTotal(item), 0),
    [items]
  );

  return (
    <CartContext.Provider
      value={{
        items,
        isDrawerOpen,
        openDrawer,
        closeDrawer,
        addItem,
        updateQuantity,
        removeItem,
        clearCart,
        reorderFromOrder,
        itemCount,
        subtotal,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
