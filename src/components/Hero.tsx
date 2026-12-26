import { links } from '../data/home'
import Logo from './Logo'

/**
 * 首屏：滿版水彩插畫＋左側直式標誌卡（版面參考：插畫橫幅左上疊一張直式白卡）。
 * 右上角是小型工具連結。
 */
export default function Hero() {
  return (
    <section id="top" className="relative overflow-hidden">
      {/* 工具連結 */}
      <div className="absolute top-0 right-0 z-20 hidden rounded-bl-xl bg-white/85 px-4 text-[13px] text-ink-soft md:flex">
        <a href={links.faq} className="px-3 py-2.5 hover:text-ink">常見問題</a>
        <span className="py-2.5 text-ink/20" aria-hidden="true">|</span>
        <a href={links.sources} className="px-3 py-2.5 hover:text-ink">資料來源</a>
        <span className="py-2.5 text-ink/20" aria-hidden="true">|</span>
        <a href={links.contact} className="px-3 py-2.5 hover:text-ink">聯絡我們</a>
      </div>

      {/* 插畫 */}
      <div className="relative overflow-hidden pt-16 sm:h-[480px] sm:pt-0 lg:h-[640px]">
        {/* 主視覺（A2 直式插畫）：手機保留暈開外形、靠右讓出標誌卡；桌機滿版裁切 */}
        <img
          src="./assets/hero/hero-mobile.webp"
          alt="水彩插畫：群山腳下的田野、道路與村落"
          width={1211}
          height={1299}
          className="relative ml-auto block w-[88%] sm:absolute sm:inset-0 sm:h-full sm:w-full sm:scale-110 sm:object-cover sm:object-[50%_38%]"
        />
        <img src="./assets/web/cloud.webp" alt="" aria-hidden="true" className="anim-drift pointer-events-none absolute top-10 left-0 w-40 opacity-80 md:w-56" style={{ animationDuration: '80s' }} />
        <img src="./assets/web/cloud.webp" alt="" aria-hidden="true" className="anim-drift pointer-events-none absolute top-48 left-0 hidden w-40 opacity-60 md:block" style={{ animationDuration: '110s', animationDelay: '-55s' }} />
        {/* 底部漸淡到紙色 */}
        <div className="absolute inset-x-0 bottom-0 hidden h-28 bg-gradient-to-b from-transparent to-paper sm:block" aria-hidden="true" />
      </div>

      {/* 直式標誌卡 */}
      <div className="absolute top-0 left-4 z-10 flex w-[132px] flex-col items-center gap-4 rounded-b-2xl bg-white/95 px-3 pt-4 pb-5 shadow-[0_10px_30px_-16px_rgba(48,69,56,0.5)] sm:left-8 sm:w-[156px] lg:left-[max(2rem,calc((100vw-1120px)/2))]">
        <p className="text-center text-[11px] leading-snug text-ink-soft">
          農業經濟情報
          <br />
          官方資料・標明出處
        </p>
        <a href="#top" className="block w-full">
          <Logo className="w-full" />
        </a>
        <p
          className="hidden font-serif text-[17px] leading-[1.9] font-bold tracking-[0.12em] text-forest sm:block"
          style={{ writingMode: 'vertical-rl' }}
        >
          超越價格，
          <br />
          看懂農業經濟
        </p>
      </div>
    </section>
  )
}
