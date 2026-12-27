import { useSyncExternalStore } from 'react'

export const SUPABASE = 'https://bganqyvvmbccayqrviur.supabase.co'
// 可公開的金鑰，只用來登入；權限由後端決定
const PUBLISHABLE_KEY = 'sb_publishable_oJIc59eZuumsWycsgDGCfA_ITtENi2X'
const STORE = 'agri-wire-session'

export interface Session {
  email: string
  access: string
  refresh: string
  /** 毫秒 */
  expires: number
}

const load = (): Session | null => {
  try {
    return JSON.parse(localStorage.getItem(STORE) ?? 'null')
  } catch {
    return null
  }
}
let current = load()
const listeners = new Set<() => void>()

function save(next: Session | null) {
  current = next
  if (next) localStorage.setItem(STORE, JSON.stringify(next))
  else localStorage.removeItem(STORE)
  listeners.forEach((l) => l())
}
// 在另一個分頁登入或登出時，這一頁跟著變
addEventListener('storage', (e) => {
  if (e.key === STORE || e.key === null) {
    current = load()
    listeners.forEach((l) => l())
  }
})

export const useSession = () => useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l) }, () => current)

const auth = (path: string, init: RequestInit) =>
  fetch(`${SUPABASE}/auth/v1/${path}`, { method: 'POST', ...init, headers: { apikey: PUBLISHABLE_KEY, 'Content-Type': 'application/json', ...init.headers } })

const toSession = (r: { access_token: string; refresh_token: string; expires_in: number; user: { email: string } }): Session =>
  ({ email: r.user.email, access: r.access_token, refresh: r.refresh_token, expires: Date.now() + r.expires_in * 1000 })

/** 成功回傳空字串，失敗回傳給使用者看的原因 */
export async function signIn(email: string, password: string): Promise<string> {
  try {
    const response = await auth('token?grant_type=password', { body: JSON.stringify({ email, password }) })
    if (response.status === 400) return '電子郵件或密碼不對。'
    if (response.status === 429) return '試太多次了，請過幾分鐘再試。'
    if (!response.ok) throw new Error(`auth ${response.status}`)
    save(toSession(await response.json()))
    return ''
  } catch (error) {
    console.error(error)
    return '沒有連上，請檢查網路後再試一次。'
  }
}

export function signOut() {
  const token = current?.access
  save(null)
  // 後端沒連上也算登出，這台裝置已經沒有登入資料
  if (token) auth('logout?scope=local', { headers: { Authorization: `Bearer ${token}` } }).catch(console.error)
}

let refreshing: Promise<string | null> | null = null

/** 目前可用的登入憑證；快過期就先換新。沒登入或換不到是 null。 */
export function accessToken(): Promise<string | null> {
  const session = current
  if (!session) return Promise.resolve(null)
  if (session.expires - Date.now() > 60_000) return Promise.resolve(session.access)
  refreshing ??= (async () => {
    const response = await auth('token?grant_type=refresh_token', { body: JSON.stringify({ refresh_token: session.refresh }) })
    if (response.ok) {
      save(toSession(await response.json()))
      return current!.access
    }
    // 5xx 是後端暫時有問題，不要把人登出
    if (response.status >= 500 || response.status === 429) throw new Error(`auth ${response.status}`)
    save(null)
    return null
  })().finally(() => { refreshing = null })
  return refreshing
}
