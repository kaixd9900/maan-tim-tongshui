# 晚甜・港式糖水 Maan Tim Tong Shui

港式糖水「網上落單＋外賣自取」本地全端原型（Next.js App Router + Vanilla CSS + 本地 SQLite `@libsql/client`）。

## 主要功能

1. **分類港式糖水餐牌（26 款經典及人氣甜品・6 大分類）**
   - **古法生磨糊類**：古法石磨黑芝麻糊、生磨合桃糊、蛋白杏仁茶、黑白配、生磨腰果露
   - **傳統中式糖水**：十年陳皮紅豆沙、海帶臭草綠豆沙、桑寄生蓮子蛋茶、老薑番薯糖水、腐竹白果薏米糖水
   - **鮮果楊枝撈品**：招牌楊枝甘露、芒果白雪黑糯米、榴槤忘返（D24 榴槤白雪黑糯米）、西瓜芒果汁西米露
   - **養生燉品滋補**：桃膠雪燕燉鮮奶、紅棗桂圓燉雪蛤、川貝雪梨燉海底椰、薑汁撞奶（即叫即撞）
   - **芋圓仙草豆腐花**：手工芋圓仙草凍、三色芋圓椰汁紫米露、石磨山水豆腐花、芝麻糊撞豆腐花
   - **港式班戟及小食**：鮮果芒果班戟、D24 榴槤班戟、流心黑芝麻湯圓、宇治抹茶心太軟配雪糕
   - 支援關鍵字搜尋、冷熱／招牌篩選、自選熱食／凍食、甜度（正常甜／少甜／微甜／走甜）、10 款加配料（湯圓、小丸子、芋圓、仙草、桃膠等）及備註。

2. **會員登入及積分系統（`/auth`、`/member`）**
   - 使用 Node.js `scrypt` 雜湊密碼＋隨機鹽值，以及 SQLite 儲存的 `HttpOnly` Session Cookie。
   - 註冊即送 50 迎新積分，每次付款每 HK$10 賺取 1 積分，結帳時每 50 積分可扣減 HK$5。
   - 會員中心支援修改個人聯絡資料、預設甜度及冷熱偏好、查看歷史訂單與積分變動紀錄，以及「一鍵再落單」。

3. **外賣自取結帳及模擬香港付款（`/checkout`、`/orders/[orderCode]`）**
   - 選擇「盡快取餐」或預約自取時段、免費餐具／走餐具選項，所有價格由後端從 SQLite 實時計算驗證。
   - 內建香港常用付款方式模擬介面：**FPS 轉數快**、**PayMe**、**信用卡 / 扣帳卡**、**AlipayHK / WeChat Pay HK**。
   - 完成後產生專屬取餐號碼（例如 `#A102`）及 4 階段實時製作進度追蹤頁面。

4. **店員接單及餐牌庫存示範看板（`/staff`）**
   - 查看所有外賣訂單並一鍵推進狀態（已接單 → 製作中 → 已完成請取餐 → 已取餐）。
   - 即時切換各款糖水的「供應中 / 今日售罄」狀態。

---

## 本地啟動方法

```bash
npm install
npm run dev
```

開啟瀏覽器進入 `http://localhost:3000`。

首次請求或啟動時會自動建立並初始化本地 SQLite 資料庫檔案：`data/tongshui.db`。

### 預載示範會員帳號
- **電郵**：`demo@maantim.hk`
- **密碼**：`tongshui123`
- （登入頁亦設有「一鍵填入示範會員帳號」按鈕，內含 120 積分及兩張示範訂單。）

---

## 專案目錄結構

```text
src/
├── app/
│   ├── api/              # Next.js Route Handlers (menu, auth, orders, payments, staff)
│   ├── auth/             # 會員登入與註冊頁
│   ├── checkout/         # 外賣自取與模擬香港付款頁
│   ├── member/           # 會員資料、偏好、訂單歷史與積分紀錄
│   ├── orders/[orderCode]/ # 取餐憑證與即時進度追蹤
│   ├── staff/            # 店員接單與庫存管理看板（示範）
│   ├── globals.css       # Vanilla CSS 設計系統
│   ├── layout.tsx        # 網站字體與全域 Provider
│   └── page.tsx          # 分類糖水餐牌主頁（SSR 讀取 SQLite）
├── components/           # Header, Footer, MenuStorefront, ProductModal, CartDrawer
├── context/              # AuthContext, CartContext, ToastContext
└── lib/
    ├── auth.ts           # Session Cookie 與認證查詢
    ├── crypto.ts         # scrypt 密碼雜湊與 SHA-256 token 處理
    ├── db.ts             # @libsql/client 連線與資料表建立
    ├── order-queries.ts  # 訂單與項目關聯查詢
    ├── payment-provider.ts # 可替換付款介面（LocalMockPaymentProvider）
    ├── seed.ts           # 6 大分類・26 款港式糖水・10 款配料初始化
    └── types.ts          # 共用 TypeScript 型別定義
```

## 上線部署指引

如準備將此專案部署至 **Vercel** 或 **Cloudflare** 並切換為正式雲端資料庫與真實收款閘道，請參閱 [`DEPLOYMENT.md`](./DEPLOYMENT.md)。
