import { useState, type FormEvent, type ReactNode } from 'react'
import { modeText, slash, type ApiError, type Reply } from '../data/api'
import { signIn, useSession } from '../data/session'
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

function LoginForm() {
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    setBusy(true)
    setMessage(await signIn(String(form.get('email')), String(form.get('password'))))
    setBusy(false)
  }
  return (
    <form onSubmit={(e) => void submit(e)} className="mt-5 flex max-w-[420px] flex-col gap-3 rounded-2xl border border-ink/10 bg-white p-5">
      <label className="flex flex-col gap-1 text-[14px] font-medium">電子郵件<input name="email" type="email" required autoComplete="username" className={field} /></label>
      <label className="flex flex-col gap-1 text-[14px] font-medium">密碼<input name="password" type="password" required autoComplete="current-password" className={field} /></label>
      <p role="alert" className="text-[15px] font-medium text-[#a5452f] empty:hidden">{message}</p>
      <button type="submit" disabled={busy} className={`${button} self-start bg-forest text-white`}>{busy ? '登入中…' : '登入'}</button>
      <p className="text-[13px] text-ink-soft">帳號由管理者建立。忘記密碼或想試用，請聯絡管理者。報價檢查和做報價單不用登入。</p>
    </form>
  )
}

/** 要登入才能看的頁面包在裡面；登入後留在同一頁 */
export function NeedLogin({ page, title, children }: { page: AppPage; title: string; children: ReactNode }) {
  const session = useSession()
  if (session) return children
  return <Page page={page} title={title} intro="登入後可以看商品儀表板、設定關注商品和做歷史重演。"><LoginForm /></Page>
}
