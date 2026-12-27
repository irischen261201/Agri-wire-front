import { useCallback, useEffect, useState, type FormEvent } from 'react'
import AppHeader from '../components/AppHeader'
import { PUSH_API } from '../data/push'

const AUTH_API = 'https://bganqyvvmbccayqrviur.supabase.co/auth/v1/token?grant_type=password'
// 可公開的金鑰，只用來登入；權限由後端的管理者名單決定
const PUBLISHABLE_KEY = 'sb_publishable_oJIc59eZuumsWycsgDGCfA_ITtENi2X'
const TOKEN_STORE = 'agri-wire-admin'

interface Item {
  id: string
  title: string
  body: string
  approved: boolean | null
  decidedAt: string | null
}

const errors: Record<number, string> = {
  401: '登入已過期，請重新登入。',
  403: '這個帳號還不是管理者。',
}

/** 推播核准：風險消息要先在這裡核准，使用者才會收到。 */
export default function AdminPage() {
  // 關掉分頁就登出
  const [token, setToken] = useState(() => sessionStorage.getItem(TOKEN_STORE) ?? '')
  const [items, setItems] = useState<Item[] | null>(null)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  const signOut = (reason = '') => {
    sessionStorage.removeItem(TOKEN_STORE)
    setToken('')
    setItems(null)
    setMessage(reason)
  }

  const call = useCallback(async (body?: { id: string; approved: boolean }) => {
    setBusy(true)
    setMessage('')
    try {
      const response = await fetch(`${PUSH_API}/admin`, {
        method: body ? 'POST' : 'GET',
        headers: { Authorization: `Bearer ${token}`, ...(body && { 'Content-Type': 'application/json' }) },
        body: body && JSON.stringify(body),
      })
      if (errors[response.status]) return signOut(errors[response.status])
      if (!response.ok) throw new Error(`admin ${response.status}`)
      setItems((await response.json()).notices)
    } catch (error) {
      console.error(error)
      setMessage('沒有連上，請檢查網路後再試一次。')
    } finally {
      setBusy(false)
    }
  }, [token])

  useEffect(() => {
    if (token) void call()
  }, [token, call])

  const signIn = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    setBusy(true)
    setMessage('')
    try {
      const response = await fetch(AUTH_API, {
        method: 'POST',
        headers: { apikey: PUBLISHABLE_KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: form.get('email'), password: form.get('password') }),
      })
      if (response.status === 400) setMessage('電子郵件或密碼不對。')
      else if (!response.ok) throw new Error(`auth ${response.status}`)
      else {
        const { access_token } = await response.json()
        sessionStorage.setItem(TOKEN_STORE, access_token)
        setToken(access_token)
      }
    } catch (error) {
      console.error(error)
      setMessage('沒有連上，請檢查網路後再試一次。')
    }
    setBusy(false)
  }

  const input = 'w-full rounded-xl border-2 border-ink/20 bg-white px-3 py-2.5 text-[16px] outline-none focus:border-forest'
  const button = 'rounded-full border-2 border-forest px-5 py-2.5 text-[16px] font-bold disabled:opacity-40'

  return (
    <div className="min-h-screen">
      <AppHeader page="quotation" />
      <main className="mx-auto max-w-[640px] px-4 pt-6 pb-16">
        <h1 className="font-serif text-[28px] leading-tight font-bold">推播核准</h1>
        <p className="mt-1 text-[14px] text-ink-soft">由官方資料產生的風險消息，核准後使用者才會收到。使用者自己設定的報價日提醒不用核准。</p>
        <p role="status" className="mt-3 min-h-6 text-[15px] font-medium text-[#a5452f]">{message}</p>

        {!token ? (
          <form onSubmit={(e) => void signIn(e)} className="mt-2 flex flex-col gap-3">
            <label className="flex flex-col gap-1 text-[14px] font-medium">電子郵件<input name="email" type="email" required autoComplete="username" className={input} /></label>
            <label className="flex flex-col gap-1 text-[14px] font-medium">密碼<input name="password" type="password" required autoComplete="current-password" className={input} /></label>
            <button type="submit" disabled={busy} className={`${button} self-start bg-forest text-white`}>管理者登入</button>
          </form>
        ) : (
          <>
            {items && !items.length && <p className="text-[16px]">目前沒有需要核准的消息。</p>}
            <ul className="flex flex-col gap-4">
              {items?.map((n) => (
                <li key={n.id} className="rounded-2xl border border-ink/10 bg-white p-5">
                  <p className="text-[13px] font-bold text-ink-soft">
                    {n.approved === null ? '待核准' : `${n.approved ? '已核准' : '已停發'}，${new Date(n.decidedAt!).toLocaleString('zh-TW', { timeZone: 'Asia/Taipei', dateStyle: 'medium', timeStyle: 'short' })}`}
                  </p>
                  <h2 className="mt-1 text-[18px] font-bold">{n.title}</h2>
                  <p className="mt-1 text-[15px] leading-relaxed">{n.body}</p>
                  <p className="mt-1 text-[13px] text-ink-soft">來源：農糧署供苗預警</p>
                  <div className="mt-3 flex gap-3">
                    {n.approved !== true && <button type="button" disabled={busy} onClick={() => void call({ id: n.id, approved: true })} className={`${button} bg-forest text-white`}>核准發送</button>}
                    {n.approved !== false && <button type="button" disabled={busy} onClick={() => void call({ id: n.id, approved: false })} className={`${button} bg-white text-forest`}>{n.approved ? '停止發送' : '不發送'}</button>}
                  </div>
                </li>
              ))}
            </ul>
            <button type="button" onClick={() => signOut()} className="mt-6 py-2 text-[14px] text-forest underline">登出</button>
          </>
        )}
      </main>
    </div>
  )
}
