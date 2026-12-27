import { Capacitor } from '@capacitor/core'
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
  fail('')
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

/** 後台開啟 Google 登入後才是 true */
export async function googleEnabled(): Promise<boolean> {
  try {
    const response = await auth('settings', { method: 'GET' })
    return response.ok && (await response.json()).external?.google === true
  } catch {
    return false
  }
}

// Google 登入走 PKCE：驗證碼只留在這台裝置，回來的 code 被別人拿走也不能用
const PENDING = 'agri-wire-google'
const base64url = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '')

/** 離開這一頁去 Google；App 會改用手機的瀏覽器，登入後用 agriwire://login 回來 */
export async function signInWithGoogle() {
  fail('')
  const verifier = base64url(crypto.getRandomValues(new Uint8Array(32)))
  const challenge = base64url(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))))
  localStorage.setItem(PENDING, JSON.stringify({ verifier, hash: location.hash }))
  const query = new URLSearchParams({
    provider: 'google',
    redirect_to: Capacitor.isNativePlatform() ? 'agriwire://login' : new URL('.', location.href).href,
    code_challenge: challenge,
    code_challenge_method: 's256',
  })
  location.href = `${SUPABASE}/auth/v1/authorize?${query}`
}

let failure = ''
function fail(text: string) {
  failure = text
  listeners.forEach((l) => l())
}
/** 從 Google 回來卻沒登入成功的原因 */
export const useGoogleError = () => useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l) }, () => failure)

/** 處理從 Google 回來的網址。不是登入回來的網址就回傳 null，其他回傳要打開的頁面。 */
export async function finishGoogle(url: string): Promise<string | null> {
  const query = new URL(url).searchParams
  const code = query.get('code')
  if (!code && !query.has('error')) return null
  let pending: { verifier: string; hash: string } | null = null
  try {
    pending = JSON.parse(localStorage.getItem(PENDING) ?? 'null')
  } catch { /* 內容壞掉就當成沒有 */ }
  // 不是從這台裝置按下登入的，或已經用過
  if (!pending) return null
  localStorage.removeItem(PENDING)
  const back = !pending.hash || pending.hash === '#login' ? '#dashboard' : pending.hash
  if (!code) {
    fail(query.get('error') === 'access_denied' && !/signup/i.test(query.get('error_description') ?? '') ? '你取消了 Google 登入。' : 'Google 登入沒有成功，請再試一次。')
    return back
  }
  try {
    const response = await auth('token?grant_type=pkce', { body: JSON.stringify({ auth_code: code, code_verifier: pending.verifier }) })
    if (!response.ok) throw new Error(`auth ${response.status}`)
    save(toSession(await response.json()))
  } catch (error) {
    console.error(error)
    fail('Google 登入沒有成功，請再試一次。')
  }
  return back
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
