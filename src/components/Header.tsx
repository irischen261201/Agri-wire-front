import { useState } from 'react'
import { links } from '../data/home'
import Logo from './Logo'

const nav = [
  { href: '#map', label: '產地地圖' },
  { href: '#why', label: '我們看什麼' },
  { href: '#news', label: '最新情報' },
  { href: '#about', label: '關於' },
]

export default function Header() {
  const [open, setOpen] = useState(false)

  return (
    <header className="sticky top-0 z-40 border-b border-ink/5 bg-paper/90 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center gap-4 px-5 py-3 md:px-10">
        <a href="#top" className="shrink-0" aria-label="蔬果小道 首頁">
          <Logo />
        </a>

        <nav aria-label="主選單" className="ml-auto hidden items-center gap-1 text-[15px] lg:flex">
          {nav.map((n) => (
            <a key={n.href} href={n.href} className="rounded-full px-4 py-3 text-ink-soft transition hover:bg-sprout/40 hover:text-ink">
              {n.label}
            </a>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2 lg:ml-2">
          <a href={links.line} className="hidden rounded-full border-2 border-forest px-5 py-2.5 text-sm font-medium text-forest transition hover:bg-forest/10 sm:inline-flex">
            加入 LINE
          </a>
          <a href={links.login} className="inline-flex rounded-full bg-forest px-5 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-ink">
            登入平台
          </a>
          <button
            type="button"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full text-ink hover:bg-sprout/40 lg:hidden"
            aria-label={open ? '關閉選單' : '開啟選單'}
            aria-expanded={open}
            aria-controls="mobile-nav"
            onClick={() => setOpen((v) => !v)}
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
            </svg>
          </button>
        </div>
      </div>

      {open && (
        <nav id="mobile-nav" aria-label="主選單" className="border-t border-ink/5 bg-paper px-5 pb-4 lg:hidden">
          {nav.map((n) => (
            <a key={n.href} href={n.href} onClick={() => setOpen(false)} className="block border-b border-dashed border-ink/10 py-3.5 text-ink">
              {n.label}
            </a>
          ))}
          <a href={links.line} onClick={() => setOpen(false)} className="mt-3 inline-flex rounded-full border-2 border-forest px-5 py-2.5 text-sm font-medium text-forest sm:hidden">
            加入 LINE
          </a>
        </nav>
      )}
    </header>
  )
}
