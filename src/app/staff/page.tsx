'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useToast } from '@/context/ToastContext';
import {
  ORDER_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
  TEMP_LABELS,
  type Category,
  type Order,
  type OrderStatus,
  type Product,
} from '@/lib/types';
import styles from './staff.module.css';

export default function StaffBoardPage() {
  const { showToast } = useToast();
  const [tab, setTab] = useState<'orders' | 'stock'>('orders');
  const [orders, setOrders] = useState<Order[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [ordersRes, menuRes] = await Promise.all([
        fetch('/api/staff/orders', { cache: 'no-store' }),
        fetch('/api/menu?includeOutOfStock=1', { cache: 'no-store' }),
      ]);
      if (ordersRes.ok) {
        const od = await ordersRes.json();
        setOrders(od.orders || []);
      }
      if (menuRes.ok) {
        const md = await menuRes.json();
        setCategories(md.categories || []);
        setProducts(md.products || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch('/api/staff/orders', { cache: 'no-store' }),
      fetch('/api/menu?includeOutOfStock=1', { cache: 'no-store' }),
    ])
      .then(async ([ordersRes, menuRes]) => {
        if (!active) return;
        if (ordersRes.ok) {
          const od = await ordersRes.json();
          if (active) setOrders(od.orders || []);
        }
        if (menuRes.ok) {
          const md = await menuRes.json();
          if (active) {
            setCategories(md.categories || []);
            setProducts(md.products || []);
          }
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const updateOrderStatus = async (orderCode: string, status: OrderStatus) => {
    const res = await fetch(`/api/staff/orders/${encodeURIComponent(orderCode)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || '更新訂單狀態失敗', 'error');
      return;
    }
    setOrders((prev) => prev.map((o) => (o.order_code === orderCode ? data.order : o)));
    showToast(`#${data.order.pickup_number} 已更新為「${ORDER_STATUS_LABELS[status]}」`);
  };

  const toggleProductStock = async (product: Product) => {
    const nextStock = product.in_stock === 1 ? 0 : 1;
    const res = await fetch(`/api/staff/products/${product.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ in_stock: nextStock }),
    });
    if (!res.ok) {
      showToast('更新庫存失敗', 'error');
      return;
    }
    setProducts((prev) =>
      prev.map((p) => (p.id === product.id ? { ...p, in_stock: nextStock } : p))
    );
    showToast(
      `「${product.name_zh}」已設為${nextStock === 1 ? '供應中' : '暫時售罄'}`
    );
  };

  return (
    <div className={styles.pageWrap}>
      <div className="container">
        <div className={styles.topBar}>
          <div>
            <h1 className={styles.pageTitle}>店員接單及餐牌管理（示範看板）</h1>
            <p className={styles.pageSub}>
              即時推進自取訂單製作進度，或切換糖水今日供應／售罄狀態
            </p>
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={loadData}
            >
              重新整理
            </button>
            <Link href="/" className="btn btn-primary btn-sm">
              返回糖水店面
            </Link>
          </div>
        </div>

        <div className={styles.tabRow}>
          <button
            type="button"
            className={`${styles.tabBtn} ${tab === 'orders' ? styles.tabBtnActive : ''}`}
            onClick={() => setTab('orders')}
            id="staff-tab-orders"
          >
            外賣接單看板 ({orders.length})
          </button>
          <button
            type="button"
            className={`${styles.tabBtn} ${tab === 'stock' ? styles.tabBtnActive : ''}`}
            onClick={() => setTab('stock')}
            id="staff-tab-stock"
          >
            餐牌庫存管理 ({products.length})
          </button>
        </div>

        {loading ? (
          <div style={{ padding: '40px 0', color: 'var(--ink-secondary)' }}>
            正在載入店內看板資料…
          </div>
        ) : tab === 'orders' ? (
          <div className={styles.orderGrid}>
            {orders.map((order) => (
              <article key={order.id} className={styles.orderCard}>
                <div className={styles.orderHeader}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span className={`${styles.pickupNum} tabular-nums`}>
                      #{order.pickup_number}
                    </span>
                    <span className={`status-pill status-${order.order_status}`}>
                      {ORDER_STATUS_LABELS[order.order_status]}
                    </span>
                  </div>
                  <Link
                    href={`/orders/${order.order_code}`}
                    style={{ fontSize: '0.82rem', color: 'var(--brand-primary)', textDecoration: 'underline' }}
                  >
                    {order.order_code}
                  </Link>
                </div>

                <div className={styles.customerMeta}>
                  <div>
                    <strong>{order.customer_name}</strong>（{order.customer_phone}） ・{' '}
                    {order.pickup_slot}
                  </div>
                  <div>
                    {order.cutlery_needed === 1 ? '需要餐具' : '走餐具'} ・{' '}
                    {PAYMENT_METHOD_LABELS[order.payment_method]}（
                    <span className="tabular-nums">HK${order.total_hkd}</span>）
                    {order.order_note && ` ・ 備註：${order.order_note}`}
                  </div>
                </div>

                <div className={styles.itemsBox}>
                  {order.items?.map((item) => (
                    <div key={item.id}>
                      <strong>
                        {item.product_name} × {item.quantity}
                      </strong>{' '}
                      <span style={{ color: 'var(--ink-secondary)', fontSize: '0.84rem' }}>
                        （{TEMP_LABELS[item.temperature]}・{item.sweetness}
                        {item.toppings.length > 0
                          ? `・+${item.toppings.map((t) => t.name_zh).join('、')}`
                          : ''}
                        ）
                      </span>
                    </div>
                  ))}
                </div>

                <div className={styles.orderFooter}>
                  <span style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
                    更新：{order.updated_at}
                  </span>
                  <div style={{ display: 'flex', gap: 8 }}>
                    {order.order_status === 'confirmed' && (
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => updateOrderStatus(order.order_code, 'preparing')}
                      >
                        開始製作
                      </button>
                    )}
                    {order.order_status === 'preparing' && (
                      <button
                        type="button"
                        className="btn btn-jade btn-sm"
                        onClick={() => updateOrderStatus(order.order_code, 'ready')}
                      >
                        完成・叫號取餐
                      </button>
                    )}
                    {order.order_status === 'ready' && (
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => updateOrderStatus(order.order_code, 'completed')}
                      >
                        標記已取餐
                      </button>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className={styles.stockWrap}>
            {categories.map((cat) => {
              const catProducts = products.filter((p) => p.category_slug === cat.slug);
              return (
                <section key={cat.slug} className={styles.stockSection}>
                  <h2 className={styles.stockCategoryTitle}>{cat.name_zh}</h2>
                  <div className={styles.stockList}>
                    {catProducts.map((product) => (
                      <div key={product.id} className={styles.stockRow}>
                        <div>
                          <div className={styles.stockName}>{product.name_zh}</div>
                          <div className={`${styles.stockPrice} tabular-nums`}>
                            HK${product.price_hkd} ・{' '}
                            {product.in_stock === 1 ? '現正供應' : '已設為售罄'}
                          </div>
                        </div>
                        <button
                          type="button"
                          className={`btn btn-sm ${
                            product.in_stock === 1 ? 'btn-secondary' : 'btn-jade'
                          }`}
                          onClick={() => toggleProductStock(product)}
                        >
                          {product.in_stock === 1 ? '設為售罄' : '恢復供應'}
                        </button>
                      </div>
                    ))}
                  </div>
                </section>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
