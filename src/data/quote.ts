import raw from './risk.json'

export type ProductId = 'CABBAGE' | 'CHN_CABBAGE' | 'CAULIFLOWER' | 'SCALLION' | 'ORANGE' | 'APPLE' | 'CHERRY'

export interface Seedling {
  start: string
  end: string
  count: number
  avg3yr: number
  pct: number
  light: string
}

/** 水果最近一個月的量：柳橙是市場到貨，蘋果和櫻桃是全國進口 */
interface Supply {
  kind: 'arrival' | 'import'
  month: string
  tons: number
  lastYear: number
  topCountry?: string
  topShare?: number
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
  /** 最近 52 週的實際週均價：[週日日期, 元/公斤]；沒有交易的週是 null */
  history: [string, number | null][]
  lastPrice: number
  prev4Price: number
  ratios: Record<string, number[]>
  samples: Record<string, number>
  seedlings: Seedling[]
  /** 進口水果沒有對應的產地測站 */
  rain: { station: string; county: string; november: Record<string, number> } | null
  supply?: Supply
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
  /** 只有水果有：行情用的是國產還是進口。水果只比較冬天交貨的漲跌 */
  series?: string
  /** AI 判讀的撰寫日期 */
  readingDate: string
  /** AI 判讀：由 Claude 依 risk.json 等官方資料撰寫，未經人工審核。資料更新時要重寫。 */
  aiReading: { label: string; text: string }[]
}

export const products: Product[] = [
  {
    id: 'CABBAGE',
    name: '高麗菜',
    image: './assets/illust/crop-cabbage.webp',
    example: { price: '30', cost: '22', other: '2', qty: '1000' },
    seedlingNote: '過去三年苗多時價格偏低，但關聯偏弱',
    readingDate: '2026-12-26',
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
    readingDate: '2026-12-26',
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
    readingDate: '2026-12-26',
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
    readingDate: '2026-12-26',
    aiReading: [
      { label: '貨量', text: '青蔥沒有官方供苗資料，無法提前判斷下個月的貨量。' },
      { label: '進價', text: '11 月底的均價比四週前低。' },
      { label: '要小心', text: '過去價格常在幾週內大幅變動，主要風險是波動本身。' },
      { label: '報價前', text: '報長天期的固定價，先確認自己能承受多少漲幅。' },
    ],
  },
  {
    id: 'ORANGE',
    name: '國產柳橙',
    image: './assets/illust/crop-orange.webp',
    example: { price: '38', cost: '29', other: '3', qty: '500' },
    seedlingNote: '',
    series: '國產柳橙',
    readingDate: '2026-12-28',
    aiReading: [
      { label: '貨量', text: '11 月國產到貨 353 公噸，比去年同月多 21%，目前看起來不缺。' },
      { label: '進價', text: '2024 到 2026 年，2 月的均價都比 1 月高，越晚交貨越要留漲價空間。' },
      { label: '要小心', text: '2025 年 2 月均價約 50 元，比 1 月的 36 元高出近四成。' },
      { label: '不確定', text: '只有三個冬天的資料，今年到貨較多，漲幅可能和往年不同。' },
    ],
  },
  {
    id: 'APPLE',
    name: '進口蘋果',
    image: './assets/illust/crop-apple.webp',
    example: { price: '100', cost: '79', other: '4', qty: '300' },
    seedlingNote: '',
    series: '進口蘋果',
    readingDate: '2026-12-28',
    aiReading: [
      { label: '貨量', text: '11 月進口 13,024 公噸，比去年同月少 22%，主要來自美國。' },
      { label: '進價', text: '前兩年 1 月均價都比前一個月高，約漲兩成。' },
      { label: '要小心', text: '2027 年 2 月 6 日過年，1 月下旬交貨正好在年前。' },
      { label: '不確定', text: '2025 年過年後的 2 月均價明顯回落，交貨在年前或年後差別很大。' },
    ],
  },
  {
    id: 'CHERRY',
    name: '進口櫻桃',
    image: './assets/illust/crop-cherry.webp',
    example: { price: '380', cost: '280', other: '10', qty: '100' },
    seedlingNote: '',
    series: '進口櫻桃',
    readingDate: '2026-12-28',
    aiReading: [
      { label: '貨量', text: '11 月進口 315 公噸，比去年同月少 25%，全部來自智利。往年 1 月進口量最大。' },
      { label: '進價', text: '過去冬天交貨時，價格下跌的次數比上漲多。' },
      { label: '要小心', text: '價格預測的誤差約三到四成，不要用單一價格報長天期的單。' },
      { label: '報價前', text: '先跟進口商確認到貨日期、等級和規格，這些都會影響價格。' },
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
export const upcoming = (weeks: ForecastWeek[], now: Date) =>
  weeks.filter((w) => local(w.weekEnd).getTime() + DAY > now.getTime()).slice(0, 4)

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

  if (r.supply) {
    const { kind, month, tons, lastYear, topCountry, topShare } = r.supply
    const change = Math.round((tons / lastYear - 1) * 100)
    out.push({
      title: kind === 'import' ? '進口量' : '市場到貨量',
      effect: 'unknown',
      fact: `${+month.slice(5)} 月${kind === 'import' ? '進口' : '國產到貨'} ${tons.toLocaleString('zh-TW')} 公噸，比去年同月${pct(change)}`,
      note: `${topCountry ? `${topShare === 100 ? '全部' : `${topShare}%`}來自${topCountry}。` : ''}沒有檢驗過量和價格的關聯，不標漲跌方向`,
      source: kind === 'import' ? '財政部關務署進口統計' : '農業部行情，臺北一、二市場',
      image: kind === 'import' ? './assets/illust/reason-04-ship.webp' : product.image,
    })
  } else if (s) {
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
    note: product.series
      ? `${product.series}，只看 2024 年以來 12 月到 2 月交貨的情況，共 ${r.samples[weeks]} 組週均價，樣本少`
      : `2024 年 1 月到 2026 年 11 月，共 ${r.samples[weeks]} 組週均價，不分季節`,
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

  if (!r.rain) return out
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
