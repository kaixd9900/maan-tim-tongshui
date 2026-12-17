'use client';

import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { TEMP_LABELS } from '@/lib/types';
import styles from './CartDrawer.module.css';

export default function CartDrawer() {
  const { user } = useAuth();
  const {
    items,
    isDrawerOpen,
    closeDrawer,
    updateQuantity,
    removeItem,
    clearCart,
    itemCount,
    subtotal,
  } = useCart();

  useEffect(() => {
    if (!isDrawerOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeDrawer();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isDrawerOpen, closeDrawer]);

  if (!isDrawerOpen || typeof document === 'undefined') return null;

  const estimatedPoints = Math.floor(subtotal / 10);

  return createPortal(
    <div
      className={styles.backdrop}
      onClick={(e) => {
        if (e.target === e.currentTarget) closeDrawer();
      }}
      role="presentation"
    >
      <aside
        className={styles.drawer}
        role="dialog"
        aria-modal="true"
        aria-label="外賣自取購物車"
        id="cart-drawer"
      >
        <div className={styles.header}>
          <h2 className={styles.title}>
            外賣車 <span className="tabular-nums">({itemCount})</span>
          </h2>
          <button
            type="button"
            className={styles.closeBtn}
            onClick={closeDrawer}
            aria-label="關閉外賣車"
          >
            ✕
          </button>
        </div>

        <div className={styles.body}>
          {items.length === 0 ? (
            <div className={styles.emptyState}>
              <div className={styles.emptyTitle}>你嘅外賣車暫時係空嘅</div>
              <p>揀碗熱辣辣黑芝麻糊或者冰涼楊枝甘露，大約 15 分鐘即可到店自取。</p>
              <button
                type="button"
                className="btn btn-accent"
                onClick={closeDrawer}
              >
                去睇糖水餐牌
              </button>
            </div>
          ) : (
            items.map((item) => {
              const toppingsSum = item.toppings.reduce((s, t) => s + t.price_hkd, 0);
              const lineTotal = (item.unitPriceHkd + toppingsSum) * item.quantity;

              return (
                <div key={item.id} className={styles.itemCard}>
                  <img
                    src={item.image_url}
                    alt={item.name_zh}
                    className={styles.itemImage}
                  />
                  <div className={styles.itemInfo}>
                    <div className={styles.itemName}>{item.name_zh}</div>
                    <div className={styles.itemMeta}>
                      {TEMP_LABELS[item.temperature]} ・ {item.sweetness}
                      {item.toppings.length > 0 && (
                        <>
                          <br />
                          加配：{item.toppings.map((t) => t.name_zh).join('、')}
                        </>
                      )}
                      {item.note && (
                        <>
                          <br />
                          備註：{item.note}
                        </>
                      )}
                    </div>
                    <div className={styles.itemBottom}>
                      <span className={`${styles.itemPrice} tabular-nums`}>
                        HK${lineTotal}
                      </span>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <div className={styles.qtyBox}>
                          <button
                            type="button"
                            className={styles.qtyBtn}
                            onClick={() => updateQuantity(item.id, -1)}
                            aria-label="減少"
                          >
                            −
                          </button>
                          <span className={`${styles.qtyCount} tabular-nums`}>
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            className={styles.qtyBtn}
                            onClick={() => updateQuantity(item.id, 1)}
                            aria-label="增加"
                          >
                            +
                          </button>
                        </div>
                        <button
                          type="button"
                          className={styles.removeBtn}
                          onClick={() => removeItem(item.id)}
                        >
                          移除
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {items.length > 0 && (
          <div className={styles.footer}>
            <div className={styles.pointsBanner}>
              {user ? (
                <>
                  <span>會員專屬獎賞（現有 {user.points} 分）</span>
                  <span className="tabular-nums">預計賺 +{estimatedPoints} 分</span>
                </>
              ) : (
                <>
                  <span>登入會員落單可賺積分當錢使</span>
                  <Link
                    href="/auth?redirect=/checkout"
                    onClick={closeDrawer}
                    style={{ textDecoration: 'underline' }}
                  >
                    立即登入
                  </Link>
                </>
              )}
            </div>

            <div className={styles.summaryRow}>
              <span>外賣自取小計</span>
              <span className={`${styles.subtotalValue} tabular-nums`}>
                HK${subtotal}
              </span>
            </div>

            <Link
              href="/checkout"
              className="btn btn-accent btn-lg"
              onClick={closeDrawer}
              id="cart-checkout-link"
              style={{ width: '100%' }}
            >
              前往外賣自取結帳 →
            </Link>

            <div className={styles.clearRow}>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={closeDrawer}
              >
                繼續揀糖水
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={clearCart}
              >
                清空外賣車
              </button>
            </div>
          </div>
        )}
      </aside>
    </div>,
    document.body
  );
}
