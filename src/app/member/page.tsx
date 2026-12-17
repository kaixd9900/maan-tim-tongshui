'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { useToast } from '@/context/ToastContext';
import {
  ORDER_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
  SWEETNESS_OPTIONS,
  TEMP_LABELS,
  type Order,
  type PointsLedgerEntry,
  type Product,
  type SweetnessOption,
  type TemperatureOption,
  type User,
} from '@/lib/types';
import styles from './member.module.css';

function ProfileForm({ user }: { user: User }) {
  const { updateProfile } = useAuth();
  const { showToast } = useToast();

  const [name, setName] = useState(user.name);
  const [phone, setPhone] = useState(user.phone);
  const [defaultSweetness, setDefaultSweetness] = useState<SweetnessOption>(
    user.default_sweetness
  );
  const [defaultTemp, setDefaultTemp] = useState<TemperatureOption>(user.default_temp);
  const [savingProfile, setSavingProfile] = useState(false);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    const res = await updateProfile({
      name,
      phone,
      default_sweetness: defaultSweetness,
      default_temp: defaultTemp,
    });
    setSavingProfile(false);
    if (!res.ok) {
      showToast(res.error || '儲存失敗', 'error');
      return;
    }
    showToast('已更新會員資料及糖水預設偏好');
  };

  return (
    <section className={styles.card}>
      <h2 className={styles.cardTitle}>個人資料及口味偏好</h2>
      <form onSubmit={handleSaveProfile} className={styles.form}>
        <div className="field-group">
          <label htmlFor="profile-name" className="field-label">
            稱呼 / 姓名
          </label>
          <input
            id="profile-name"
            type="text"
            required
            className="field-input"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>

        <div className="field-group">
          <label htmlFor="profile-phone" className="field-label">
            香港聯絡電話
          </label>
          <input
            id="profile-phone"
            type="tel"
            required
            className="field-input"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
        </div>

        <div className="field-group">
          <label htmlFor="profile-sweetness" className="field-label">
            預設甜度偏好
          </label>
          <select
            id="profile-sweetness"
            className="field-select"
            value={defaultSweetness}
            onChange={(e) => setDefaultSweetness(e.target.value as SweetnessOption)}
          >
            {SWEETNESS_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </div>

        <div className="field-group">
          <label htmlFor="profile-temp" className="field-label">
            預設冷熱偏好
          </label>
          <select
            id="profile-temp"
            className="field-select"
            value={defaultTemp}
            onChange={(e) => setDefaultTemp(e.target.value as TemperatureOption)}
          >
            <option value="hot">{TEMP_LABELS.hot}</option>
            <option value="cold">{TEMP_LABELS.cold}</option>
          </select>
        </div>

        <button
          type="submit"
          className="btn btn-primary"
          disabled={savingProfile}
          id="save-profile-btn"
        >
          {savingProfile ? '儲存中…' : '儲存個人資料及偏好'}
        </button>
      </form>
    </section>
  );
}

export default function MemberPage() {
  const router = useRouter();
  const { user, loading, logout } = useAuth();
  const { reorderFromOrder } = useCart();
  const { showToast } = useToast();

  const [tab, setTab] = useState<'orders' | 'points'>('orders');
  const [orders, setOrders] = useState<Order[]>([]);
  const [ledger, setLedger] = useState<PointsLedgerEntry[]>([]);
  const [imageMap, setImageMap] = useState<Record<number, string>>({});
  const [dataLoading, setDataLoading] = useState(true);

  useEffect(() => {
    if (!loading && !user) {
      router.replace('/auth?redirect=/member');
      return;
    }
    if (!user) return;

    let active = true;
    Promise.all([
      fetch('/api/member/orders', { cache: 'no-store' }),
      fetch('/api/menu', { cache: 'no-store' }),
    ])
      .then(async ([ordersRes, menuRes]) => {
        if (!active) return;
        if (ordersRes.ok) {
          const d = await ordersRes.json();
          if (active) {
            setOrders(d.orders || []);
            setLedger(d.ledger || []);
          }
        }
        if (menuRes.ok) {
          const m = await menuRes.json();
          const map: Record<number, string> = {};
          for (const p of (m.products || []) as Product[]) {
            map[p.id] = p.image_url;
          }
          if (active) setImageMap(map);
        }
      })
      .finally(() => {
        if (active) setDataLoading(false);
      });

    return () => {
      active = false;
    };
  }, [loading, user, router]);

  const handleLogout = async () => {
    await logout();
    showToast('已登出會員帳號');
    router.push('/');
  };

  if (loading || !user) {
    return (
      <div className="container" style={{ padding: '48px 24px', textAlign: 'center' }}>
        載入會員中心中…
      </div>
    );
  }

  return (
    <div className={styles.pageWrap}>
      <div className="container">
        <section className={styles.memberBanner}>
          <div>
            <h1 className={styles.welcomeTitle}>你好，{user.name}</h1>
            <div className={styles.memberSub}>
              會員電郵：{user.email} ・ 聯絡電話：{user.phone}
            </div>
          </div>

          <div className={styles.pointsBox}>
            <div className={styles.pointsCard}>
              <div className={`${styles.pointsNum} tabular-nums`} id="member-points-balance">
                {user.points}
              </div>
              <div className={styles.pointsLabel}>現有可用積分（每 50 分減 HK$5）</div>
            </div>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={handleLogout}
              id="member-logout-btn"
            >
              登出帳號
            </button>
          </div>
        </section>

        <div className={styles.layoutGrid}>
          <ProfileForm key={user.id} user={user} />

          <section className={styles.card}>
            <div className={styles.tabHeader}>
              <button
                type="button"
                className={`${styles.tabBtn} ${tab === 'orders' ? styles.tabBtnActive : ''}`}
                onClick={() => setTab('orders')}
              >
                我的自取訂單 ({orders.length})
              </button>
              <button
                type="button"
                className={`${styles.tabBtn} ${tab === 'points' ? styles.tabBtnActive : ''}`}
                onClick={() => setTab('points')}
              >
                積分紀錄 ({ledger.length})
              </button>
            </div>

            {dataLoading ? (
              <div style={{ padding: '24px 0', color: 'var(--ink-secondary)' }}>
                正在載入資料…
              </div>
            ) : tab === 'orders' ? (
              orders.length === 0 ? (
                <div style={{ padding: '24px 0', color: 'var(--ink-secondary)' }}>
                  你暫時未有外賣自取訂單紀錄，去餐牌揀返碗糖水試吓啦！
                </div>
              ) : (
                <div className={styles.orderList}>
                  {orders.map((order) => (
                    <article key={order.id} className={styles.orderCard}>
                      <div className={styles.orderTopRow}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <span className={`${styles.pickupTag} tabular-nums`}>
                            #{order.pickup_number}
                          </span>
                          <span className={`status-pill status-${order.order_status}`}>
                            {ORDER_STATUS_LABELS[order.order_status]}
                          </span>
                        </div>
                        <span className="tabular-nums" style={{ fontWeight: 700 }}>
                          HK${order.total_hkd}
                        </span>
                      </div>

                      <div className={styles.orderItemsText}>
                        {order.items?.map((it) => (
                          <div key={it.id}>
                            • {it.product_name} × {it.quantity}（{TEMP_LABELS[it.temperature]}・
                            {it.sweetness}
                            {it.toppings.length > 0
                              ? `・+${it.toppings.map((t) => t.name_zh).join('、')}`
                              : ''}
                            ）
                          </div>
                        ))}
                      </div>

                      <div className={styles.orderActions}>
                        <span style={{ fontSize: '0.8rem', color: 'var(--ink-muted)' }}>
                          {order.pickup_slot} ・ {PAYMENT_METHOD_LABELS[order.payment_method]}
                        </span>
                        <div style={{ display: 'flex', gap: 8 }}>
                          <Link
                            href={`/orders/${order.order_code}`}
                            className="btn btn-secondary btn-sm"
                          >
                            查看取餐碼
                          </Link>
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() => {
                              reorderFromOrder(order, imageMap);
                              showToast('已將舊訂單糖水加入外賣車');
                            }}
                          >
                            再落一單
                          </button>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )
            ) : ledger.length === 0 ? (
              <div style={{ padding: '24px 0', color: 'var(--ink-secondary)' }}>
                暫時未有積分變動紀錄。
              </div>
            ) : (
              <div className={styles.ledgerList}>
                {ledger.map((entry) => (
                  <div key={entry.id} className={styles.ledgerRow}>
                    <div>
                      <div className={styles.ledgerReason}>{entry.reason}</div>
                      <div className={styles.ledgerDate}>{entry.created_at}</div>
                    </div>
                    <span
                      className={`tabular-nums ${
                        entry.delta_points >= 0 ? styles.deltaPos : styles.deltaNeg
                      }`}
                    >
                      {entry.delta_points >= 0
                        ? `+${entry.delta_points} 分`
                        : `${entry.delta_points} 分`}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
