import { links, newsCategories, quoteSteps, reasons, sideBanners } from '../data/home'
import { Bubble, LabelLink, Ribbon, Ruled } from './Craft'
import CropBadge from './CropBadge'
import Logo from './Logo'

const wrap = 'mx-auto max-w-[1120px] px-4 sm:px-6'

/** 報價試算三步驟：緞帶標題壓在方格紙上緣，三欄各有對話框、圓徽章、布塊插畫與橫線紙說明。 */
export function QuoteSteps() {
  return (
    <section className="grid-paper pb-20">
      <div className={wrap}>
        <div className="relative -top-7"><Ribbon id="quote">報價試算怎麼用</Ribbon></div>
        <ol className="mt-8 grid gap-14 md:grid-cols-3 md:gap-8">
          {quoteSteps.map((s, i) => (
            <li key={s.step} className="mx-auto flex w-full max-w-[320px] flex-col items-center">
              <Bubble>{s.bubble}</Bubble>
              <div className="mt-4 flex items-center gap-3 text-forest">
                <span className="stamp h-[76px] w-[76px] text-[38px]" aria-hidden="true">{i + 1}</span>
                <span className="flex flex-col leading-tight">
                  <span className="text-[16px]">{s.step}</span>
                  <span className="text-[25px]">{s.name}</span>
                </span>
              </div>
              <div className="blob mt-6 flex aspect-[1/0.95] w-full max-w-[280px] items-center justify-center" style={{ backgroundColor: s.wash, animationDelay: `${-i * 3}s` }}>
                <img src={s.image} alt="" width={240} height={160} loading="lazy" className="sticker w-[78%]" />
              </div>
              <Ruled className="mt-6 w-full max-w-[250px]" lines={s.lines} />
            </li>
          ))}
        </ol>
        <div className="mt-14 flex flex-col items-center gap-4 text-center">
          <LabelLink href={links.quote} big>現在試試看</LabelLink>
          <p className="text-[16px] text-ink-soft">報價由你自己填，系統只算風險，不提供建議價。</p>
        </div>
      </div>
    </section>
  )
}

/** 看得懂的理由：亞麻布牆上釘五張紙卡。 */
export function Reasons() {
  return (
    <section className="linen py-20">
      <div className={wrap}>
        <Ribbon id="why">看得懂的理由</Ribbon>
        <p className="mt-10 text-center text-[20px] leading-[1.8] text-forest sm:text-[23px]">
          蔬果小道把散在各處的官方產銷資料，
          <br className="hidden sm:block" />
          整理成提前一個月報價時用得上的情報。
        </p>
        <ul className="mt-12 flex flex-wrap justify-center gap-x-5 gap-y-9">
          {reasons.map((r) => (
            <li key={r.no} className="pinned flex w-[calc(50%-10px)] flex-col items-center px-3 pt-7 pb-5 text-center sm:w-[196px]">
              <img src={r.image} alt="" width={320} height={240} loading="lazy" className="h-24 w-full object-contain" />
              <h3 className="mt-3 text-[23px] text-forest">{r.title}</h3>
              <p className="mt-1 text-[16px] leading-snug text-ink-soft">{r.label}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

/** 最新情報＋我們可以幫忙：點線框加左上標籤。 */
export function BottomPair() {
  return (
    <section className="linen py-20">
      <div className={`${wrap} grid items-start gap-14 lg:grid-cols-[7fr_5fr]`}>
        <div id="news" className="note scroll-mt-28">
          <h3>最新情報</h3>
          <p className="text-[15px] text-ink-soft">版面示意：情報卡 API 上線後顯示真實內容與來源</p>
          <ul className="mt-2 flex flex-col">
            {newsCategories.map((k) => (
              <li key={k.name} className="flex items-center gap-4 border-b-2 border-dotted border-field/60 py-3">
                <CropBadge name={k.name} tone={k.tone} size={48} />
                <div>
                  <p className="text-[15px] text-forest">{k.name}</p>
                  <a href={links.allNews} className="text-[17px] text-ink hover:underline">{k.featured}</a>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div id="contact" className="flex scroll-mt-28 flex-col items-center gap-10">
          <img src="./assets/illust/trader.webp" alt="" width={160} height={160} loading="lazy" className="sticker w-40" />
          <div className="note w-full">
            <h3>我們可以幫忙</h3>
            <p className="text-[20px] leading-[1.8] text-forest">
              我們提供官方可信任消息，
              <br />
              你喊價！你報價！
            </p>
            <ul className="mt-3 flex flex-col text-[17px] text-forest">
              <li><a href={links.line} className="inline-block py-2 hover:underline">加入 LINE 收預警</a></li>
              <li><a href={links.faq} className="inline-block py-2 hover:underline">常見問題</a></li>
              <li><a href={links.sources} className="inline-block py-2 hover:underline">資料來源與授權</a></li>
            </ul>
            <p className="mt-3 text-[16px] text-ink-soft">想試用、想加入 UAT，或對資料有疑問，都歡迎來信。</p>
          </div>
        </div>
      </div>
    </section>
  )
}

/** 延伸連結：亮綠布底上的黃色車縫卡（原本右側欄的橫幅）。 */
export function MoreLinks() {
  return (
    <section className="linen-field py-20">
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
    <footer id="sources" className="linen-forest text-white">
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
