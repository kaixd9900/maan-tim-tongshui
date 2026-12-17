'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { useToast } from '@/context/ToastContext';
import { TEMP_LABELS, type PaymentMethod } from '@/lib/types';
import styles from './checkout.module.css';

function buildPickupSlots(): string[] {
  const slots = ['盡快取餐（約 15–20 分鐘）'];
  const now = new Date();
  const roundedMs =
    Math.ceil((now.getTime() + 25 * 60 * 1000) / (15 * 60 * 1000)) *
    (15 * 60 * 1000);
  const fmt = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Hong_Kong',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

  for (let i = 0; i < 6; i++) {
    const start = new Date(roundedMs + i * 15 * 60 * 1000);
    const end = new Date(start.getTime() + 15 * 60 * 1000);
    slots.push(`今日 ${fmt.format(start)} – ${fmt.format(end)}`);
  }
  return slots;
}

export default function CheckoutPage() {
  const router = useRouter();
  const { user, refreshUser } = useAuth();
  const { items, subtotal, clearCart } = useCart();
  const { showToast } = useToast();

  const pickupSlots = useMemo(() => buildPickupSlots(), []);

  const [customerNameDraft, setCustomerNameDraft] = useState<string | null>(null);
  const [customerPhoneDraft, setCustomerPhoneDraft] = useState<string | null>(null);
  const [pickupSlot, setPickupSlot] = useState(pickupSlots[0]);
  const [cutleryNeeded, setCutleryNeeded] = useState(true);
  const [orderNote, setOrderNote] = useState('');
  const [redeemPoints, setRedeemPoints] = useState(0);

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('fps');
  const [cardNumber, setCardNumber] = useState('4242 4242 4242 4242');
  const [cardExpiry, setCardExpiry] = useState('12/28');
  const [cardCvc, setCardCvc] = useState('888');
  const [walletApp, setWalletApp] = useState<'AlipayHK' | 'WeChat Pay HK'>('AlipayHK');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const customerName = customerNameDraft ?? user?.name ?? '';
  const customerPhone = customerPhoneDraft ?? user?.phone ?? '';

  const maxRedeemOptions = useMemo(() => {
    if (!user || user.points < 50 || subtotal < 6) return [0];
    const maxUnitsByPoints = Math.floor(user.points / 50);
    const maxUnitsBySubtotal = Math.floor((subtotal - 1) / 5);
    const maxUnits = Math.min(maxUnitsByPoints, maxUnitsBySubtotal, 4);
    const opts = [0];
    for (let u = 1; u <= maxUnits; u++) {
      opts.push(u * 50);
    }
    return opts;
  }, [user, subtotal]);

  const effectiveRedeemPoints = maxRedeemOptions.includes(redeemPoints)
    ? redeemPoints
    : 0;

  const discountHkd = (effectiveRedeemPoints / 50) * 5;
  const totalHkd = Math.max(0, subtotal - discountHkd);
  const pointsEarned = user ? Math.floor(totalHkd / 10) : 0;

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (items.length === 0) {
      setErrorMsg('外賣車係空嘅，請先揀選糖水');
      return;
    }

    setSubmitting(true);
    try {
      const orderRes = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName,
          customerPhone,
          pickupSlot,
          cutleryNeeded,
          orderNote,
          paymentMethod,
          redeemPoints: effectiveRedeemPoints,
          items: items.map((item) => ({
            productId: item.productId,
            quantity: item.quantity,
            temperature: item.temperature,
            sweetness: item.sweetness,
            toppingIds: item.toppings.map((t) => t.id),
            note: item.note,
          })),
        }),
      });

      const orderData = await orderRes.json();
      if (!orderRes.ok) {
        setErrorMsg(orderData.error || '建立訂單失敗');
        setSubmitting(false);
        return;
      }

      const orderCode = orderData.order.order_code as string;

      const payRes = await fetch('/api/payments/confirm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderCode,
          paymentMethod,
          paymentDetails:
            paymentMethod === 'card'
              ? {
                  cardLast4: cardNumber.replace(/\D/g, '').slice(-4),
                  cardExpiry,
                }
              : paymentMethod === 'ewallet'
              ? { walletApp }
              : { payerRef: customerPhone },
        }),
      });

      const payData = await payRes.json();
      if (!payRes.ok) {
        setErrorMsg(payData.error || '模擬付款驗證失敗');
        setSubmitting(false);
        return;
      }

      clearCart();
      await refreshUser();
      showToast(`落單成功！取餐號碼 #${payData.order.pickup_number}`);
      router.push(`/orders/${orderCode}`);
    } catch {
      setErrorMsg('網絡連線出現問題，請再試一次');
      setSubmitting(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className={styles.pageWrap}>
        <div className="container">
          <div className={styles.emptyCartCard}>
            <h1 style={{ fontSize: '1.5rem', marginBottom: 10 }}>外賣車暫時未有糖水</h1>
            <p style={{ color: 'var(--ink-secondary)', marginBottom: 20 }}>
              先去糖水餐牌揀返幾碗啱心水嘅甜品，再過嚟預訂自取時間同付款啦。
            </p>
            <Link href="/" className="btn btn-primary btn-lg">
              返回糖水餐牌
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.pageWrap}>
      <div className="container">
        <div className={styles.pageHeader}>
          <h1 className={styles.pageTitle}>外賣自取結帳</h1>
          <p className={styles.pageSub}>
            選擇取餐時間與付款方式（本地原型採用模擬付款，唔會實際扣款）
          </p>
        </div>

        <form onSubmit={handlePlaceOrder} className={styles.layoutGrid}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
            <section className={styles.card}>
              <h2 className={styles.sectionTitle}>1. 取餐分店及聯絡資料</h2>

              <div className={styles.shopCard}>
                <div>
                  <div className={styles.shopName}>晚甜・港式糖水（旺角總店）</div>
                  <div className={styles.shopAddress}>
                    旺角登打士街 43H 號地下 ・ 外賣自取專櫃
                  </div>
                </div>
                <span className="status-pill status-ready">現正營業</span>
              </div>

              {!user && (
                <div className={styles.memberPrompt}>
                  <span>登入會員即可賺取消費積分（每 HK$10 賺 1 分）並用積分扣減！</span>
                  <Link
                    href="/auth?redirect=/checkout"
                    className="btn btn-secondary btn-sm"
                  >
                    登入 / 註冊
                  </Link>
                </div>
              )}

              <div className={styles.twoCol}>
                <div className="field-group">
                  <label htmlFor="checkout-name" className="field-label">
                    取餐人姓名 / 稱呼
                  </label>
                  <input
                    id="checkout-name"
                    type="text"
                    required
                    className="field-input"
                    placeholder="例如：陳生 / Miss Wong"
                    value={customerName}
                    onChange={(e) => setCustomerNameDraft(e.target.value)}
                  />
                </div>

                <div className="field-group">
                  <label htmlFor="checkout-phone" className="field-label">
                    香港聯絡電話（8 位數字）
                  </label>
                  <input
                    id="checkout-phone"
                    type="tel"
                    required
                    className="field-input"
                    placeholder="例如：91234567"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhoneDraft(e.target.value)}
                  />
                </div>
              </div>

              <div className="field-group">
                <label htmlFor="checkout-slot" className="field-label">
                  預計到店自取時間
                </label>
                <select
                  id="checkout-slot"
                  className="field-select"
                  value={pickupSlot}
                  onChange={(e) => setPickupSlot(e.target.value)}
                >
                  {pickupSlots.map((slot) => (
                    <option key={slot} value={slot}>
                      {slot}
                    </option>
                  ))}
                </select>
              </div>

              <div className="field-group">
                <span className="field-label">外賣餐具（免費供應）</span>
                <div className={styles.toggleRow}>
                  <button
                    type="button"
                    className={`${styles.toggleBtn} ${
                      cutleryNeeded ? styles.toggleBtnActive : ''
                    }`}
                    onClick={() => setCutleryNeeded(true)}
                  >
                    🥄 需要外賣匙羹餐具
                  </button>
                  <button
                    type="button"
                    className={`${styles.toggleBtn} ${
                      !cutleryNeeded ? styles.toggleBtnActive : ''
                    }`}
                    onClick={() => setCutleryNeeded(false)}
                  >
                    🌿 走餐具・支持環保
                  </button>
                </div>
              </div>

              <div className="field-group">
                <label htmlFor="checkout-note" className="field-label">
                  整單備註（選填）
                </label>
                <textarea
                  id="checkout-note"
                  className="field-textarea"
                  placeholder="例如：到店前 5 分鐘再幫我撞薑汁撞奶、糖水分開袋裝…"
                  maxLength={200}
                  value={orderNote}
                  onChange={(e) => setOrderNote(e.target.value)}
                />
              </div>
            </section>

            <section className={styles.card}>
              <h2 className={styles.sectionTitle}>2. 選擇香港付款方式（本地模擬）</h2>

              <div className={styles.paymentGrid} role="radiogroup" aria-label="付款方式">
                {(
                  [
                    {
                      id: 'fps',
                      title: 'FPS 轉數快',
                      sub: '掃描香港銀行二維碼',
                    },
                    {
                      id: 'payme',
                      title: 'PayMe',
                      sub: 'HSBC PayMe 即時授權',
                    },
                    {
                      id: 'card',
                      title: '信用卡 / 扣帳卡',
                      sub: 'Visa / Mastercard / Apple Pay',
                    },
                    {
                      id: 'ewallet',
                      title: 'AlipayHK / WeChat Pay',
                      sub: '香港電子錢包付款',
                    },
                  ] as { id: PaymentMethod; title: string; sub: string }[]
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    id={`pay-method-${opt.id}`}
                    className={`${styles.payOption} ${
                      paymentMethod === opt.id ? styles.payOptionActive : ''
                    }`}
                    onClick={() => setPaymentMethod(opt.id)}
                  >
                    <span className={styles.payOptionTitle}>{opt.title}</span>
                    <span className={styles.payOptionSub}>{opt.sub}</span>
                  </button>
                ))}
              </div>

              <div className={styles.paySimulatorBox}>
                <div className={styles.simNotice}>
                  模擬付款環境：按下方「確認模擬付款」即會即時模擬授權成功並產生取餐號碼，唔會真正扣數。
                </div>

                {paymentMethod === 'fps' && (
                  <div className={styles.fpsLayout}>
                    <div className={styles.fpsQrBox} aria-label="FPS 轉數快模擬二維碼">
                      <svg viewBox="0 0 100 100" width="96" height="96">
                        <rect width="100" height="100" fill="#fff" />
                        <rect x="6" y="6" width="28" height="28" fill="none" stroke="#231c18" strokeWidth="5" />
                        <rect x="14" y="14" width="12" height="12" fill="#8b2e24" />
                        <rect x="66" y="6" width="28" height="28" fill="none" stroke="#231c18" strokeWidth="5" />
                        <rect x="74" y="14" width="12" height="12" fill="#8b2e24" />
                        <rect x="6" y="66" width="28" height="28" fill="none" stroke="#231c18" strokeWidth="5" />
                        <rect x="14" y="74" width="12" height="12" fill="#8b2e24" />
                        <path
                          d="M42 10h8v14h-8zM42 32h16v8H42zM10 44h18v8H10zM38 46h22v12H38zM68 44h22v8H68zM46 66h12v12H46zM66 66h24v8H66zM66 80h10v14H66zM82 82h12v12H82z"
                          fill="#231c18"
                        />
                      </svg>
                    </div>
                    <div style={{ fontSize: '0.9rem', lineHeight: 1.65 }}>
                      <div>
                        <strong>商戶 FPS ID：</strong>
                        <span className="tabular-nums">108892145</span>（晚甜港式糖水）
                      </div>
                      <div>
                        <strong>應付金額：</strong>
                        <span className="tabular-nums" style={{ color: 'var(--brand-primary)', fontWeight: 700 }}>
                          HK${totalHkd}
                        </span>
                      </div>
                      <div style={{ color: 'var(--ink-secondary)', fontSize: '0.84rem' }}>
                        完成後點擊「確認模擬付款並落單」，系統會即時核對模擬交易編號。
                      </div>
                    </div>
                  </div>
                )}

                {paymentMethod === 'payme' && (
                  <div style={{ fontSize: '0.92rem', lineHeight: 1.65 }}>
                    <div>
                      <strong>PayMe 商戶收款連結：</strong>
                      <code>payme.hsbc/maantim-hk</code>
                    </div>
                    <div>
                      <strong>付款金額：</strong>
                      <span className="tabular-nums" style={{ color: 'var(--brand-primary)', fontWeight: 700 }}>
                        HK${totalHkd}
                      </span>
                    </div>
                    <div style={{ color: 'var(--ink-secondary)', fontSize: '0.84rem' }}>
                      點擊下方送出鍵即可模擬 PayMe 一鍵完成付款並發放取餐號碼。
                    </div>
                  </div>
                )}

                {paymentMethod === 'card' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: '0.88rem', fontWeight: 600 }}>
                        模擬測試卡資料（預填 Visa 測試卡）
                      </span>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => {
                          setCardNumber('4242 4242 4242 4242');
                          setCardExpiry('12/28');
                          setCardCvc('888');
                        }}
                      >
                        重設測試卡 4242
                      </button>
                    </div>
                    <div className="field-group">
                      <label htmlFor="card-number" className="field-label">
                        卡號
                      </label>
                      <input
                        id="card-number"
                        type="text"
                        className="field-input tabular-nums"
                        value={cardNumber}
                        onChange={(e) => setCardNumber(e.target.value)}
                      />
                    </div>
                    <div className={styles.twoCol}>
                      <div className="field-group">
                        <label htmlFor="card-expiry" className="field-label">
                          到期日 (MM/YY)
                        </label>
                        <input
                          id="card-expiry"
                          type="text"
                          className="field-input tabular-nums"
                          value={cardExpiry}
                          onChange={(e) => setCardExpiry(e.target.value)}
                        />
                      </div>
                      <div className="field-group">
                        <label htmlFor="card-cvc" className="field-label">
                          安全碼 (CVC)
                        </label>
                        <input
                          id="card-cvc"
                          type="text"
                          className="field-input tabular-nums"
                          value={cardCvc}
                          onChange={(e) => setCardCvc(e.target.value)}
                        />
                      </div>
                    </div>
                  </div>
                )}

                {paymentMethod === 'ewallet' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <span className="field-label">選擇電子錢包</span>
                    <div className={styles.toggleRow}>
                      <button
                        type="button"
                        className={`${styles.toggleBtn} ${
                          walletApp === 'AlipayHK' ? styles.toggleBtnActive : ''
                        }`}
                        onClick={() => setWalletApp('AlipayHK')}
                      >
                        AlipayHK 支付寶香港
                      </button>
                      <button
                        type="button"
                        className={`${styles.toggleBtn} ${
                          walletApp === 'WeChat Pay HK' ? styles.toggleBtnActive : ''
                        }`}
                        onClick={() => setWalletApp('WeChat Pay HK')}
                      >
                        WeChat Pay HK
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </section>
          </div>

          <aside className={`${styles.card} ${styles.summarySticky}`}>
            <h2 className={styles.sectionTitle}>訂單摘要</h2>

            <div className={styles.summaryList}>
              {items.map((item) => {
                const toppingsSum = item.toppings.reduce((s, t) => s + t.price_hkd, 0);
                const lineTotal = (item.unitPriceHkd + toppingsSum) * item.quantity;
                return (
                  <div key={item.id} className={styles.summaryItem}>
                    <div>
                      <div className={styles.summaryItemTitle}>
                        {item.name_zh} × {item.quantity}
                      </div>
                      <div className={styles.summaryItemMeta}>
                        {TEMP_LABELS[item.temperature]} ・ {item.sweetness}
                        {item.toppings.length > 0 &&
                          ` ・ +${item.toppings.map((t) => t.name_zh).join('、')}`}
                      </div>
                    </div>
                    <div className={`${styles.summaryItemPrice} tabular-nums`}>
                      HK${lineTotal}
                    </div>
                  </div>
                );
              })}
            </div>

            {user && (
              <div className={styles.pointsBox}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.88rem' }}>
                  <strong>會員積分扣減</strong>
                  <span className="tabular-nums">可用 {user.points} 分</span>
                </div>
                {maxRedeemOptions.length > 1 ? (
                  <select
                    id="checkout-redeem-select"
                    className="field-select"
                    value={effectiveRedeemPoints}
                    onChange={(e) => setRedeemPoints(Number(e.target.value))}
                    aria-label="選擇兌換會員積分"
                  >
                    {maxRedeemOptions.map((pts) => (
                      <option key={pts} value={pts}>
                        {pts === 0
                          ? '今次唔使用積分'
                          : `扣減 ${pts} 積分（即減 HK$${(pts / 50) * 5}）`}
                      </option>
                    ))}
                  </select>
                ) : (
                  <span style={{ fontSize: '0.82rem', color: 'var(--ink-secondary)' }}>
                    儲滿 50 積分即可扣減 HK$5
                  </span>
                )}
              </div>
            )}

            <div className={styles.totalsBlock}>
              <div className={styles.totalRow}>
                <span>糖水小計</span>
                <span className="tabular-nums">HK${subtotal}</span>
              </div>
              {discountHkd > 0 && (
                <div className={styles.totalRow} style={{ color: 'var(--accent-jade)' }}>
                  <span>會員積分扣減（-{effectiveRedeemPoints} 分）</span>
                  <span className="tabular-nums">−HK${discountHkd}</span>
                </div>
              )}
              {user && (
                <div className={styles.totalRow}>
                  <span>完成付款預計可賺</span>
                  <span className="tabular-nums">+{pointsEarned} 積分</span>
                </div>
              )}
              <div className={styles.grandTotalRow}>
                <span>實付總額</span>
                <span className={`${styles.grandTotalPrice} tabular-nums`}>
                  HK${totalHkd}
                </span>
              </div>
            </div>

            {errorMsg && (
              <div className="alert-error" role="alert">
                {errorMsg}
              </div>
            )}

            <button
              type="submit"
              className="btn btn-primary btn-lg tabular-nums"
              disabled={submitting}
              id="checkout-confirm-btn"
              style={{ width: '100%' }}
            >
              {submitting ? '正在確認訂單及付款…' : `確認模擬付款並落單・HK$${totalHkd}`}
            </button>

            <Link
              href="/"
              className="btn btn-ghost btn-sm"
              style={{ alignSelf: 'center' }}
            >
              ← 返回餐牌修改糖水
            </Link>
          </aside>
        </form>
      </div>
    </div>
  );
}
