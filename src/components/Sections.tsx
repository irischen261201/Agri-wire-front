import { slash, slugs, useApi, type FeedCard } from '../data/api'
import { links, newsImages, sideBanners } from '../data/home'
import { Ribbon, after } from './Craft'
import CropBadge from './CropBadge'
import Logo from './Logo'

const wrap = 'mx-auto max-w-[1120px] px-4 sm:px-6'

/** 每一類放第一則，全部的情報在儀表板 */
function News() {
  const { reply, error, reload } = useApi<FeedCard[]>('/intelligence/feed')
  if (error) {
    return (
      <p role="alert" className="text-[16px]">
        {error.message}
        <button type="button" onClick={reload} className="ml-2 py-2 text-forest underline">再試一次</button>
      </p>
    )
  }
  if (!reply) return <p role="status" className="min-h-[340px] text-[16px] text-ink-soft">讀取中…</p>
  const firsts = reply.data.filter((n, i, all) => all.findIndex((m) => m.category === n.category) === i)
  return (
    <>
      <p className="text-[15px] text-ink-soft">官方資料截止 {slash(reply.meta.data_end!)}</p>
      <ul className="mt-2 flex flex-col">
        {firsts.map((n, i) => (
          <li key={n.id} className="dotted-row flex items-center gap-4 py-3">
            <CropBadge name={n.category} size={64} image={newsImages[n.category] ?? (n.product ? slugs[n.product].image : undefined)} />
            <div className="wipe" style={after(0.4 + i * 0.1)}>
              <p className="text-[15px] text-forest">{n.category}</p>
              <a href={n.product ? `#product/${n.product}` : links.dashboard} className="text-[17px] text-ink hover:underline">{n.title}</a>
              <p className="text-[14px] text-ink-soft">{n.body}</p>
              <p className="text-[13px] text-ink-soft">來源：{n.source}</p>
            </div>
          </li>
        ))}
      </ul>
      <a href={links.dashboard} className="mt-2 inline-block py-2 text-[17px] text-forest underline">看全部情報</a>
    </>
  )
}

/** 最新情報＋我們可以幫忙：右邊是情報；左邊上方是聯絡框，農民在它下方，站在下一段的綠地上採收。 */
export function BottomPair() {
  return (
    <section className="linen pt-20">
      <div className={`${wrap} grid gap-x-12 gap-y-14 lg:grid-cols-2`}>
        <div className="lg:order-2 lg:pb-20">
          <div id="news" data-reveal className="note scroll-mt-32">
            <h3 className="wipe">最新情報</h3>
            <News />
          </div>
        </div>

        <div className="flex flex-col gap-14">
          <div id="contact" data-reveal className="note scroll-mt-32">
            <h3 className="wipe">我們可以幫忙</h3>
            <p style={after(0.4)} className="wipe wipe-slow text-[21px] leading-[1.8] text-forest">
              我們提供官方可信任消息，
              <br />
              你喊價！你報價！
            </p>
            <ul className="mt-2 flex flex-wrap gap-x-7 text-[17px] text-forest">
              <li><a href={links.reminder} className="inline-block py-2 hover:underline">設定推播</a></li>
              <li><a href={links.faq} className="inline-block py-2 hover:underline">常見問題</a></li>
              <li><a href={links.sources} className="inline-block py-2 hover:underline">資料來源與授權</a></li>
            </ul>
            <p className="mt-2 text-[16px] text-ink-soft">想試用、想加入 UAT，或對資料有疑問，都歡迎來信。</p>
          </div>

          <div data-reveal className="relative z-10 mx-auto mt-auto -mb-9 w-full max-w-[340px] sm:max-w-[420px] lg:max-w-none">
            <img src="./assets/craft/farmer.webp" alt="農民在田裡採收彩椒的插畫" width={800} height={885} loading="lazy" className="rise h-auto w-full" style={after(0.5)} />
            <img src="./assets/web/grass.webp" alt="" loading="lazy" className="absolute -bottom-7 -left-[6%] w-[58%] max-w-none" />
            <img src="./assets/web/grass.webp" alt="" loading="lazy" className="absolute -right-[6%] -bottom-7 w-[58%] max-w-none -scale-x-100" />
          </div>
        </div>
      </div>
    </section>
  )
}

/** 延伸連結：淺綠布底上的米白車縫卡（原本右側欄的橫幅）。 */
export function MoreLinks() {
  return (
    <section className="linen-leaf pt-28 pb-20">
      <div className={wrap}>
        <div className="patch px-5 pb-10 sm:px-10">
          <div className="relative -top-6"><Ribbon>還可以看這些</Ribbon></div>
          <ul data-reveal className="mt-4 grid gap-5 sm:grid-cols-2">
            {sideBanners.map((b, i) => (
              <li key={b.title}>
                <a href={b.href} className="flex h-full items-center gap-4 bg-[#fffefa] px-4 py-3 shadow-[4px_4px_0_rgb(48_90_60/0.16)] transition hover:translate-x-[3px] hover:translate-y-[3px] hover:shadow-[1px_1px_0_rgb(48_90_60/0.16)]">
                  <img src={b.image} alt="" className="h-14 w-16 shrink-0 object-contain" />
                  <span className="wipe flex flex-col" style={after(0.2 + i * 0.1)}>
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
  { href: links.reminder, label: '設定推播' },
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
          <p className="text-[14px]">© 蔬菜小道 Agri-Wire</p>
        </div>
        <Logo inverse className="w-40 shrink-0" />
      </div>
    </footer>
  )
}
