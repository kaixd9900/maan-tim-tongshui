import React from 'react';
import Link from 'next/link';
import styles from './Footer.module.css';

export default function Footer() {
  return (
    <footer className={styles.footer}>
      <div className="container">
        <div className={styles.grid}>
          <div>
            <div className={styles.brandName}>晚甜・港式糖水 Maan Tim Tong Shui</div>
            <p className={styles.desc}>
              每日石磨鮮製古法糊類、慢熬十年陳皮紅豆沙及新鮮水果楊枝撈品。網上落單預訂外賣自取，免排隊即到即拎。
            </p>
          </div>

          <div>
            <div className={styles.heading}>旺角總店（外賣自取專櫃）</div>
            <ul className={styles.infoList}>
              <li>地址：旺角登打士街 43H 號地下</li>
              <li>營業時間：每日 14:00 – 01:00</li>
              <li>取餐預計時間：落單後約 15 – 20 分鐘</li>
              <li>查詢電話：2388 9410（示範專線）</li>
            </ul>
          </div>

          <div>
            <div className={styles.heading}>網站功能捷徑</div>
            <ul className={styles.infoList}>
              <li>
                <Link href="/" className={styles.link}>
                  瀏覽糖水餐牌
                </Link>
              </li>
              <li>
                <Link href="/auth" className={styles.link}>
                  會員登入 / 新會員註冊
                </Link>
              </li>
              <li>
                <Link href="/member" className={styles.link}>
                  會員積分及自取訂單紀錄
                </Link>
              </li>
              <li>
                <Link href="/staff" className={styles.link}>
                  店員接單及餐牌庫存看板（示範）
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className={styles.bottomBar}>
          <span>© 2026 晚甜・港式糖水 — 本地試手原型（SQLite + 模擬香港付款流程）</span>
          <span>支援部署至 Vercel（Turso LibSQL）或 Cloudflare</span>
        </div>
      </div>
    </footer>
  );
}
