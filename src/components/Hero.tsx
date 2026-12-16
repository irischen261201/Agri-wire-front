import { links } from '../data/home'

export default function Hero() {
  return (
    <section id="top" className="relative overflow-hidden">
      {/* 飄過的雲 */}
      <img src="/assets/web/cloud.webp" alt="" aria-hidden="true" className="anim-drift pointer-events-none absolute top-6 left-0 z-0 w-48 opacity-70 md:w-64" style={{ animationDuration: '70s' }} />
      <img src="/assets/web/cloud.webp" alt="" aria-hidden="true" className="anim-drift pointer-events-none absolute top-40 left-0 z-0 hidden w-36 opacity-50 md:block" style={{ animationDuration: '95s', animationDelay: '-40s' }} />

      <div className="relative z-10 mx-auto grid max-w-7xl items-center gap-10 px-5 pt-10 pb-16 md:px-10 lg:grid-cols-[5fr_7fr] lg:gap-14 lg:pt-16 lg:pb-24">
        <div className="flex flex-col gap-6">
          <p className="text-[13px] font-medium tracking-[0.22em] text-field">AGRI-WIRE・農業經濟情報</p>
          <h1 className="font-serif text-[40px] leading-[1.3] font-bold text-ink md:text-[52px]">
            超越價格，
            <br />
            看懂<span className="relative whitespace-nowrap">
              農業經濟
              <svg className="absolute -bottom-2 left-0 w-full" height="12" viewBox="0 0 200 12" preserveAspectRatio="none" aria-hidden="true">
                <path d="M2 8 Q50 2 100 7 T198 5" fill="none" stroke="#EBD078" strokeWidth="5" strokeLinecap="round" />
              </svg>
            </span>
          </h1>
          <p className="max-w-xl text-[17px] leading-[1.9] text-ink-soft">
            把散在各處的官方產銷資料，整理成行口、供貨商與中盤商提前一個月報價時用得上的情報。每一筆都標出來源，看得到出處。
          </p>
          <div className="flex flex-wrap gap-3">
            <a href="#map" className="inline-flex items-center gap-2 rounded-full bg-forest px-7 py-3.5 font-medium text-white shadow-sm transition hover:bg-ink">
              看七項商品
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 5v14M6 13l6 6 6-6" /></svg>
            </a>
            <a href={links.line} className="inline-flex rounded-full border-2 border-forest bg-white/60 px-7 py-3.5 font-medium text-forest transition hover:bg-forest/10">
              加 LINE 收預警
            </a>
          </div>
        </div>

        <div className="relative">
          <picture>
            <source media="(max-width: 640px)" srcSet="/assets/hero/hero-mobile-draft.webp" />
            <img
              src="/assets/hero/hero-desktop.webp"
              alt="水彩插畫：雪山、丘陵與田地前，堆著高麗菜、白花椰菜、青蔥等新鮮蔬果"
              width={1672}
              height={941}
              className="w-full rounded-[32px] shadow-[0_20px_50px_-24px_rgba(48,69,56,0.45)]"
            />
          </picture>
          <img src="/assets/web/leaf-green.webp" alt="" aria-hidden="true" className="anim-bob absolute -bottom-8 -left-6 w-24 rotate-[-18deg] md:w-28" />
          <img src="/assets/web/leaf-ginkgo.webp" alt="" aria-hidden="true" className="anim-bob absolute -top-6 -right-3 w-16 rotate-[24deg] md:w-20" style={{ animationDelay: '-1.4s' }} />
        </div>
      </div>
    </section>
  )
}
