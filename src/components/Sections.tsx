import { links, newsCategories, sideBanners } from '../data/home'
import { Ribbon } from './Craft'
import CropBadge from './CropBadge'
import Logo from './Logo'

const wrap = 'mx-auto max-w-[1120px] px-4 sm:px-6'

/** 最新情報＋我們可以幫忙：右邊兩張點線框，左邊農民站在下一段的綠地上採收。 */
export function BottomPair() {
  return (
    <section className="linen pt-20">
      <div className={`${wrap} grid gap-x-12 gap-y-14 lg:grid-cols-2`}>
        <div className="flex flex-col gap-14 lg:order-2 lg:pb-20">
          <div id="news" className="note scroll-mt-32">
            <h3>最新情報</h3>
            <p className="text-[15px] text-ink-soft">版面示意：情報卡 API 上線後顯示真實內容與來源</p>
            <ul className="mt-2 flex flex-col">
              {newsCategories.map((k) => (
                <li key={k.name} className="dotted-row flex items-center gap-4 py-3">
                  <CropBadge name={k.name} tone={k.tone} size={48} />
                  <div>
                    <p className="text-[15px] text-forest">{k.name}</p>
                    <a href={links.allNews} className="text-[17px] text-ink hover:underline">{k.featured}</a>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <div id="contact" className="note scroll-mt-32">
            <h3>我們可以幫忙</h3>
            <p className="text-[21px] leading-[1.8] text-forest">
              我們提供官方可信任消息，
              <br />
              你喊價！你報價！
            </p>
            <ul className="mt-2 flex flex-wrap gap-x-7 text-[17px] text-forest">
              <li><a href={links.line} className="inline-block py-2 hover:underline">加入 LINE 收預警</a></li>
              <li><a href={links.faq} className="inline-block py-2 hover:underline">常見問題</a></li>
              <li><a href={links.sources} className="inline-block py-2 hover:underline">資料來源與授權</a></li>
            </ul>
            <p className="mt-2 text-[16px] text-ink-soft">想試用、想加入 UAT，或對資料有疑問，都歡迎來信。</p>
          </div>
        </div>

        <div className="relative z-10 mx-auto -mb-9 w-full max-w-[340px] self-end sm:max-w-[420px] lg:max-w-none">
          <img src="./assets/craft/farmer.webp" alt="農民在田裡採收彩椒的插畫" width={800} height={885} loading="lazy" className="h-auto w-full" />
          <img src="./assets/web/grass.webp" alt="" loading="lazy" className="absolute -bottom-7 -left-[6%] w-[58%] max-w-none" />
          <img src="./assets/web/grass.webp" alt="" loading="lazy" className="absolute -right-[6%] -bottom-7 w-[58%] max-w-none -scale-x-100" />
        </div>
      </div>
    </section>
  )
}

/** 延伸連結：亮綠布底上的黃色車縫卡（原本右側欄的橫幅）。 */
export function MoreLinks() {
  return (
    <section className="linen-field pt-28 pb-20">
      <div className={wrap}>
        <div className="patch px-5 pb-10 sm:px-10">
          <div className="relative -top-6"><Ribbon>還可以看這些</Ribbon></div>
          <ul className="mt-4 grid gap-5 sm:grid-cols-2">
            {sideBanners.map((b) => (
              <li key={b.title}>
                <a href={b.href} className="flex h-full items-center gap-4 border-4 border-white bg-[#eef4df] px-4 py-3 shadow-[4px_4px_0_#d9b93f] transition hover:translate-x-[3px] hover:translate-y-[3px] hover:shadow-[1px_1px_0_#d9b93f]">
                  <img src={b.image} alt="" className="h-14 w-16 shrink-0 object-contain" />
                  <span className="flex flex-col">
                    <span className="text-[19px] text-forest">{b.title}</span>
                    <span className="text-[15px] text-ink-soft">{b.sub}</span>
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}

const footerNav = [
  { href: '#top', label: '回到頁首' },
  { href: '#quote', label: '報價試算怎麼用' },
  { href: '#why', label: '看得懂的理由' },
  { href: '#map', label: '七項商品產地' },
  { href: '#news', label: '最新情報' },
  { href: links.contact, label: '聯絡我們' },
  { href: links.line, label: 'LINE 官方帳號' },
]

export function Footer() {
  return (
    <footer id="sources" className="felt text-white">
      <div className={`${wrap} flex flex-col gap-6 py-8 md:flex-row md:items-center md:justify-between`}>
        <div className="flex flex-col gap-3 text-[16px]">
          <nav aria-label="頁尾選單" className="flex flex-wrap gap-x-5">
            {footerNav.map((n) => (
              <a key={n.label} href={n.href} className="py-2 hover:underline">{n.label}</a>
            ))}
          </nav>
          <p className="text-[15px] leading-relaxed">資料來源：農業部、農糧署、交通部中央氣象署、財政部關務署、臺北市政府等政府開放資料。</p>
          <p className="text-[14px]">© 蔬果小道 Agri-Wire</p>
        </div>
        <Logo inverse className="w-40 shrink-0" />
      </div>
    </footer>
  )
}
