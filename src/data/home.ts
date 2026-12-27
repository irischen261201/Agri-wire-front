// 首頁內容。商品、產區依專案 12/15 決定與 113 年農情統計核對的測站產區。
// 最新情報目前是「示意資料」，等後端 /api/v1 情報卡上線後改成 API 讀取。

import type { SceneName } from '../components/Scene'

export type RegionId = 'yilan' | 'nantou' | 'changhua' | 'yunlin' | 'import'

export interface Region {
  id: RegionId
  name: string
  detail: string
  /** 名牌在地圖上的位置，座標見 taiwanMap.ts */
  x: number
  y: number
}

export const regions: Region[] = [
  { id: 'yilan', name: '宜蘭', detail: '大同（南山）', x: 845, y: 405 },
  { id: 'nantou', name: '南投', detail: '仁愛（梅峰）', x: 596, y: 690 },
  { id: 'changhua', name: '彰化', detail: '溪州・埔鹽・芳苑', x: 265, y: 625 },
  { id: 'yunlin', name: '雲林', detail: '土庫・古坑', x: 212, y: 762 },
  { id: 'import', name: '進口', detail: '關務署進口月報', x: 140, y: 1330 },
]

export interface Crop {
  id: string
  name: string
  /** 產區文字 */
  origin: string
  regions: RegionId[]
  track: string
  note?: string
  /** 單品插畫（A11–A17） */
  image: string
  /** 首屏的白邊貼紙。檔名要寫完整，App 打包時才不會被當成沒用到的素材刪掉 */
  sticker: string
}

export const crops: Crop[] = [
  { id: 'cabbage', name: '甘藍', origin: '宜蘭大同・南投仁愛・雲林', regions: ['yilan', 'nantou', 'yunlin'], track: '供苗、行情、採收期', image: './assets/illust/crop-cabbage.webp', sticker: './assets/craft/sticker-crop-cabbage.webp' },
  { id: 'napa', name: '大白菜', origin: '彰化溪州', regions: ['changhua'], track: '供苗、行情、進口月報', image: './assets/illust/crop-napa.webp', sticker: './assets/craft/sticker-crop-napa.webp' },
  { id: 'cauliflower', name: '花椰菜', origin: '彰化埔鹽', regions: ['changhua'], track: '供苗、行情', note: '指白花椰菜，不含青花菜', image: './assets/illust/crop-cauliflower.webp', sticker: './assets/craft/sticker-crop-cauliflower.webp' },
  { id: 'scallion', name: '青蔥', origin: '彰化芳苑・埔鹽', regions: ['changhua'], track: '颱風事件、行情、休市', image: './assets/illust/crop-scallion.webp', sticker: './assets/craft/sticker-crop-scallion.webp' },
  { id: 'orange', name: '柳橙', origin: '雲林古坑', regions: ['yunlin', 'import'], track: '行情、進口貿易', note: '年度產量面積於第二階段加入', image: './assets/illust/crop-orange.webp', sticker: './assets/craft/sticker-crop-orange.webp' },
  { id: 'apple', name: '蘋果', origin: '進口為主', regions: ['import'], track: '進口月報、國別、行情', image: './assets/illust/crop-apple.webp', sticker: './assets/craft/sticker-crop-apple.webp' },
  { id: 'cherry', name: '櫻桃', origin: '進口', regions: ['import'], track: '進口月報、國別、行情', image: './assets/illust/crop-cherry.webp', sticker: './assets/craft/sticker-crop-cherry.webp' },
]

export interface Feature {
  id: string
  /** 木牌上緣小標、圓徽章的字、小標、大標 */
  tab: string
  stamp: string
  sub: string
  title: string
  /** 每行一條點線；label 會用標籤標出來 */
  lines: { label?: string; text: string }[]
  cards: { href: string; image: string; sub: string; title: string }[]
  note: { tag: string; text: string; image: string }
  scene: SceneName
  sceneAlt: string
}

/** 功能介紹：情境插畫＋吊掛木牌＋說明＋兩張入口卡＋一句話。系統只算風險，不給建議價（SRS 非目標）。 */
export const features: Feature[] = [
  {
    id: 'quote',
    tab: '報價前先看一眼！',
    stamp: '算',
    sub: '會不會賠',
    title: '報價試算怎麼用',
    lines: [
      { label: '步驟 1', text: '選商品和交貨時間。' },
      { label: '步驟 2', text: '填報價和今天的進貨成本。' },
      { label: '步驟 3', text: '看進貨漲到多少會開始賠錢，' },
      { text: '再看進價高低時各賺賠多少。' },
    ],
    cards: [
      { href: '#quote-check', image: './assets/craft/tone-step-2-quote.webp', sub: '填幾個數字就好', title: '檢查我的報價' },
      { href: '#reminder', image: './assets/craft/tone-step-1-calendar.webp', sub: '每月不漏看', title: '報價前提醒我' },
    ],
    note: { tag: '先說清楚', text: '報價由你自己填，系統只算風險，不提供建議價。', image: './assets/craft/sticker-step-3-margin.webp' },
    scene: 'desk',
    sceneAlt: '行口工作桌插畫：蔬菜、磅秤、報價單和計算機',
  },
  {
    id: 'why',
    tab: '數字從哪裡來？',
    stamp: '看',
    sub: '官方資料',
    title: '看得懂的理由',
    lines: [
      { label: '看上游', text: '供苗株數與採收期' },
      { label: '看產地', text: '產區測站的雨量與風' },
      { label: '看事件', text: '颱風前後的量價變化' },
      { label: '看進口', text: '關務署進口月報與國別' },
      { label: '看出處', text: '每個數字都標來源' },
    ],
    cards: [
      { href: '#map', image: './assets/illust/crop-cabbage.webp', sub: '點地圖就知道', title: '七項商品產地' },
      { href: '#news', image: './assets/craft/tone-reason-03-typhoon.webp', sub: '預警與月報', title: '最新情報' },
    ],
    note: { tag: '我們做的事', text: '把散在各處的官方產銷資料，整理成提前一個月報價時用得上的情報。', image: './assets/craft/sticker-magnifier.webp' },
    scene: 'lab',
    sceneAlt: '觀察桌插畫：氣象測站、菜苗、放大鏡，牆上掛著颱風和貨輪的畫',
  },
]

export interface NewsItem {
  date: string
  title: string
}

export interface NewsCategory {
  name: string
  featured: string
  items: NewsItem[]
}

/** 示意資料：版面用，不是真實情報。 */
export const newsCategories: NewsCategory[] = [
  {
    name: '行情預警',
    featured: '[示意] 甘藍到貨量連續一週高於近三年同期',
    items: [
      { date: '[日期]', title: '[示意] 青蔥休市前後到貨變化' },
      { date: '[日期]', title: '[示意] 大白菜代表規格價差擴大' },
    ],
  },
  {
    name: '供苗與 30 日展望',
    featured: '[示意] 本月甘藍供苗株數與去年同期比較',
    items: [
      { date: '[日期]', title: '[示意] 花椰菜供苗月報更新' },
      { date: '[日期]', title: '[示意] 結球白菜供苗觀察' },
    ],
  },
  {
    name: '颱風事件',
    featured: '[示意] 過去颱風事件後青蔥量價回顧',
    items: [
      { date: '[日期]', title: '[示意] 產區測站雨量與陣風紀錄' },
      { date: '[日期]', title: '[示意] 颱風事件清單更新' },
    ],
  },
  {
    name: '進口貿易',
    featured: '[示意] 蘋果進口量按國別月報',
    items: [
      { date: '[日期]', title: '[示意] 櫻桃進口季節開始' },
      { date: '[日期]', title: '[示意] 柳橙進口與批發到貨量對照' },
    ],
  },
]

export const links = {
  quote: '#quote-check',
  // TODO：登入頁網址確定後替換
  login: '/login',
  reminder: '#reminder',
  allNews: '#news',
  sources: '#sources',
  contact: '#contact',
  faq: '#faq',
}

/** 頁面下方車縫卡裡的延伸連結。 */
export const sideBanners = [
  { title: '設定推播', sub: '有消息才會提醒，不會打擾你', image: './assets/craft/tone-step-1-calendar.webp', href: '#reminder' },
  { title: '資料來源與更新狀態', sub: '農業部・氣象署・關務署', image: './assets/craft/tone-reason-05-magnifier.webp', href: '#sources' },
  { title: '颱風事件回顧', sub: '只收已核准、有陸警的事件', image: './assets/craft/tone-reason-03-typhoon.webp', href: '#news' },
  { title: '進口貿易月報', sub: '大白菜・柳橙・蘋果・櫻桃', image: './assets/craft/tone-reason-04-ship.webp', href: '#news' },
]
