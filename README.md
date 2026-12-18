# 蔬果小道 Agri-Wire 前端

技術棧：React + TypeScript、Vite、Tailwind CSS v4（依 SRS）。

```bash
npm install
npm run dev      # 開發伺服器 http://localhost:5173
npm run build    # 型別檢查＋打包到 dist/
```

## 目前內容

- 首頁（對外介紹頁）：2026-12-18 依使用者提供的參考圖改版（只取版面，不用對方文字圖片）。滿版水彩插畫＋左側直式標誌卡、橫向選單列，下方主欄＋右側欄：看得懂的理由（中央徽章＋五張理由卡）、報價試算三步驟、七項商品產地（產區互動）、最新情報、我們可以幫忙；側欄放說明卡、聯絡卡、UAT 回饋與橫幅；灰色兩層頁尾。
- 配色取自 `public/assets/source/brand-board-v2.png`，寫在 `src/index.css` 的 `@theme`。
- 首頁文字與商品資料集中在 `src/data/home.ts`。

## 待接

- 「最新情報」與商品卡的最新一則情報目前是示意資料，等情報卡 API（/api/v1）上線後改為讀取。
- 「登入平台」連到 `/login`、「加入 LINE」連到 `#line`，正式網址確定後改 `src/data/home.ts` 的 `links`。
- `public/assets/web/` 是首頁用的壓縮版插畫（由原始 PNG 縮圖轉 WebP），原始檔保留不動。

素材說明見 [README-assets.md](README-assets.md)。
