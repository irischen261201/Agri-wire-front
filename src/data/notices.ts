import { dataEnd, openPeriods, products, risk, type ProductId } from './quote'

export const QUOTE_STORE = 'agri-wire-quote'
const REMINDER_STORE = 'agri-wire-reminder'
const READ_STORE = 'agri-wire-read'
const CHANGED = 'agri-wire-changed'

export interface ReminderSetting {
  day: number
  lead: number
}

export interface Notice {
  id: string
  title: string
  body: string
}

// 瀏覽器不讓存資料時，先記在記憶體，關掉頁面就消失
const memory = new Map<string, string>()

export function read<T>(key: string, fallback: T): T {
  try {
    return (JSON.parse(memory.get(key) ?? localStorage.getItem(key) ?? 'null') as T | null) ?? fallback
  } catch {
    return fallback
  }
}

export function write(key: string, value: unknown) {
  const text = JSON.stringify(value)
  try {
    localStorage.setItem(key, text)
  } catch {
    memory.set(key, text)
  }
  dispatchEvent(new Event(CHANGED))
}

export const getReminder = () => read<ReminderSetting | null>(REMINDER_STORE, null)
export const saveReminder = (s: ReminderSetting | null) => write(REMINDER_STORE, s)
export const markRead = (id: string) => write(READ_STORE, [...new Set([...read<string[]>(READ_STORE, []), id])])

export function onNoticesChange(run: () => void) {
  const timer = setInterval(run, 60_000)
  const events = [CHANGED, 'storage', 'focus']
  events.forEach((e) => addEventListener(e, run))
  return () => {
    clearInterval(timer)
    events.forEach((e) => removeEventListener(e, run))
  }
}

/** 還沒讀、也還沒過期的消息；空陣列就代表小圖示要隱藏。 */
export function currentNotices(now: Date): Notice[] {
  const out: Notice[] = []
  const reminder = getReminder()
  if (reminder) {
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    let quoteDay = new Date(now.getFullYear(), now.getMonth(), reminder.day)
    if (quoteDay < today) quoteDay = new Date(now.getFullYear(), now.getMonth() + 1, reminder.day)
    const left = Math.round((quoteDay.getTime() - today.getTime()) / 86_400_000)
    if (left <= reminder.lead) {
      out.push({
        id: `quote-${quoteDay.getFullYear()}-${quoteDay.getMonth() + 1}-${reminder.day}`,
        title: left === 0 ? '今天是你的報價日' : `再 ${left} 天就要報價`,
        body: '報價前，先看會不會賠。',
      })
    }
  }

  // 只提醒業者試算過的商品；白花椰菜的供苗與價格看不出關聯，不發消息
  const used = Object.keys(read<Partial<Record<ProductId, unknown>>>(QUOTE_STORE, {}))
  const periods = openPeriods(now)
  for (const p of products) {
    if (!used.includes(p.id) || p.id === 'CAULIFLOWER') continue
    const short = periods.flatMap((period) => {
      const s = risk[p.id].seedlings.find((x) => x.start === period.start)
      return s && s.pct <= -15 ? [`${period.label}少 ${-s.pct}%`] : []
    })
    if (short.length) {
      out.push({ id: `seed-${p.id}-${dataEnd}`, title: `${p.name}供苗偏少`, body: `和近三年平均比，${short.join('、')}，進價可能上漲。` })
    }
  }

  const done = read<string[]>(READ_STORE, [])
  return out.filter((n) => !done.includes(n.id))
}
