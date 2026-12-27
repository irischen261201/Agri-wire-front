import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { modeText, slash, type ApiError, type Reply } from '../data/api'
import type { Plain } from '../data/outlook'
import { googleEnabled, signIn, signInWithGoogle, useGoogleError, useSession } from '../data/session'
import AppHeader, { type AppPage } from './AppHeader'

export const field = 'w-full rounded-xl border-2 border-ink/20 bg-white px-3 py-2.5 text-[16px] outline-none focus:border-forest'
export const button = 'rounded-full border-2 border-forest px-5 py-2 text-[16px] font-bold disabled:opacity-40'

/** 標題、選單和內文寬度一致的頁面 */
export function Page({ page, title, intro, children }: { page: AppPage; title: string; intro?: ReactNode; children: ReactNode }) {
  return (
    <div className="min-h-screen">
      <AppHeader page={page} />
      <main className="mx-auto max-w-[1040px] px-4 pt-6 pb-16">
        <h1 className="font-serif text-[28px] leading-tight font-bold">{title}</h1>
        {intro && <p className="mt-1 text-[14px] text-ink-soft">{intro}</p>}
        {children}
      </main>
    </div>
  )
}

/** 讀取中、讀取失敗時的畫面 */
export function Loading({ error, retry }: { error: ApiError | null; retry: () => void }) {
  if (!error) return <p role="status" className="py-8 text-[15px] text-ink-soft">讀取中…</p>
  return (
    <div role="alert" className="my-4 rounded-2xl border border-tomato/50 bg-white p-5 text-[15px]">
      <p>{error.message}</p>
      <button type="button" onClick={retry} className={`${button} mt-3 bg-white text-forest`}>再試一次</button>
    </div>
  )
}

/** 每張圖表下方的來源說明 */
export function Source({ meta }: { meta: Reply<unknown>['meta'] }) {
  return (
    <p className="mt-3 text-[12px] leading-relaxed text-ink-soft">
      {meta.note && <>{meta.note}<br /></>}
      來源：{meta.sources?.join('、')}。{meta.data_mode && `資料取得：${modeText[meta.data_mode] ?? meta.data_mode}。`}{meta.data_end && `資料截止 ${slash(meta.data_end)}。`}
    </p>
  )
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-2xl border border-ink/10 bg-white p-5 ${className}`}>{children}</section>
}

/** 白話條列：先講結論，數字放在下面佐證 */
export function PlainList({ items }: { items: Plain[] }) {
  return (
    <ul className="mt-2 flex flex-col gap-3">
      {items.map((a) => (
        <li key={a.label} className="grid grid-cols-[4.5rem_minmax(0,1fr)] text-[16px] leading-relaxed">
          <b>{a.label}</b>
          <span>
            {a.text}
            {a.fact && <span className="block text-[14px] text-ink-soft">{a.fact}</span>}
          </span>
        </li>
      ))}
    </ul>
  )
}

/** 分頁按鈕 */
export function Tabs<T extends string>({ label, items, value, onChange }: { label: string; items: { id: T; label: string }[]; value: T; onChange: (id: T) => void }) {
  return (
    <div role="group" aria-label={label} className="mt-5 flex gap-2 overflow-x-auto pb-1">
      {items.map((t) => (
        <button key={t.id} type="button" aria-pressed={t.id === value} onClick={() => onChange(t.id)}
          className={`min-h-11 rounded-full px-4 text-[15px] whitespace-nowrap ${t.id === value ? 'bg-forest font-bold text-white' : 'border border-ink/15 bg-white'}`}>
          {t.label}
        </button>
      ))}
    </div>
  )
}

/** Google 要求按鈕用原色標誌 */
function GoogleMark() {
  return (
    <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  )
}

function LoginForm() {
  const [message, setMessage] = useState('')
  const googleError = useGoogleError()
  const [busy, setBusy] = useState(false)
  const [google, setGoogle] = useState(false)
  // 後台還沒開啟 Google 登入時不顯示按鈕，免得按了出現錯誤頁
  useEffect(() => { void googleEnabled().then(setGoogle) }, [])
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    setBusy(true)
    setMessage(await signIn(String(form.get('email')), String(form.get('password'))))
    setBusy(false)
  }
  return (
    <div className="mt-5 flex max-w-[420px] flex-col gap-4 rounded-2xl border border-ink/10 bg-white p-5">
      <p role="alert" className="text-[15px] font-medium text-[#a5452f] empty:hidden">{message || googleError}</p>
      {google && (
        <>
          <button type="button" onClick={() => void signInWithGoogle()} className="flex min-h-12 items-center justify-center gap-3 rounded-full border-2 border-ink/20 bg-white px-5 text-[16px] font-bold hover:border-forest">
            <GoogleMark />使用 Google 帳號註冊或登入
          </button>
          <p className="text-[13px] text-ink-soft">用 Gmail 就可以，第一次登入會自動建立帳號，不用另外設密碼。我們只用你的電子郵件和名稱辨認帳號，讀不到你的信件。</p>
          <p className="border-t border-ink/10 pt-4 text-[14px] font-medium">或用管理者給你的帳號</p>
        </>
      )}
      <form onSubmit={(e) => void submit(e)} className="flex flex-col gap-3">
        <label className="flex flex-col gap-1 text-[14px] font-medium">電子郵件<input name="email" type="email" required autoComplete="username" className={field} /></label>
        <label className="flex flex-col gap-1 text-[14px] font-medium">密碼<input name="password" type="password" required autoComplete="current-password" className={field} /></label>
        <button type="submit" disabled={busy} className={`${button} self-start bg-forest text-white`}>{busy ? '登入中…' : '登入'}</button>
      </form>
      <p className="text-[13px] text-ink-soft">{google ? '忘記密碼請聯絡管理者。' : '帳號由管理者建立。忘記密碼或想試用，請聯絡管理者。'}報價檢查和做報價單不用登入。</p>
    </div>
  )
}

/** 要登入才能看的頁面包在裡面；登入後留在同一頁 */
export function NeedLogin({ page, title, children }: { page: AppPage; title: string; children: ReactNode }) {
  const session = useSession()
  if (session) return children
  return <Page page={page} title={title} intro="登入後可以看商品儀表板、設定關注商品和做歷史重演。"><LoginForm /></Page>
}
