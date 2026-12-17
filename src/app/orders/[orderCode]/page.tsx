'use client';

import React, { use, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useToast } from '@/context/ToastContext';
import {
  ORDER_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
  TEMP_LABELS,
  type Order,
  type OrderStatus,
} from '@/lib/types';
import styles from './order.module.css';

const STEPS: { key: OrderStatus; label: string }[] = [
  { key: 'confirmed', label: '已接單確認' },
  { key: 'preparing', label: '廚房製作中' },
  { key: 'ready', label: '已完成・請取餐' },
  { key: 'completed', label: '已取餐' },
];

const NEXT_STATUS_MAP: Partial<Record<OrderStatus, { next: OrderStatus; label: string }>> = {
  confirmed: { next: 'preparing', label: '模擬店員：開始製作' },
  preparing: { next: 'ready', label: '模擬店員：完成並叫號' },
  ready: { next: 'completed', label: '模擬店員：客人已取餐' },
};

export default function OrderTicketPage({
  params,
}: {
  params: Promise<{ orderCode: string }>;
}) {
  const { orderCode } = use(params);
  const { showToast } = useToast();

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [updating, setUpdating] = useState(false);

  const fetchOrder = useCallback(async () => {
    try {
      const res = await fetch(`/api/orders/${encodeURIComponent(orderCode)}`, {
        cache: 'no-store',
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || '找不到此訂單');
        setOrder(null);
      } else {
        setOrder(data.order);
        setErrorMsg('');
      }
    } catch {
      setErrorMsg('讀取訂單失敗');
    } finally {
      setLoading(false);
    }
  }, [orderCode]);

  useEffect(() => {
    let active = true;
    fetch(`/api/orders/${encodeURIComponent(orderCode)}`, { cache: 'no-store' })
      .then(async (res) => {
        const data = await res.json();
        if (!active) return;
        if (!res.ok) {
          setErrorMsg(data.error || '找不到此訂單');
          setOrder(null);
        } else {
          setOrder(data.order);
          setErrorMsg('');
        }
      })
      .catch(() => {
        if (active) setErrorMsg('讀取訂單失敗');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [orderCode]);

  const handleAdvanceStatus = async () => {
    if (!order) return;
    const nextSpec = NEXT_STATUS_MAP[order.order_status];
    if (!nextSpec) return;

    setUpdating(true);
    try {
      const res = await fetch(
        `/api/staff/orders/${encodeURIComponent(order.order_code)}`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: nextSpec.next }),
        }
      );
      const data = await res.json();
      if (res.ok && data.order) {
        setOrder(data.order);
        showToast(`訂單狀態已更新為「${ORDER_STATUS_LABELS[data.order.order_status as OrderStatus]}」`);
      }
    } finally {
      setUpdating(false);
    }
  };

  if (loading) {
    return (
      <div className={styles.pageWrap}>
        <div className="container" style={{ textAlign: 'center', padding: '48px 0' }}>
          正在載入外賣取餐憑證…
        </div>
      </div>
    );
  }

  if (errorMsg || !order) {
    return (
      <div className={styles.pageWrap}>
        <div className="container" style={{ maxWidth: 520, textAlign: 'center' }}>
          <div className={styles.ticketBanner}>
            <h1 style={{ fontSize: '1.4rem', margin: 0 }}>{errorMsg || '找不到訂單'}</h1>
            <Link href="/" className="btn btn-primary">
              返回糖水餐牌
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const currentStepIndex = STEPS.findIndex((s) => s.key === order.order_status);
  const nextAction = NEXT_STATUS_MAP[order.order_status];

  return (
    <div className={styles.pageWrap}>
      <div className="container">
        <div className={styles.ticketShell}>
          <section className={styles.ticketBanner}>
            <div className={styles.ticketEyebrow}>
              {order.payment_status === 'paid'
                ? '✓ 已完成模擬付款・旺角店外賣自取'
                : '待付款訂單'}
            </div>
            <div className={styles.pickupMeta}>請憑以下取餐號碼到旺角登打士街 43H 號外賣專櫃取餐</div>
            <div className={`${styles.pickupCode} tabular-nums`} id="order-pickup-number">
              #{order.pickup_number}
            </div>
            <span className={`status-pill status-${order.order_status}`}>
              {ORDER_STATUS_LABELS[order.order_status]}
            </span>
            <div className={styles.pickupMeta}>
              取餐時段：<strong>{order.pickup_slot}</strong> ・ 訂單編號：
              <code className="tabular-nums">{order.order_code}</code>
            </div>
          </section>

          <section className={styles.trackerCard}>
            <h2 className={styles.cardTitle}>實時製作進度</h2>
            <div className={styles.trackerGrid}>
              {STEPS.map((step, idx) => {
                const isDone = currentStepIndex > idx || order.order_status === 'completed';
                const isActive = currentStepIndex === idx && order.order_status !== 'completed';
                return (
                  <div
                    key={step.key}
                    className={`${styles.stepBox} ${
                      isDone ? styles.stepBoxDone : isActive ? styles.stepBoxActive : ''
                    }`}
                  >
                    <span className={styles.stepNum}>
                      {isDone ? '✓' : idx + 1}
                    </span>
                    <span className={styles.stepLabel}>{step.label}</span>
                  </div>
                );
              })}
            </div>

            <div className={styles.demoControls}>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={fetchOrder}
                >
                  重新整理進度
                </button>
                {nextAction && (
                  <button
                    type="button"
                    className="btn btn-jade btn-sm"
                    disabled={updating}
                    onClick={handleAdvanceStatus}
                    id="demo-advance-status-btn"
                  >
                    {updating ? '更新中…' : nextAction.label}
                  </button>
                )}
              </div>
              <Link href="/staff" className="btn btn-ghost btn-sm">
                前往店員接單看板 →
              </Link>
            </div>
          </section>

          <section className={styles.receiptCard}>
            <h2 className={styles.cardTitle}>自取訂單明細</h2>

            <div className={styles.infoGrid}>
              <div>
                <div className={styles.infoLabel}>取餐人</div>
                <div className={styles.infoValue}>
                  {order.customer_name}（{order.customer_phone}）
                </div>
              </div>
              <div>
                <div className={styles.infoLabel}>付款方式及參考號</div>
                <div className={styles.infoValue}>
                  {PAYMENT_METHOD_LABELS[order.payment_method]}
                  {order.payment_reference ? ` · ${order.payment_reference}` : ''}
                </div>
              </div>
              <div>
                <div className={styles.infoLabel}>餐具要求</div>
                <div className={styles.infoValue}>
                  {order.cutlery_needed === 1 ? '需要外賣匙羹餐具' : '走餐具（環保）'}
                </div>
              </div>
              <div>
                <div className={styles.infoLabel}>整單備註</div>
                <div className={styles.infoValue}>{order.order_note || '無'}</div>
              </div>
            </div>

            <div>
              {order.items?.map((item) => (
                <div key={item.id} className={styles.itemRow}>
                  <div>
                    <div className={styles.itemName}>
                      {item.product_name} × {item.quantity}
                    </div>
                    <div className={styles.itemMeta}>
                      {TEMP_LABELS[item.temperature]} ・ {item.sweetness}
                      {item.toppings.length > 0 &&
                        ` ・ 加配：${item.toppings.map((t) => t.name_zh).join('、')}`}
                      {item.item_note && ` ・ 備註：${item.item_note}`}
                    </div>
                  </div>
                  <div className="tabular-nums" style={{ fontWeight: 700 }}>
                    HK${item.line_total_hkd}
                  </div>
                </div>
              ))}
            </div>

            <div className={styles.summaryBlock}>
              <div className={styles.summaryLine}>
                <span>糖水小計</span>
                <span className="tabular-nums">HK${order.subtotal_hkd}</span>
              </div>
              {order.discount_hkd > 0 && (
                <div className={styles.summaryLine} style={{ color: 'var(--accent-jade)' }}>
                  <span>積分扣減（-{order.points_redeemed} 分）</span>
                  <span className="tabular-nums">−HK${order.discount_hkd}</span>
                </div>
              )}
              {order.points_earned > 0 && (
                <div className={styles.summaryLine}>
                  <span>會員消費獎賞</span>
                  <span className="tabular-nums">+{order.points_earned} 積分</span>
                </div>
              )}
              <div className={styles.summaryTotal}>
                <span>實付總額</span>
                <span className="tabular-nums">HK${order.total_hkd}</span>
              </div>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, paddingTop: 6 }}>
              <Link href="/" className="btn btn-primary">
                繼續點選糖水
              </Link>
              <Link href="/member" className="btn btn-secondary">
                查看我的訂單紀錄
              </Link>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
