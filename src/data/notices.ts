import { buildNotices, DEFAULT_HOUR, taipeiToday, type Notice, type ReminderSetting } from '../../supabase/functions/push/notices'

export const QUOTE_STORE = 'agri-wire-quote'
const REMINDER_STORE = 'agri-wire-reminder'
const READ_STORE = 'agri-wire-read'
const APPROVED_STORE = 'agri-wire-approved'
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

export function getReminder(): ReminderSetting | null {
  const saved = read<ReminderSetting | null>(REMINDER_STORE, null)
  // 先前存的設定沒有鐘點
  return saved && { ...saved, hour: saved.hour ?? DEFAULT_HOUR }
}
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

/** 管理者核准過、可以給使用者看的風險消息；沒連過網路時是空的 */
export const approvedIds = () => read<string[]>(APPROVED_STORE, [])
export function saveApproved(ids: string[]) {
  if (JSON.stringify(ids) !== JSON.stringify(approvedIds())) write(APPROVED_STORE, ids)
}

const all = (now: Date) =>
  buildNotices(getReminder(), usedProducts(), approvedIds(), taipeiToday(now))

/** 還沒讀、也還沒過期的消息；空陣列就代表小圖示要隱藏。 */
export function currentNotices(now: Date): Notice[] {
  const done = read<string[]>(READ_STORE, [])
  return all(now).filter((n) => !done.includes(n.id))
}

export const usedProducts = () => Object.keys(read<Record<string, unknown>>(QUOTE_STORE, {}))
export const allReadIds = () => read<string[]>(READ_STORE, [])

/** 按過「知道了」的消息，後端不用再推播 */
export function readIds(now: Date) {
  const done = read<string[]>(READ_STORE, [])
  return all(now).map((n) => n.id).filter((id) => done.includes(id))
}
