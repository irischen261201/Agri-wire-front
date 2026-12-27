import { useCallback, useEffect, useState } from 'react'
import { accessToken, signOut, SUPABASE } from './session'

const API = `${SUPABASE}/functions/v1/api/v1`

export class ApiError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

export interface Reply<T> {
  data: T
  meta: { sources?: string[]; data_mode?: string; data_end?: string; note?: string | null }
}

/** 官方資料不用登入；auth 是要帶登入憑證的路徑 */
export async function api<T>(path: string, { method = 'GET', body, auth = false, base = API }: { method?: string; body?: unknown; auth?: boolean; base?: string } = {}): Promise<Reply<T>> {
  const headers: Record<string, string> = {}
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  let response: Response
  try {
    if (auth) {
      const token = await accessToken()
      if (!token) throw new ApiError(401, '登入已過期，請重新登入。')
      headers.Authorization = `Bearer ${token}`
    }
    response = await fetch(base + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) })
  } catch (error) {
    if (error instanceof ApiError) throw error
    console.error(error)
    throw new ApiError(0, '沒有連上，請檢查網路後再試一次。')
  }
  if (response.ok) return response.json()
  if (response.status === 401) signOut()
  const reason = await response.json().then((r) => r.error, () => null)
  throw new ApiError(response.status, response.status === 401 ? '登入已過期，請重新登入。' : typeof reason === 'string' ? reason : '暫時讀不到資料，請稍後再試。')
}

/** 讀取一個路徑；path 是 null 時不讀 */
export function useApi<T>(path: string | null, auth = false) {
  const [state, setState] = useState<{ path: string | null; reply: Reply<T> | null; error: ApiError | null }>({ path: null, reply: null, error: null })
  const [round, setRound] = useState(0)
  useEffect(() => {
    if (path === null) return
    let live = true
    api<T>(path, { auth }).then(
      (reply) => live && setState({ path, reply, error: null }),
      (error) => live && setState({ path, reply: null, error }),
    )
    return () => { live = false }
  }, [path, auth, round])
  const fresh = state.path === path
  return { reply: fresh ? state.reply : null, error: fresh ? state.error : null, reload: useCallback(() => setRound((n) => n + 1), []) }
}

export const modeText: Record<string, string> = {
  verified_live: '官方 API 抓取',
  manual_verified: '人工下載匯入',
  historical_replay: '歷史重演',
}

export type Slug = 'cabbage' | 'chinese_cabbage' | 'cauliflower' | 'scallion' | 'sweet_orange' | 'apple' | 'cherry'
export const slugs: Record<Slug, { name: string; image: string }> = {
  cabbage: { name: '高麗菜', image: './assets/illust/crop-cabbage.webp' },
  chinese_cabbage: { name: '大白菜', image: './assets/illust/crop-napa.webp' },
  cauliflower: { name: '花椰菜', image: './assets/illust/crop-cauliflower.webp' },
  scallion: { name: '青蔥', image: './assets/illust/crop-scallion.webp' },
  sweet_orange: { name: '柳橙', image: './assets/illust/crop-orange.webp' },
  apple: { name: '蘋果', image: './assets/illust/crop-apple.webp' },
  cherry: { name: '櫻桃', image: './assets/illust/crop-cherry.webp' },
}
export const slugList = Object.keys(slugs) as Slug[]

export interface ProductSummary {
  slug: Slug
  name: string
  series: 'domestic' | 'import'
  last_week: string
  price: number
  price_4w_ago: number | null
  change_pct: number | null
  recent: (number | null)[]
}
export interface FeedCard {
  id: string
  category: string
  title: string
  body: string
  product: Slug | null
  source: string
  data_mode: string
  observed: string
}
export interface WeekPrice { weekEnd: string; price: number | null }

export const slash = (iso: string) => iso.replaceAll('-', '/')
export const int = (n: number) => Math.round(n).toLocaleString('zh-TW')
