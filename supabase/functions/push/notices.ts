// 消息規則：網頁的小圖示和每天的推播共用，兩邊看到的消息才會一致。
import seedlings from './seedlings.json' with { type: 'json' }

export interface ReminderSetting {
  day: number
  lead: number
  /** 每天幾點推播（臺北時間 0–23） */
  hour: number
}

export const DEFAULT_HOUR = 8

export interface Notice {
  id: string
  title: string
  body: string
}

// 白花椰菜的供苗與價格看不出關聯，不發消息
const NAMES: Record<string, string> = { CABBAGE: '高麗菜', CHN_CABBAGE: '大白菜', SCALLION: '青蔥' }
const DAY = 86_400_000

const label = (iso: string) => {
  const day = +iso.slice(8)
  return `${+iso.slice(5, 7)} 月${day < 11 ? '上' : day < 21 ? '中' : '下'}旬`
}

/** 今天或之後最近的報價日 */
export function nextQuoteDay(day: number, today: string) {
  const [year, month] = today.split('-').map(Number)
  let quoteDay = Date.UTC(year, month - 1, day)
  if (quoteDay < Date.parse(today)) quoteDay = Date.UTC(year, month, day)
  return new Date(quoteDay).toISOString().slice(0, 10)
}

/** 由官方資料產生的風險消息，管理者核准後才能給使用者看 */
export function riskNotices(products: string[], today: string): Notice[] {
  const out: Notice[] = []
  const items: Record<string, { start: string; pct: number }[]> = seedlings.products
  for (const [id, name] of Object.entries(NAMES)) {
    if (!products.includes(id)) continue
    const short = (items[id] ?? []).filter((s) => s.start > today && s.pct <= -15)
    if (short.length) {
      out.push({
        id: `seed-${id}-${seedlings.dataEnd}`,
        title: `${name}供苗偏少`,
        body: `和近三年平均比，${short.map((s) => `${label(s.start)}少 ${-s.pct}%`).join('、')}，進價可能上漲。`,
      })
    }
  }
  return out
}

/** 使用者自己設的報價日提醒不用核准。approved 是核准過的消息編號；today 是臺北日期 YYYY-MM-DD */
export function buildNotices(reminder: Pick<ReminderSetting, 'day' | 'lead'> | null, products: string[], approved: string[], today: string): Notice[] {
  const out: Notice[] = []
  if (reminder) {
    const quoteDay = nextQuoteDay(reminder.day, today)
    const left = Math.round((Date.parse(quoteDay) - Date.parse(today)) / DAY)
    if (left <= reminder.lead) {
      out.push({
        id: `quote-${quoteDay}`,
        title: left === 0 ? '今天是你的報價日' : `再 ${left} 天就要報價`,
        body: '報價前，先看會不會賠。',
      })
    }
  }
  return [...out, ...riskNotices(products, today).filter((n) => approved.includes(n.id))]
}

export const taipeiHour = (now: Date) => (now.getUTCHours() + 8) % 24
export const taipeiToday = (now: Date) => new Date(now.getTime() + 8 * 3_600_000).toISOString().slice(0, 10)
