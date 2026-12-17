# 上線部署指南（Vercel / Cloudflare）

本原型刻意採用 **Next.js App Router + `@libsql/client` 異步 SQL 層 + 可替換 `PaymentProvider` 介面**，因此由本地 SQLite (`file:./data/tongshui.db`) 遷移到 Serverless 雲端環境時，幾乎毋須重寫業務邏輯。

---

## 方案 A：部署至 Vercel（最推薦・零改動體驗）

Vercel Serverless Function 屬於無狀態執行環境，不可依賴本地寫入 `data/tongshui.db` 檔案，只需要將 `DATABASE_URL` 換成 **Turso（雲端 LibSQL / SQLite）** 即可：

1. **建立 Turso 資料庫**
   - 安裝 Turso CLI 並建立資料庫：
     ```bash
     turso db create maan-tim-tongshui
     turso db show maan-tim-tongshui --url
     turso db tokens create maan-tim-tongshui
     ```
2. **將 GitHub Repo 連接 Vercel**
   - 於 Vercel 匯入此 GitHub Repository。
   - 在 Vercel Project Settings → **Environment Variables** 設定：
     - `DATABASE_URL`: `libsql://你的資料庫名稱-帳號.turso.io`
     - `DATABASE_AUTH_TOKEN`: 剛產生的 Turso Auth Token
   - 重新部署後，初次存取會自動於 Turso 建立資料表並寫入初始港式糖水餐牌。

---

## 方案 B：部署至 Cloudflare Pages / Workers

使用官方 OpenNext Cloudflare 轉接器（`@opennextjs/cloudflare`）即可部署 Next.js App Router：

1. **啟用 Node.js 相容性**
   - 本專案密碼雜湊使用了 `node:crypto` (`scryptSync`)，於 `wrangler.toml` / `wrangler.jsonc` 加入 `compatibility_flags = ["nodejs_compat"]`。
2. **資料庫選擇**
   - **Turso HTTP 模式**：於 `src/lib/db.ts` 在 Edge/Workers 環境改用 `@libsql/client/web`（同樣讀取 `DATABASE_URL=libsql://...` 與 `DATABASE_AUTH_TOKEN`），無需更改 SQL 查詢。
   - **或改用 Cloudflare D1**：將 `src/lib/db.ts` 內的 `execute` / `executeMultiple` 包裝改為呼叫 `env.DB.prepare(...).bind(...).all()` 即可，其餘所有資料表結構（SQLite 語法）100% 相容 D1。

---

## 接入真實香港收款（替換模擬付款）

目前 `src/lib/payment-provider.ts` 內實作了 `LocalMockPaymentProvider`。上線收真實款項時：

1. **使用 Stripe（支援 Visa / Mastercard / Apple Pay / Google Pay / AlipayHK / WeChat Pay）**：
   - 於 `src/lib/payment-provider.ts` 新增 `StripePaymentProvider`，在建立 Checkout Session 或確認 `PaymentIntent` 成功後才透過 Webhook 將訂單更新為 `payment_status = 'paid'` 與 `order_status = 'confirmed'`。
2. **保護 `/staff` 店員看板**：
   - 本原型為方便本地試手，`/staff` 與 `/api/staff/*` 暫未設密碼鎖；正式上線前應加上店員 PIN 碼或 Admin Role 權限檢查。
