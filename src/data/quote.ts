import type { Slug } from './api'
import type { Plain, Trend } from './outlook'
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
  /** API 和商品頁用的代號 */
  slug: Slug
  name: string
  image: string
  /** 欄位預填的範例，不是建議報價 */
  example: { price: string; cost: string; other: string; qty: string }
  /** 供苗與採收期價格的關聯強弱（2024-01 至 2026-11 等級相關） */
  seedlingNote: string
  /** 只有水果有：行情用的是國產還是進口。水果只比較冬天交貨的漲跌 */
  series?: string
  /** AI 判讀的燈號：up 紅燈、down 綠燈；證據互相矛盾時是 unknown。和 aiReading 一起重寫。 */
  signal: { trend: Trend; why: string }
  /** AI 判讀的撰寫日期 */
  readingDate: string
  /** AI 判讀：由 Claude 依 risk.json 等官方資料撰寫，未經人工審核。先用白話講結論，數字放 fact 佐證。資料更新時要重寫。 */
  aiReading: Plain[]
}

export const products: Product[] = [
  {
    id: 'CABBAGE',
    slug: 'cabbage',
    signal: { trend: 'down', why: '貨看起來夠，往年這時候也比較便宜。' },
    name: '高麗菜',
    image: './assets/illust/crop-cabbage.webp',
    example: { price: '30', cost: '22', other: '2', qty: '1000' },
    seedlingNote: '過去三年菜苗多時價格偏低，但關聯偏弱',
    readingDate: '2026-12-28',
    aiReading: [
      { label: '貨量', text: '1 月上半月，高麗菜的貨看起來夠。', fact: '1 月上、中旬要採收的菜苗，比近三年平均多 7% 和 3%。' },
      { label: '進價', text: '貨夠的時候，進價大漲的壓力比較小。', fact: '11 月底每公斤 22.2 元，四週前是 27.5 元。' },
      { label: '要小心', text: '2 月上旬貨可能變少，又碰到過年。越晚交貨，越要替漲價留空間。', fact: '2 月上旬採收的菜苗少 15%，過年是 2 月 6 日。' },
      { label: '不確定', text: '菜苗多不代表一定便宜，寒流或大雨都可能讓貨突然變少。', fact: '過去三年，菜苗多寡和價格的關聯偏弱。' },
    ],
  },
  {
    id: 'CHN_CABBAGE',
    slug: 'chinese_cabbage',
    signal: { trend: 'unknown', why: '貨可能變少會推高價格，但往年這時候會變便宜，兩邊方向相反。' },
    name: '大白菜',
    image: './assets/illust/crop-napa.webp',
    example: { price: '34', cost: '26', other: '2', qty: '1000' },
    seedlingNote: '過去三年菜苗多寡和到貨量較有關，和價格的關聯偏弱',
    readingDate: '2026-12-28',
    aiReading: [
      { label: '貨量', text: '到 1 月中旬為止，大白菜的貨可能比往年少。', fact: '12 月下旬到 1 月中旬採收的菜苗，少 17% 到 26%。' },
      { label: '進價', text: '貨少可能讓進價變貴，報價不要抓太緊。', fact: '11 月底每公斤 26.4 元，四週前是 22.7 元。' },
      { label: '要小心', text: '1 月下旬以後貨多貨少還不知道，越晚交貨越難抓。', fact: '這份資料還沒有 1 月下旬以後採收的菜苗數量。' },
      { label: '報價前', text: '先看一次最新的菜苗公告，再決定要不要報長一點的單。', fact: '官方公告通常晚 2 到 4 週。' },
    ],
  },
  {
    id: 'CAULIFLOWER',
    slug: 'cauliflower',
    signal: { trend: 'down', why: '往年這時候比較便宜。菜苗雖然少，過去卻看不出會讓價格變貴。' },
    name: '白花椰菜',
    image: './assets/illust/crop-cauliflower.webp',
    example: { price: '60', cost: '45', other: '3', qty: '500' },
    seedlingNote: '過去三年菜苗多寡和價格幾乎看不出關聯',
    readingDate: '2026-12-28',
    aiReading: [
      { label: '貨量', text: '1 月到 2 月上旬，花椰菜的貨看起來偏少。', fact: '這段期間採收的菜苗，比近三年平均少 25% 到 51%。' },
      { label: '進價', text: '貨少不一定會變貴，不要只看這一點就認定會漲。', fact: '過去三年，菜苗多寡和價格幾乎沒有關聯。' },
      { label: '要小心', text: '花椰菜的價格常常大起大落，報價要多留一點空間。', fact: '過去隔四週，十次有八次落在跌 44% 到漲 92% 之間。' },
    ],
  },
  {
    id: 'SCALLION',
    slug: 'scallion',
    signal: { trend: 'down', why: '最近價格往下，往年這時候也比較便宜，但青蔥隨時可能大漲。' },
    name: '青蔥',
    image: './assets/illust/crop-scallion.webp',
    example: { price: '85', cost: '65', other: '4', qty: '300' },
    seedlingNote: '',
    readingDate: '2026-12-28',
    aiReading: [
      { label: '貨量', text: '下個月青蔥貨多貨少，現在還看不出來。', fact: '官方沒有公布青蔥的菜苗資料。' },
      { label: '進價', text: '青蔥最近變便宜了，但不代表會一直便宜下去。', fact: '11 月底每公斤 64.5 元，四週前是 78.3 元。' },
      { label: '要小心', text: '青蔥常在幾週內大漲或大跌，這是最大的風險。', fact: '過去隔四週，十次有八次落在跌 35% 到漲 73% 之間。' },
      { label: '報價前', text: '要報一個月以上的固定價，先想好自己最多能承受漲多少。', fact: '照過去偏高的漲幅，64.5 元的蔥四週後約 112 元。' },
    ],
  },
  {
    id: 'ORANGE',
    slug: 'sweet_orange',
    signal: { trend: 'up', why: '往年過了 1 月會慢慢變貴。' },
    name: '國產柳橙',
    image: './assets/illust/crop-orange.webp',
    example: { price: '38', cost: '29', other: '3', qty: '500' },
    seedlingNote: '',
    series: '國產柳橙',
    readingDate: '2026-12-28',
    aiReading: [
      { label: '貨量', text: '國產柳橙目前看起來不缺貨。', fact: '11 月國產到貨 353 公噸，比去年同月多 21%。' },
      { label: '進價', text: '往年 2 月都比 1 月貴，越晚交貨越要替漲價留空間。', fact: '2024 到 2026 年，三年都是這樣。' },
      { label: '要小心', text: '有的年份漲得很多。', fact: '2025 年 1 月每公斤 36 元，2 月約 50 元，貴了近四成。' },
      { label: '不確定', text: '今年貨比較多，不一定會像往年漲那麼多。', fact: '可以比較的冬天只有三個。' },
    ],
  },
  {
    id: 'APPLE',
    slug: 'apple',
    signal: { trend: 'up', why: '最近進口比去年少，往年過年前也會變貴。' },
    name: '進口蘋果',
    image: './assets/illust/crop-apple.webp',
    example: { price: '100', cost: '79', other: '4', qty: '300' },
    seedlingNote: '',
    series: '進口蘋果',
    readingDate: '2026-12-28',
    aiReading: [
      { label: '貨量', text: '最近進口的蘋果比去年少。', fact: '11 月進口 13,024 公噸，比去年同月少 22%，六成來自美國。' },
      { label: '進價', text: '往年 1 月的蘋果會變貴。', fact: '前兩年 1 月的均價，都比前一個月高約兩成。' },
      { label: '要小心', text: '1 月下旬交貨正好在過年前，要替漲價留空間。', fact: '2027 年過年是 2 月 6 日。' },
      { label: '不確定', text: '過完年價格可能掉下來，年前和年後交貨差別很大。', fact: '2025 年過年後，2 月的均價明顯回落。' },
    ],
  },
  {
    id: 'CHERRY',
    slug: 'cherry',
    signal: { trend: 'unknown', why: '往年冬天跌價的次數比較多，但價格推估微幅往上，兩邊方向相反。' },
    name: '進口櫻桃',
    image: './assets/illust/crop-cherry.webp',
    example: { price: '380', cost: '280', other: '10', qty: '100' },
    seedlingNote: '',
    series: '進口櫻桃',
    readingDate: '2026-12-28',
    aiReading: [
      { label: '貨量', text: '最近進口的櫻桃比去年少，不過往年 1 月才是進貨最多的時候。', fact: '11 月進口 315 公噸，比去年同月少 25%，全部來自智利。' },
      { label: '進價', text: '往年冬天，櫻桃跌價的次數比漲價多。', fact: '11 月底每公斤 279.4 元，四週前是 597.7 元。' },
      { label: '要小心', text: '櫻桃的價格很難抓，長一點的單不要只報一個價。', fact: '拿過去的資料測試，推估平均差三到四成。' },
      { label: '報價前', text: '先問進口商哪天到貨、什麼等級和大小，這些都會影響價格。' },
    ],
  },
]

export const signalOf = (slug: Slug) => products.find((p) => p.slug === slug)!.signal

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
  effect: Trend
  /** 白話結論；fact 是佐證的數字 */
  plain: string
  fact: string
  note: string
  source: string
  image: string
}

const pct = (v: number) => (v > 0 ? `多 ${v}%` : v < 0 ? `少 ${-v}%` : '持平')
const versus = (v: number, than: string) => (Math.abs(v) < 5 ? `和${than}差不多` : `比${than}${v > 0 ? '多' : '少'}`)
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
      plain: `最近${kind === 'import' ? '進口' : '到貨'}的量${versus(change, '去年')}。`,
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
      plain: s.pct < 0 && plenty ? '這段時間的菜苗比往年少一點，但總量還是偏多。' : `這段時間的貨可能${versus(s.pct, '往年')}。`,
      fact: `${period.label}採收的菜苗比近三年平均${pct(s.pct)}（${lights[s.light] ?? s.light}${plenty ? '，總量仍偏多' : ''}）`,
      note: product.seedlingNote,
      source: '農糧署供苗預警',
      image: './assets/illust/reason-01-seedling.webp',
    })
  } else {
    out.push({
      title: '下個月的貨量',
      effect: 'unknown',
      plain: '這段時間貨多貨少，現在還看不出來。',
      fact: product.id === 'SCALLION' ? '青蔥沒有官方菜苗資料' : `${period.label}採收的菜苗，這份資料還沒有`,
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
    plain: up >= 30 || down >= 30 ? '隔幾週價格就可能差很多，報價要留空間。' : '隔幾週價格會變動，但通常不會差太多。',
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
      plain: '過年前後市場會休市，進貨的日子要先排好。',
      fact: '2027 年 2 月 6 日是春節',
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
    plain: `產地 11 月的雨${versus(((rain['2026'] - rain['2025']) / rain['2025']) * 100, '去年')}。`,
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
