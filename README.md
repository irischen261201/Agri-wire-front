# 蔬菜小道 Agri-Wire 前端

技術棧：React + TypeScript、Vite、Tailwind CSS v4（依 SRS）。

## 相關 repo

| repo | 放什麼 |
|---|---|
| Agri-wire-front（這裡） | 網站、手機 App、API 與推播程式 |
| [Agri-wire](https://github.com/irischen261201/Agri-wire) | ETL 程式、資料規格、官方原始資料與清洗後資料表 |

行情、供苗、氣象、貿易、颱風資料都來自 Agri-wire；線上 API 固定讀其中一個 commit（`supabase/functions/api/load.ts`），那邊更新後要改這個 commit 再重新部署。產量資料（DS03、DS04）放在這裡的 `supabase/data/`。

```bash
npm install
npm run dev      # 開發伺服器 http://localhost:5173
npm run build    # 型別檢查＋打包到 dist/
```

## 目前內容

- 首頁（對外介紹頁）：2026-12-27 改版為手作風單欄版面（版面與動態參考日本豆苗介紹頁，程式、插畫與文字都是自己的）。綠布車縫選單列、水彩首屏與木框看板、兩段功能介紹（物件依序出現的情境插畫＋吊掛木牌＋入口卡，內容在 `src/data/home.ts` 的 `features`）、七項商品產地（產區互動）、最新情報與聯絡、延伸連結。樣式在 `src/craft.css`，布料、緞帶、木框與貼紙圖由 `scripts/build_tone_assets.py`（插畫調色）、`scripts/build_craft_assets.py`、`scripts/build_scene_assets.py` 依序產生到 `public/assets/craft/`（`hero-fields.webp`、`taiwan-map.webp`、`farmer.webp` 例外，由使用者提供的插畫壓縮而來；換圖時要換檔名，否則看過的人會先看到快取裡的舊圖；地圖的縣市範圍在 `src/data/taiwanMap.ts`），共用元件在 `src/components/Craft.tsx`，只用於首頁。字體為 Google Fonts 的 Huninn（粉圓）。
- App 名稱是「蔬菜小道」，圖示、網頁圖示與啟動畫面取自 Logo 的圖案，由 `python scripts/build_app_icons.py`（需要 numpy、Pillow、scipy）從 `public/assets/brand/logo-original.png` 產生。
- 報價風險檢查（`#quote-check`）：選商品、交貨時間、填報價，直接看會不會賠；下方列官方資料的風險因素與 AI 判讀，並可下載每月報價前的行事曆提醒。
  - 數字在 `src/data/risk.json`，由 `python scripts/build_risk_data.py <ETL repo 路徑>`（需要 pandas）產生。
  - AI 判讀是事先寫好的文字（`src/data/quote.ts`），不是即時呼叫；更新資料時要一起重寫並更新各商品的 `readingDate`。
  - 七項商品都能檢查。柳橙用國產行情，蘋果和櫻桃用進口行情；水果有產季，漲跌只取 12 月到 2 月交貨的資料，每項約 25–30 組。
  - 可安裝成 App（`public/manifest.webmanifest`、`public/sw.js`，需要 HTTPS）。長按圖示的選單在 manifest 的 `shortcuts`（Android、電腦支援，iPhone 不支援，改用頁面上方選單）。右下角提醒助理有未讀消息才出現，規則在 `supabase/functions/push/notices.ts`。
  - 推播：`supabase/functions/push`（訂閱與發送）、`supabase/migrations`（資料表與每小時一次的排程，只發給選了該鐘點的訂閱）。消息規則 `notices.ts` 由網頁和後端共用；更新資料或規則後，要重新部署這個 function。VAPID 金鑰由 function 第一次執行時自動產生，存在資料庫，不在 repo 裡。
  - 推播核准（`#admin`）：供苗等風險消息要管理者核准才會出現在 App 和推播，使用者自己設定的報價日提醒不用。管理者帳號在 Supabase 的 Authentication 建立，再把 user_id 加進 `push_admins`。
  - 提醒只用 App 推播、桌面小工具和懸浮工具，不做 LINE 推播（2026-12-28 決定）。報價單的「複製 LINE 文字」只是複製，不會自動發送。
- 配色取自 `public/assets/source/brand-board-v2.png`，寫在 `src/index.css` 的 `@theme`。
- 首頁文字與商品資料集中在 `src/data/home.ts`。

## 報價單與價格預測

- 報價單（`#quotation`）：內容與輸出格式在 `src/data/quotation.ts`，A4 版面在 `src/data/quotationPage.ts`（畫成圖片再包成 PDF），分享、儲存、複製在 `src/data/deliver.ts`。公司章與填過的資料只存在使用者的裝置，簽名不儲存。
- 價格預測是參考資訊，以趨勢圖顯示過去週均價與預測範圍（`src/components/ForecastChart.tsx`），不影響賠賺試算。算法與回測在 `scripts/build_risk_data.py`，和 `risk.json` 一起產生。

## 手機 App（Android、iPhone）

用 Capacitor 把同一份網頁包成 App，另外加上原生桌面小工具。`npm run app` 會打包網頁並更新 `android/`、`ios/`，需要 Node 24 以上。

- 通知由手機自己排程（`src/data/plan.ts` 算出未來一年、`src/data/native.ts` 排入），不經過推播後端，沒有網路也會跳。不要求「鬧鐘」權限，可能比整點晚幾分鐘。
- 小工具只顯示 `plan.ts` 算好的內容。Android：`QuoteWidget.java`；iPhone：`ios/App/QuoteWidget/`。
- 桌面懸浮工具（只有 Android）：`FloatingService.java` 在離開 App 後顯示圖示，點開是 `CalculatorPanel.java`（計算機，1 台斤＝16 兩＝0.6 公斤）。由 App 內的 `FloatingTool.tsx` 開關，需要「顯示在其他應用程式上層」權限。
- 供苗資料包在 App 裡，更新資料後要重新發 App。
- `.github/workflows/app.yml`（Android）和 `ios.yml`（iPhone）會打包並在模擬器上檢查，安裝檔在該次執行的 Artifacts。iPhone 的安裝檔沒有簽章，不能直接安裝；要裝到實機，需要 Apple 開發者帳號，並在 Xcode 為 App 和 QuoteWidget 兩個 target 選 Team。

## 上線

推到 `main` 時，`.github/workflows/pages.yml` 會打包並部署到 GitHub Pages。Settings → Pages 的 Source 要選「GitHub Actions」。

## 待接

- 「最新情報」與商品卡的最新一則情報目前是示意資料，等情報卡 API（/api/v1）上線後改為讀取。
- 「登入平台」連到 `/login`，正式網址確定後改 `src/data/home.ts` 的 `links`。
- `public/assets/web/` 是首頁用的壓縮版插畫（由原始 PNG 縮圖轉 WebP），原始檔保留不動。

素材說明見 [README-assets.md](README-assets.md)。

## 登入、儀表板和 API

- 頁面：`#login`、`#dashboard`、`#product/<商品>`、`#workbench`（關注、歷史重演）、`#admin`（推播核准、颱風核准、資料狀態）、`#faq`。
- 登入用 Supabase Auth（`src/data/session.ts`）。可以用 Google 帳號註冊或登入，也可以用後台建立的電子郵件帳號；管理者要再加進 `public.push_admins`。
- Google 登入要先在 Supabase 後台開啟 Google，並把網站網址和 `agriwire://login` 加進 Redirect URLs；沒開啟時，登入頁不會顯示 Google 按鈕。
- API 是 Edge Function `supabase/functions/api`，路徑 `/functions/v1/api/v1/…`，路由都在 `handler.ts`。官方資料不用登入；`/me`、`/decision` 只回傳本人的資料；`/system`、`/admin` 只給管理者。
- API 文件：<https://irischen261201.github.io/Agri-wire-front/api-docs.html>（`public/api-docs.html`，Swagger UI），可以直接執行 GET；不用登入的路由會回傳真實資料。
- 資料表在 `agri` schema，不會被 Supabase 的自動 API 開放。資料固定到 2026-11-30，由 `load.ts` 從 ETL repo 的固定版本載入。
- 年度產量（農情調查、果品生產概況）放在 `supabase/data/`，由 `scripts/build_production_data.py` 從官方回應整理；農業部網站只接受臺灣的網路。
- 測試 API 要有 PostgreSQL：`DATABASE_URL=… ETL_DATA=<ETL repo>/etl/data npm test`。會清空那個資料庫的 `agri` 和 `auth`，不要指到正式環境。沒設定時會略過。

## 備份資料庫

正式專案（agri-wire-push）每天臺北凌晨 3 點把資料複製到另一個 Supabase 專案（agri-wire-backup）。

- 流程：`supabase/functions/backup` 讀出 21 張表、簽章後送出，`supabase/backup/functions/receive` 檢查簽章並暫存，最後由 `backup.apply` 一次換上。筆數或內容和正式資料庫不同時整次取消，保留上一次的備份。
- `agri` 和 `public` 的資料表和正式專案相同。會變動的小表另外每天留一份在 `backup.history`，保留 30 天。每次備份的紀錄在 `backup.runs`。
- 帳號只備份 id、電子郵件和登入方式，不含密碼。推播訂閱和金鑰不備份，換到新專案時要請使用者重新開啟通知。
- 這是資料備份，網站不會自動切換過去。
- 新增資料表時，要一起改 `send.ts` 的 `SOURCES`、`schema.sql` 的 `backup.apply`，並在備份專案建立同樣的表。
- 重建備份專案：執行 `push_approval`、`data_api`、`agri_rls`、`production` 四個 migration，再執行 `supabase/backup/schema.sql`，部署 `receive`，最後把正式專案 `public.backup_config` 的 `public_key` 放進 `backup.config`。
- 測試：`BACKUP_TEST_URL=<本機 PostgreSQL> ETL_DATA=<ETL repo>/etl/data npm test`。
