'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import styles from './Header.module.css';

export default function Header() {
  const pathname = usePathname();
  const { user, loading } = useAuth();
  const { itemCount, subtotal, openDrawer } = useCart();

  return (
    <header className={styles.header}>
      <div className={`container ${styles.inner}`}>
        <div className={styles.brandGroup}>
          <Link href="/" className={styles.brandLink} aria-label="晚甜・港式糖水首頁">
            <span className={styles.brandMark} aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                <path
                  d="M4 11H20C20 15.9706 16.4183 20 12 20C7.58172 20 4 15.9706 4 11Z"
                  stroke="currentColor"
                  strokeWidth="1.9"
                  strokeLinejoin="round"
                />
                <path
                  d="M9 20H15"
                  stroke="currentColor"
                  strokeWidth="1.9"
                  strokeLinecap="round"
                />
                <path
                  d="M9 7C9 5.5 10 4.8 10 3.5M14 7C14 5.5 15 4.8 15 3.5"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                />
              </svg>
            </span>
            <span className={styles.brandText}>
              <span className={styles.brandTitle}>晚甜糖水</span>
              <span className={styles.brandSub}>MAAN TIM · HK DESSERT</span>
            </span>
          </Link>
          <span className={styles.branchTag}>旺角店・外賣自取</span>
        </div>

        <nav className={styles.navActions} aria-label="主導覽">
          <Link
            href="/"
            className={`${styles.navLink} ${styles.navLinkHomeMobile} ${
              pathname === '/' ? styles.navLinkActive : ''
            }`}
          >
            餐牌落單
          </Link>

          <Link
            href="/staff"
            className={`${styles.navLink} ${styles.navLinkHideMobile} ${
              pathname === '/staff' ? styles.navLinkActive : ''
            }`}
          >
            店員接單
          </Link>

          {!loading && user ? (
            <Link
              href="/member"
              className={styles.memberChip}
              id="header-member-link"
            >
              <span>{user.name}</span>
              <span className={`${styles.pointsPill} tabular-nums`}>
                {user.points} 分
              </span>
            </Link>
          ) : (
            <Link
              href="/auth"
              className={`${styles.navLink} ${
                pathname === '/auth' ? styles.navLinkActive : ''
              }`}
              id="header-login-link"
            >
              會員登入
            </Link>
          )}

          <button
            type="button"
            className={styles.cartButton}
            onClick={openDrawer}
            id="header-cart-button"
            aria-label={`開啟外賣車，現有 ${itemCount} 件糖水`}
          >
            <span>外賣車</span>
            <span className={`${styles.cartCountBadge} tabular-nums`}>
              {itemCount}
            </span>
            {itemCount > 0 && (
              <span className={`${styles.cartPriceText} tabular-nums`}>
                HK${subtotal}
              </span>
            )}
          </button>
        </nav>
      </div>
    </header>
  );
}
