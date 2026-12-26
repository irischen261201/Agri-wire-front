import { buildNotices, taipeiToday, type Notice, type ReminderSetting } from '../../supabase/functions/push/notices'

export const QUOTE_STORE = 'agri-wire-quote'
const REMINDER_STORE = 'agri-wire-reminder'
const READ_STORE = 'agri-wire-read'
const CHANGED = 'agri-wire-changed'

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

const all = (now: Date) =>
  buildNotices(getReminder(), Object.keys(read<Record<string, unknown>>(QUOTE_STORE, {})), taipeiToday(now))

/** 還沒讀、也還沒過期的消息；空陣列就代表小圖示要隱藏。 */
export function currentNotices(now: Date): Notice[] {
  const done = read<string[]>(READ_STORE, [])
  return all(now).filter((n) => !done.includes(n.id))
}

/** 已經顯示在畫面上或讀過的消息，後端不用再推播 */
export const seenIds = (now: Date) => all(now).map((n) => n.id)
