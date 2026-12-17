'use client';

import React, { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import styles from './auth.module.css';

function AuthPageInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTarget = searchParams.get('redirect') || '/member';

  const { user, loading, login, register } = useAuth();
  const { showToast } = useToast();

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Login fields
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Register fields
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regPassword, setRegPassword] = useState('');

  useEffect(() => {
    if (!loading && user) {
      router.replace(redirectTarget);
    }
  }, [loading, user, router, redirectTarget]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSubmitting(true);
    const res = await login(loginEmail, loginPassword);
    setSubmitting(false);

    if (!res.ok) {
      setErrorMsg(res.error || '登入失敗');
      return;
    }
    showToast('歡迎返嚟！已成功登入會員');
    router.push(redirectTarget);
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSubmitting(true);
    const res = await register({
      name: regName,
      email: regEmail,
      phone: regPhone,
      password: regPassword,
    });
    setSubmitting(false);

    if (!res.ok) {
      setErrorMsg(res.error || '註冊失敗');
      return;
    }
    showToast('註冊成功！已送上 50 迎新積分');
    router.push(redirectTarget);
  };

  const fillDemoAccount = () => {
    setMode('login');
    setErrorMsg('');
    setLoginEmail('demo@maantim.hk');
    setLoginPassword('tongshui123');
  };

  return (
    <div className={styles.pageWrap}>
      <div className="container">
        <div className={styles.authGrid}>
          <section className={styles.benefitPanel}>
            <div className={styles.eyebrow}>晚甜・會員積分計劃</div>
            <h1 className={styles.panelTitle}>登入會員，糖水外賣自取更快捷</h1>
            <p className={styles.panelText}>
              免費註冊成為晚甜會員，每次網上落單自取都可儲分當錢使，仲會幫你記低最啱心水嘅甜度及冷熱偏好。
            </p>

            <ul className={styles.perkList}>
              <li className={styles.perkItem}>
                <span className={styles.perkBadge}>1</span>
                <div>
                  <div className={styles.perkTitle}>新會員即時送 50 積分</div>
                  <div className={styles.perkDesc}>
                    註冊完成即賞 50 分（等同 HK$5 折扣），即刻可以喺結帳時使用。
                  </div>
                </div>
              </li>
              <li className={styles.perkItem}>
                <span className={styles.perkBadge}>2</span>
                <div>
                  <div className={styles.perkTitle}>消費每 HK$10 賺 1 積分</div>
                  <div className={styles.perkDesc}>
                    每 50 積分可於落單時即時扣減 HK$5，積分紀錄透明清晰。
                  </div>
                </div>
              </li>
              <li className={styles.perkItem}>
                <span className={styles.perkBadge}>3</span>
                <div>
                  <div className={styles.perkTitle}>記憶甜度偏好＋一鍵再落單</div>
                  <div className={styles.perkDesc}>
                    預設「少甜／微甜」自動套用落餐牌視窗，會員中心可隨時重溫或重複昔日訂單。
                  </div>
                </div>
              </li>
            </ul>
          </section>

          <section className={styles.formCard}>
            <div className={styles.tabRow} role="tablist">
              <button
                type="button"
                role="tab"
                id="tab-login"
                aria-selected={mode === 'login'}
                className={`${styles.tabBtn} ${mode === 'login' ? styles.tabBtnActive : ''}`}
                onClick={() => {
                  setMode('login');
                  setErrorMsg('');
                }}
              >
                會員登入
              </button>
              <button
                type="button"
                role="tab"
                id="tab-register"
                aria-selected={mode === 'register'}
                className={`${styles.tabBtn} ${
                  mode === 'register' ? styles.tabBtnActive : ''
                }`}
                onClick={() => {
                  setMode('register');
                  setErrorMsg('');
                }}
              >
                新會員註冊
              </button>
            </div>

            {errorMsg && (
              <div className="alert-error" style={{ marginBottom: 16 }} role="alert">
                {errorMsg}
              </div>
            )}

            {mode === 'login' ? (
              <form onSubmit={handleLogin} className={styles.form}>
                <div className="field-group">
                  <label htmlFor="login-email" className="field-label">
                    電郵地址
                  </label>
                  <input
                    id="login-email"
                    type="email"
                    required
                    className="field-input"
                    placeholder="example@email.com"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                  />
                </div>

                <div className="field-group">
                  <label htmlFor="login-password" className="field-label">
                    密碼
                  </label>
                  <input
                    id="login-password"
                    type="password"
                    required
                    className="field-input"
                    placeholder="請輸入密碼"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                  />
                </div>

                <button
                  type="submit"
                  className="btn btn-primary btn-lg"
                  disabled={submitting}
                  id="login-submit-btn"
                  style={{ marginTop: 6 }}
                >
                  {submitting ? '登入中…' : '登入會員帳號'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleRegister} className={styles.form}>
                <div className="field-group">
                  <label htmlFor="reg-name" className="field-label">
                    稱呼 / 姓名
                  </label>
                  <input
                    id="reg-name"
                    type="text"
                    required
                    minLength={2}
                    maxLength={40}
                    className="field-input"
                    placeholder="例如：陳小姐 / Kelvin"
                    value={regName}
                    onChange={(e) => setRegName(e.target.value)}
                  />
                </div>

                <div className="field-group">
                  <label htmlFor="reg-phone" className="field-label">
                    香港聯絡電話（8 位數字）
                  </label>
                  <input
                    id="reg-phone"
                    type="tel"
                    required
                    className="field-input"
                    placeholder="例如：91234567"
                    value={regPhone}
                    onChange={(e) => setRegPhone(e.target.value)}
                  />
                </div>

                <div className="field-group">
                  <label htmlFor="reg-email" className="field-label">
                    電郵地址
                  </label>
                  <input
                    id="reg-email"
                    type="email"
                    required
                    className="field-input"
                    placeholder="example@email.com"
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                  />
                </div>

                <div className="field-group">
                  <label htmlFor="reg-password" className="field-label">
                    設定密碼（至少 6 位字元）
                  </label>
                  <input
                    id="reg-password"
                    type="password"
                    required
                    minLength={6}
                    className="field-input"
                    placeholder="請設定至少 6 位密碼"
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                  />
                </div>

                <button
                  type="submit"
                  className="btn btn-primary btn-lg"
                  disabled={submitting}
                  id="register-submit-btn"
                  style={{ marginTop: 6 }}
                >
                  {submitting ? '建立帳號中…' : '立即註冊（送 50 積分）'}
                </button>
              </form>
            )}

            <div className={styles.demoBox}>
              <div className={styles.demoHeader}>本地示範測試帳號（內含 120 積分及示範訂單）</div>
              <div className={styles.demoCreds}>
                電郵：<code>demo@maantim.hk</code> ・ 密碼：<code>tongshui123</code>
              </div>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={fillDemoAccount}
                id="fill-demo-account-btn"
                style={{ alignSelf: 'flex-start' }}
              >
                一鍵填入示範會員帳號
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

export default function AuthPage() {
  return (
    <Suspense
      fallback={
        <div className="container" style={{ padding: '48px 24px', textAlign: 'center' }}>
          載入會員頁面中…
        </div>
      }
    >
      <AuthPageInner />
    </Suspense>
  );
}
