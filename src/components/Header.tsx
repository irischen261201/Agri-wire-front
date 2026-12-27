import { useState } from 'react'
import { links } from '../data/home'
import { useSession } from '../data/session'
import Logo from './Logo'

const nav = [
  { href: '#quote', label: '報價試算', sub: '怎麼用', icon: './assets/craft/tone-step-2-quote.webp' },
  { href: '#why', label: '看得懂', sub: '的理由', icon: './assets/craft/tone-reason-05-magnifier.webp' },
  { href: '#map', label: '七項商品', sub: '產地', icon: './assets/illust/crop-cabbage.webp' },
  { href: '#news', label: '最新情報', sub: '預警與月報', icon: './assets/craft/tone-reason-03-typhoon.webp' },
]

/** 綠布車縫選單列：虛線分隔，每項右側放小插畫。 */
export default function Header() {
  const [open, setOpen] = useState(false)
  const session = useSession()

  return (
    <header className="felt stitch-bar sticky top-0 z-40 text-white">
      <div className="mx-auto flex h-[68px] max-w-[1120px] items-stretch px-4 lg:h-[96px]">
        <a href="#top" className="flex items-center pr-5" aria-label="回到首頁頂端">
          <Logo inverse className="mb-1.5 w-[104px] lg:w-[150px]" />
        </a>

        <nav aria-label="主選單" className="hidden flex-1 items-stretch lg:flex">
          {nav.map((n) => (
            <a key={n.href} href={n.href} className="stitch-item flex flex-1 items-center justify-center gap-3 transition hover:bg-white/15">
              <span className="flex flex-col leading-tight">
                <span className="text-[20px]">{n.label}</span>
                <span className="text-[16px]">{n.sub}</span>
              </span>
              <img src={n.icon} alt="" className="h-11 w-12 object-contain" />
            </a>
          ))}
        </nav>

        <div className="stitch-item ml-auto flex items-center gap-2 pl-4 lg:ml-0 lg:pl-5">
          <a href={session ? links.dashboard : links.login} className="inline-flex min-h-11 items-center px-1 text-[16px] underline-offset-4 hover:underline">{session ? '商品儀表板' : '登入平台'}</a>
          <button
            type="button"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full hover:bg-white/15 lg:hidden"
            aria-label={open ? '關閉選單' : '開啟選單'}
            aria-expanded={open}
            aria-controls="mobile-nav"
            onClick={() => setOpen((v) => !v)}
          >
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden="true">
              {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 6h16M4 12h16M4 18h16" />}
            </svg>
          </button>
        </div>
      </div>

      {open && (
        <nav id="mobile-nav" aria-label="主選單" className="felt absolute inset-x-0 top-full px-5 pt-4 pb-5 shadow-lg lg:hidden">
          {[...nav, { href: links.reminder, label: '設定推播', sub: '報價前提醒', icon: './assets/craft/tone-step-1-calendar.webp' }].map((n) => (
            <a key={n.label} href={n.href} onClick={() => setOpen(false)} className="flex items-center gap-3 border-b-2 border-dashed border-white/40 py-3 text-[18px]">
              <img src={n.icon} alt="" className="h-9 w-10 object-contain" />
              {n.label}
              <span className="text-[16px]">{n.sub}</span>
            </a>
          ))}
        </nav>
      )}
    </header>
  )
}
