import raw from './risk.json'

export type ProductId = 'CABBAGE' | 'CHN_CABBAGE' | 'CAULIFLOWER' | 'SCALLION'

export interface Seedling {
  start: string
  end: string
  count: number
  avg3yr: number
  pct: number
  light: string
}

export interface ForecastWeek {
  weekEnd: string
  price: number
  low: number
  high: number
  /** 回測平均誤差（%） */
  error: number
  tests: number
}

interface ProductRisk {
  forecast: ForecastWeek[]
  /** 最近 52 週的實際週均價：[週日日期, 元/公斤] */
  history: [string, number][]
  lastPrice: number
  prev4Price: number
  ratios: Record<string, number[]>
  samples: Record<string, number>
  seedlings: Seedling[]
  rain: { station: string; county: string; november: Record<string, number> }
}

export const dataEnd = raw.dataEnd
export const risk = raw.products as unknown as Record<ProductId, ProductRisk>

export interface Product {
  id: ProductId
  name: string
  image: string
  /** 欄位預填的範例，不是建議報價 */
  example: { price: string; cost: string; other: string; qty: string }
  /** 供苗與採收期價格的關聯強弱（2024-01 至 2026-11 等級相關） */
  seedlingNote: string
  /** AI 判讀：由 Claude 於 2026-12-26 依 risk.json 的官方資料撰寫，未經人工審核。資料更新時要重寫。 */
  aiReading: { label: string; text: string }[]
}

export const aiReadingDate = '2026-12-26'

export const products: Product[] = [
  {
    id: 'CABBAGE',
    name: '高麗菜',
    image: './assets/illust/crop-cabbage.webp',
    example: { price: '30', cost: '22', other: '2', qty: '1000' },
    seedlingNote: '過去三年苗多時價格偏低，但關聯偏弱',
    aiReading: [
      { label: '貨量', text: '1 月上、中旬採收的供苗略多於近三年平均，而且亮紅燈，貨源看起來不缺。' },
      { label: '進價', text: '1 月上、中旬大漲的壓力較小。' },
      { label: '要小心', text: '2 月上旬的供苗少 15%，又接近春節，越晚交貨越要替進價上漲留空間。' },
      { label: '不確定', text: '供苗和價格的關聯偏弱，寒流或大雨仍可能讓結果相反。' },
    ],
  },
  {
    id: 'CHN_CABBAGE',
    name: '大白菜',
    image: './assets/illust/crop-napa.webp',
    example: { price: '34', cost: '26', other: '2', qty: '1000' },
    seedlingNote: '過去三年供苗和到貨量較有關，和價格的關聯偏弱',
    aiReading: [
      { label: '貨量', text: '12 月下旬到 1 月中旬採收的供苗，比近三年平均少 17% 到 26%，到貨可能偏少。' },
      { label: '進價', text: '這段期間有上漲壓力。' },
      { label: '要小心', text: '1 月下旬以後的供苗還沒有資料，越晚交貨越難判斷。' },
      { label: '報價前', text: '再看一次新的供苗公告。' },
    ],
  },
  {
    id: 'CAULIFLOWER',
    name: '白花椰菜',
    image: './assets/illust/crop-cauliflower.webp',
    example: { price: '60', cost: '45', other: '3', qty: '500' },
    seedlingNote: '過去三年供苗和價格幾乎看不出關聯',
    aiReading: [
      { label: '貨量', text: '1 月到 2 月上旬採收的供苗，比近三年平均少 25% 到 51%，看起來偏緊。' },
      { label: '進價', text: '不能只憑供苗認定會漲，過去三年兩者幾乎沒有關聯。' },
      { label: '要小心', text: '價格本來就容易大起大落，這項商品應先看歷史波動。' },
    ],
  },
  {
    id: 'SCALLION',
    name: '青蔥',
    image: './assets/illust/crop-scallion.webp',
    example: { price: '85', cost: '65', other: '4', qty: '300' },
    seedlingNote: '',
    aiReading: [
      { label: '貨量', text: '青蔥沒有官方供苗資料，無法提前判斷下個月的貨量。' },
      { label: '進價', text: '11 月底的均價比四週前低。' },
      { label: '要小心', text: '過去價格常在幾週內大幅變動，主要風險是波動本身。' },
      { label: '報價前', text: '報長天期的固定價，先確認自己能承受多少漲幅。' },
    ],
  },
]

export interface Period {
  id: string
  label: string
  start: string
  end: string
}

export const periods: Period[] = [
  { id: '2027-01-1', label: '1 月上旬', start: '2027-01-01', end: '2027-01-10' },
  { id: '2027-01-2', label: '1 月中旬', start: '2027-01-11', end: '2027-01-20' },
  { id: '2027-01-3', label: '1 月下旬', start: '2027-01-21', end: '2027-01-31' },
  { id: '2027-02-1', label: '2 月上旬', start: '2027-02-01', end: '2027-02-10' },
]

const DAY = 86_400_000
const local = (iso: string) => new Date(`${iso}T00:00:00`)

/** 還沒過完的交貨期 */
export const openPeriods = (now: Date) => periods.filter((p) => local(p.end).getTime() + DAY > now.getTime())

/** 從本週起的 4 週參考價；資料太舊時會不足 4 週或沒有 */
export const forecastWeeks = (pid: ProductId, now: Date) =>
  risk[pid].forecast.filter((w) => local(w.weekEnd).getTime() + DAY > now.getTime()).slice(0, 4)

/** 從今天到交貨期中間約幾週（1–12） */
export function weeksUntil(p: Period, now: Date) {
  const mid = (local(p.start).getTime() + local(p.end).getTime()) / 2
  return Math.min(12, Math.max(1, Math.round((mid - now.getTime()) / DAY / 7)))
}

export interface Quote {
  price: number
  cost: number
  other: number
  qty: number
}

export function evaluate(q: Quote, ratios: number[]) {
  const breakEven = q.price - q.other
  const low = q.cost * ratios[10]
  const high = q.cost * ratios[90]
  const profit = (cost: number) => (breakEven - cost) * q.qty
  const lossShare = ratios.filter((r) => q.cost * r > breakEven).length / ratios.length
  /** 每 10 次約幾次會賠；燈號和畫面文字用同一個數字 */
  const times = Math.round(lossShare * 10)
  const level: 'now' | 'high' | 'mid' | 'low' =
    q.cost > breakEven ? 'now' : times >= 4 ? 'high' : times >= 1 ? 'mid' : 'low'
  return { breakEven, low, high, now: profit(q.cost), worst: profit(high), best: profit(low), lossShare, times, level }
}

export interface Factor {
  title: string
  effect: 'up' | 'down' | 'unknown'
  fact: string
  note: string
  source: string
  image: string
}

const pct = (v: number) => (v > 0 ? `多 ${v}%` : v < 0 ? `少 ${-v}%` : '持平')
const lights: Record<string, string> = { green: '綠燈', yellow: '黃燈', red: '紅燈', purple: '紫燈' }

/** 風險因素：文字由固定規則從官方資料產生，不經 AI。 */
export function factorsFor(product: Product, period: Period, weeks: number): Factor[] {
  const r = risk[product.id]
  const out: Factor[] = []
  const s = r.seedlings.find((x) => x.start === period.start)

  const plenty = s?.light === 'red' || s?.light === 'purple'

  if (s) {
    out.push({
      title: '下個月的貨量',
      // 白花椰菜供苗與價格看不出關聯；燈號（偏多）與增減方向相反時也不標方向
      effect: product.id === 'CAULIFLOWER' || Math.abs(s.pct) < 5 || (s.pct < 0 && plenty) ? 'unknown' : s.pct < 0 ? 'up' : 'down',
      fact: `${period.label}採收的供苗比近三年平均${pct(s.pct)}（${lights[s.light] ?? s.light}${plenty ? '，總量仍偏多' : ''}）`,
      note: product.seedlingNote,
      source: '農糧署供苗預警',
      image: './assets/illust/reason-01-seedling.webp',
    })
  } else {
    out.push({
      title: '下個月的貨量',
      effect: 'unknown',
      fact: product.id === 'SCALLION' ? '青蔥沒有官方供苗資料' : `${period.label}採收的供苗，這份資料還沒有`,
      note: '不能當成貨量正常，只是還不知道',
      source: '農糧署供苗預警',
      image: './assets/illust/reason-01-seedling.webp',
    })
  }

  const up = Math.round((r.ratios[weeks][90] - 1) * 100)
  const down = Math.round((1 - r.ratios[weeks][10]) * 100)
  out.push({
    title: '價格本來就會跳',
    effect: 'unknown',
    fact: `過去隔 ${weeks} 週，十次有八次落在跌 ${down}% 到漲 ${up}% 之間`,
    note: `2024 年 1 月到 2026 年 11 月，共 ${r.samples[weeks]} 組週均價，不分季節`,
    source: '農業部行情，臺北一、二市場',
    image: './assets/illust/step-3-margin.webp',
  })

  if (period.id === '2027-02-1') {
    out.push({
      title: '碰到春節',
      effect: 'unknown',
      fact: '2027 年 2 月 6 日是春節，市場前後會休市',
      note: '2027 年的休市日還沒收進資料，請先跟市場確認',
      source: '國曆農曆對照',
      image: './assets/illust/step-1-calendar.webp',
    })
  }

  const rain = r.rain.november
  out.push({
    title: '產地天氣',
    effect: 'unknown',
    fact: `${r.rain.county}${r.rain.station}站 11 月雨量 ${rain['2026']} 毫米，去年同月 ${rain['2025']} 毫米`,
    note: '只有 11 月以前的觀測，不含之後的寒流或大雨',
    source: '中央氣象署 CODiS',
    image: './assets/illust/reason-02-station.webp',
  })
  return out
}

/** 每月報價日的行事曆提醒（.ics） */
export function reminderIcs(day: number, lead: number, hour: number, url: string, now: Date) {
  const p2 = (n: number) => String(n).padStart(2, '0')
  let first = new Date(now.getFullYear(), now.getMonth(), day, hour)
  // 提醒時間已過就從下個月開始
  if (first.getTime() - lead * DAY <= now.getTime()) first = new Date(now.getFullYear(), now.getMonth() + 1, day, hour)
  const d = `${first.getFullYear()}${p2(first.getMonth() + 1)}${p2(first.getDate())}`
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Agri-Wire//Quote//ZH',
    'BEGIN:VEVENT',
    `UID:agri-wire-quote-${day}-${lead}@agri-wire`,
    `DTSTAMP:${now.toISOString().replace(/[-:]|\.\d{3}/g, '')}`,
    `DTSTART:${d}T${p2(hour)}0000`,
    'DURATION:PT30M',
    'RRULE:FREQ=MONTHLY',
    'SUMMARY:報價日：先看會不會賠',
    `URL:${url}`,
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    'DESCRIPTION:報價前先檢查風險',
    `TRIGGER:-P${lead}D`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ].join('\r\n')
}
