import { useState } from 'react'
import { links } from '../data/home'

const nav = [
  { href: '#why', label: '看得懂的理由' },
  { href: '#quote', label: '報價試算怎麼用' },
  { href: '#map', label: '七項商品產地' },
  { href: '#news', label: '最新情報' },
]

function Arrow() {
  return (
    <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-carrot/90 text-[10px] text-white" aria-hidden="true">
      ›
    </span>
  )
}

/** 插畫下方的橫向選單列（版面參考：首頁圖示＋以直線分隔、橘色箭頭的項目）。 */
export default function Header() {
  const [open, setOpen] = useState(false)

  return (
    <header className="sticky top-0 z-40 px-3 pt-2 sm:px-6">
      <div className="mx-auto flex max-w-[1120px] items-stretch rounded-xl border border-ink/10 bg-white/95 shadow-[0_6px_20px_-14px_rgba(48,69,56,0.6)] backdrop-blur">
        <a href="#top" className="flex items-center rounded-l-xl bg-sun/50 px-4 text-forest hover:bg-sun/70" aria-label="回到首頁頂端">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 3 2 11h3v9h5v-6h4v6h5v-9h3z" /></svg>
        </a>

        <nav aria-label="主選單" className="hidden flex-1 items-stretch lg:flex">
          {nav.map((n) => (
            <a key={n.href} href={n.href} className="flex flex-1 items-center justify-center gap-2 border-l border-ink/10 px-3 py-3.5 text-[15px] font-medium text-ink transition hover:bg-sprout/30">
              <Arrow />
              {n.label}
            </a>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2 border-l border-ink/10 px-3 lg:ml-0">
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
        <nav id="mobile-nav" aria-label="主選單" className="mx-auto mt-1 max-w-[1120px] rounded-xl border border-ink/10 bg-white px-5 pb-4 lg:hidden">
          {nav.map((n) => (
            <a key={n.href} href={n.href} onClick={() => setOpen(false)} className="flex items-center gap-2 border-b border-dashed border-ink/10 py-3.5 text-ink">
              <Arrow />
              {n.label}
            </a>
          ))}
          <a href={links.line} onClick={() => setOpen(false)} className="mt-3 inline-flex rounded-full border-2 border-forest px-5 py-2.5 text-sm font-medium text-forest">
            加入 LINE
          </a>
        </nav>
      )}
    </header>
  )
}
