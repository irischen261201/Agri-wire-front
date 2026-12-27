// 手機 App 用：事先算好未來一年的通知和小工具內容，手機沒有網路也能照時間出現。
import { buildNotices, nextQuoteDay, taipeiToday, type Notice, type ReminderSetting } from '../../supabase/functions/push/notices.ts'

const DAYS = 365
// iPhone 最多保留 64 則排程
const MAX_PLANNED = 50

const addDays = (iso: string, n: number) => new Date(Date.parse(iso) + n * 86_400_000).toISOString().slice(0, 10)

export interface Planned extends Notice {
  at: number
}

/** done 是讀過或已經通知過的消息，同一則只排一次 */
export function planNotifications(reminder: ReminderSetting | null, products: string[], approved: string[], done: string[], now: Date): Planned[] {
  if (!reminder) return []
  const today = taipeiToday(now)
  const seen = new Set(done)
  const out: Planned[] = []
  for (let i = 0; i <= DAYS && out.length < MAX_PLANNED; i++) {
    const date = addDays(today, i)
    const at = Date.parse(`${date}T${String(reminder.hour).padStart(2, '0')}:00:00+08:00`)
    if (at <= now.getTime()) continue
    for (const notice of buildNotices(reminder, products, approved, date)) {
      if (seen.has(notice.id)) continue
      seen.add(notice.id)
      out.push({ ...notice, at })
    }
  }
  return out
}

export interface WidgetState {
  /** 從這天（臺北日期）起顯示，直到下一筆 */
  from: string
  title: string
  body: string
  count: number
}

export function widgetTimeline(reminder: ReminderSetting | null, products: string[], approved: string[], read: string[], now: Date): WidgetState[] {
  const today = taipeiToday(now)
  const out: WidgetState[] = []
  for (let i = 0; i <= DAYS; i++) {
    const from = addDays(today, i)
    const notices = buildNotices(reminder, products, approved, from).filter((n) => !read.includes(n.id))
    let state = { title: '目前沒有新消息', body: '設定報價日，時間到會提醒你', count: 0 }
    if (notices.length) state = { title: notices[0].title, body: notices[0].body, count: notices.length }
    else if (reminder) {
      const [, month, day] = nextQuoteDay(reminder.day, from).split('-').map(Number)
      state.body = `下次報價日 ${month} 月 ${day} 日`
    }
    const last = out[out.length - 1]
    if (!last || last.title !== state.title || last.body !== state.body || last.count !== state.count) out.push({ from, ...state })
  }
  return out
}
