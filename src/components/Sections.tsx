import { links, newsCategories, reasons } from '../data/home'
import CropBadge from './CropBadge'
import Logo from './Logo'

function SectionTitle({ eyebrow, title, align = 'center' }: { eyebrow: string; title: string; align?: 'center' | 'left' }) {
  return (
    <div className={`flex flex-col gap-2 ${align === 'center' ? 'items-center text-center' : ''}`}>
      <p className="text-[13px] font-medium tracking-[0.22em] text-field">{eyebrow}</p>
      <h2 className="font-serif text-[32px] font-bold md:text-[36px]">{title}</h2>
    </div>
  )
}

export function Why() {
  return (
    <section id="why" className="relative overflow-hidden">
      <svg className="block h-10 w-full" viewBox="0 0 1440 40" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 0 H1440 V18 Q1260 36 1080 20 T720 22 T360 18 T0 24 Z" fill="#ffffff" />
      </svg>
      <div className="mx-auto flex max-w-7xl flex-col gap-12 px-5 py-16 md:px-10 md:py-20">
        <SectionTitle eyebrow="WHY" title="我們看的，不只是今天的菜價" />
        <div className="grid gap-10 md:grid-cols-3 md:gap-8">
          {reasons.map((r) => (
            <div key={r.no} className="flex flex-col items-center gap-3 text-center">
              <div className="relative mb-2 flex h-40 w-40 items-center justify-center">
                <img src="/assets/web/wash-green.webp" alt="" aria-hidden="true" className="absolute inset-0 h-full w-full scale-110 object-contain opacity-35" />
                <img src={r.image} alt="" aria-hidden="true" className="relative max-h-32 max-w-36 object-contain" />
              </div>
              <p className="text-[12px] font-medium tracking-[0.22em] text-field">REASON {r.no}</p>
              <h3 className="font-serif text-[22px] font-bold">{r.title}</h3>
              <p className="max-w-xs text-[15px] leading-[1.9] text-ink-soft">{r.body}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

export function News() {
  return (
    <section id="news" className="bg-white py-16 md:py-20">
      <div className="mx-auto flex max-w-7xl flex-col gap-10 px-5 md:px-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <SectionTitle eyebrow="LATEST" title="最新情報" align="left" />
          <a href={links.allNews} className="inline-flex min-h-11 items-center gap-1 rounded-full px-2 text-[15px] font-medium text-forest underline decoration-sun decoration-2 underline-offset-4 hover:text-ink">
            看全部情報 <span aria-hidden="true">→</span>
          </a>
        </div>
        <p className="-mt-4 inline-flex w-fit items-center gap-2 rounded-full bg-sun/40 px-3 py-1 text-[13px] text-ink">
          <span className="inline-block h-2 w-2 rounded-full bg-carrot" aria-hidden="true" />
          版面示意：情報卡 API 上線後顯示真實內容與來源
        </p>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {newsCategories.map((k) => (
            <article key={k.name} className="flex flex-col gap-3">
              <div className="flex aspect-[4/3] items-center justify-center rounded-[20px] bg-paper">
                <CropBadge name={k.name} tone={k.tone} size={96} />
              </div>
              <p className="text-[13px] font-medium text-forest">{k.name}</p>
              <h3 className="font-bold leading-relaxed">{k.featured}</h3>
              <ul className="flex flex-col">
                {k.items.map((it) => (
                  <li key={it.title} className="flex gap-3 border-t border-ink/10 py-2.5 text-[14px] text-ink-soft">
                    <span className="shrink-0 tabular-nums">{it.date}</span>
                    <span>{it.title}</span>
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}

export function Closing() {
  return (
    <section id="about" className="relative overflow-hidden">
      <img src="/assets/web/grass.webp" alt="" aria-hidden="true" className="pointer-events-none absolute -bottom-24 left-1/2 w-[720px] max-w-none -translate-x-1/2 opacity-50 md:-bottom-32" />
      <div className="relative mx-auto flex max-w-3xl flex-col items-center gap-7 px-5 pt-20 pb-36 text-center md:pt-28 md:pb-44">
        <img src="/assets/web/sun.webp" alt="" aria-hidden="true" className="anim-glow w-20" />
        <p className="font-serif text-[26px] leading-[1.8] font-bold md:text-[30px]">
          尊重現場的經驗，
          <br />
          補上原本看不到的那一塊。
        </p>
        <p className="max-w-xl text-[15px] leading-[1.9] text-ink-soft">
          蔬果小道不預測價格。我們把供苗、行情、氣象、颱風與進口資料放在一起，報價還是由你決定。
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <a href={links.line} className="inline-flex rounded-full bg-forest px-7 py-3.5 font-medium text-white shadow-sm transition hover:bg-ink">
            加入 LINE 官方帳號
          </a>
          <a href={links.login} className="inline-flex rounded-full border-2 border-forest bg-white/70 px-7 py-3.5 font-medium text-forest transition hover:bg-forest/10">
            登入平台
          </a>
        </div>
      </div>
    </section>
  )
}

export function Footer() {
  return (
    <footer id="sources" className="bg-ink text-white/90">
      <div className="mx-auto flex max-w-7xl flex-col gap-8 px-5 py-12 md:flex-row md:items-start md:justify-between md:px-10">
        <div className="flex flex-col gap-3">
          <Logo inverse />
          <p className="text-[13px] text-white/70">把官方產銷資料，轉成可追溯的經營情報。</p>
        </div>
        <nav aria-label="頁尾選單" className="flex flex-wrap gap-x-6 gap-y-2 text-[14px]">
          <a href="#map" className="py-2 hover:text-sun">產地地圖</a>
          <a href="#news" className="py-2 hover:text-sun">最新情報</a>
          <a href={links.sources} className="py-2 hover:text-sun">資料來源與授權</a>
          <a href={links.line} className="py-2 hover:text-sun">LINE</a>
        </nav>
        <p className="max-w-xs text-[13px] leading-relaxed text-white/70">
          資料來源：農業部、農糧署、交通部中央氣象署、財政部關務署等政府開放資料。
        </p>
      </div>
      <div className="border-t border-white/10 py-4 text-center text-[12px] text-white/60">© 蔬果小道 Agri-Wire</div>
    </footer>
  )
}
