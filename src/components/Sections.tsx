import { links, newsCategories, quoteSteps, reasons, sideBanners } from '../data/home'
import CropBadge from './CropBadge'
import Logo from './Logo'

/** 小節標題：小圖示＋粗體標題＋虛線底線（版面參考各小節的標題樣式）。 */
export function SubTitle({ id, title, sub, icon = '/assets/web/leaf-green.webp' }: { id?: string; title: string; sub?: string; icon?: string }) {
  return (
    <div id={id} className="flex flex-wrap items-end gap-x-3 gap-y-1 border-b-2 border-dashed border-field/50 pb-2">
      <img src={icon} alt="" aria-hidden="true" className="h-7 w-9 object-contain" />
      <h2 className="font-serif text-[22px] font-bold text-forest">{title}</h2>
      {sub && <p className="text-[13px] text-ink-soft">{sub}</p>}
    </div>
  )
}

/** 開場一句話＋「看得懂的理由」：綠色暈染底上，中央圓徽章與五張理由卡。 */
export function Reasons() {
  const card = (r: (typeof reasons)[number]) => (
    <li key={r.no} className="flex flex-col overflow-hidden rounded-[18px] border-2 border-white bg-white/90 shadow-[0_8px_20px_-16px_rgba(48,69,56,0.6)]">
      <div className="flex flex-1 items-center justify-center gap-2 px-3 pt-4 pb-2">
        <img src={r.image} alt="" aria-hidden="true" width={320} height={240} loading="lazy" className="h-16 w-[84px] shrink-0 object-contain" />
        <p className="font-serif whitespace-nowrap text-forest">
          <span className="text-[13px]">理由</span>
          <span className="text-[30px] leading-none font-bold">{r.no}</span>
        </p>
      </div>
      <p className="flex items-center gap-2 border-t border-dashed border-ink/10 px-4 py-2.5 text-[14px] text-ink">
        <span className="inline-block h-2 w-2 shrink-0 bg-forest" aria-hidden="true" />
        <b className="font-bold whitespace-nowrap">{r.title}</b>
        <span className="text-ink-soft">{r.label}</span>
      </p>
    </li>
  )

  return (
    <section id="why" className="flex flex-col gap-8">
      <p className="text-center font-serif text-[20px] leading-[1.8] font-bold text-ink md:text-[24px]">
        蔬果小道把散在各處的官方產銷資料，
        <br className="hidden sm:block" />
        整理成提前一個月報價時用得上的情報。
      </p>

      <div className="relative rounded-[48px] bg-sprout/45 px-4 py-8 sm:px-8 md:rounded-[64px]">
        <img src="/assets/web/wash-green.webp" alt="" aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-40 mix-blend-multiply" />
        <ul className="relative grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <li className="flex items-center justify-center sm:col-span-2 lg:col-span-1" aria-hidden="false">
            <div className="flex h-40 w-40 flex-col items-center justify-center rounded-full bg-forest text-center text-white shadow-[0_10px_24px_-14px_rgba(48,69,56,0.9)]">
              <span className="font-serif text-[26px] leading-tight font-bold">蔬果小道</span>
              <span className="mt-1 text-[14px] text-sprout">看得懂的</span>
              <span className="font-serif text-[20px] font-bold">理由</span>
            </div>
          </li>
          {reasons.map(card)}
        </ul>
      </div>
    </section>
  )
}

/** 報價試算三步驟（版面參考：緞帶標籤的步驟＋插圖＋箭頭，最後一欄是結果說明與按鈕）。 */
export function QuoteSteps() {
  return (
    <section className="flex flex-col gap-5">
      <SubTitle id="quote" title="報價試算怎麼用" sub="三個步驟，看你的報價在不同情境下撐不撐得住" icon="/assets/web/sun.webp" />
      <p className="text-[15px] text-ink-soft">報價由你自己填，系統只算風險，不提供建議價。</p>
      <ol className="flex flex-col items-stretch gap-4 md:flex-row md:items-center">
        {quoteSteps.map((s, i) => (
          <li key={s.step} className="flex flex-1 flex-col items-center gap-4 md:flex-row">
            <div className="flex flex-1 flex-col items-center gap-2 text-center">
              <span className="rounded-md bg-carrot/85 px-4 py-1 text-[13px] font-bold text-white [clip-path:polygon(0_0,100%_0,94%_50%,100%_100%,0_100%,6%_50%)]">{s.step}</span>
              <img src={s.image} alt="" aria-hidden="true" width={240} height={160} loading="lazy" className="h-24 w-36 object-contain" />
              <p className="flex min-h-[3em] items-start text-[14px] font-medium text-ink">{s.title}</p>
            </div>
            {i < quoteSteps.length - 1 && (
              <span className="rotate-90 text-3xl leading-none text-ink/25 md:rotate-0" aria-hidden="true">›</span>
            )}
          </li>
        ))}
        <li className="flex flex-col items-center gap-3 rounded-2xl bg-white px-5 py-4 text-center md:w-56">
          <p className="font-serif text-[18px] leading-relaxed font-bold text-forest">
            各情境的毛利
            <br />
            一次看清楚
          </p>
          <a href={links.login} className="inline-flex items-center gap-1 rounded-full bg-forest px-5 py-2.5 text-[14px] font-medium text-white hover:bg-ink">
            <span aria-hidden="true">→</span> 登入後試試看
          </a>
        </li>
      </ol>
    </section>
  )
}

/** 主欄底部兩欄：最新情報＋LINE 與聯絡（版面參考底部左右兩個小節）。 */
export function BottomPair() {
  return (
    <div className="grid gap-10 md:grid-cols-2">
      <section className="flex flex-col gap-4">
        <SubTitle id="news" title="最新情報" icon="/assets/web/leaf-ginkgo.webp" />
        <p className="inline-flex w-fit items-center gap-2 rounded-full bg-sun/40 px-3 py-1 text-[12px] text-ink">
          <span className="inline-block h-2 w-2 rounded-full bg-carrot" aria-hidden="true" />
          版面示意：情報卡 API 上線後顯示真實內容與來源
        </p>
        <ul className="flex flex-col">
          {newsCategories.map((k) => (
            <li key={k.name} className="flex items-start gap-3 border-b border-ink/10 py-3">
              <CropBadge name={k.name} tone={k.tone} size={40} />
              <div className="flex flex-col gap-0.5">
                <span className="text-[12px] font-medium text-forest">{k.name}</span>
                <a href={links.allNews} className="text-[14px] text-ink hover:text-forest hover:underline">{k.featured}</a>
              </div>
            </li>
          ))}
        </ul>
        <a href={links.allNews} className="text-[14px] font-medium text-forest hover:underline">→ 看全部情報</a>
      </section>

      <section className="flex flex-col gap-4">
        <SubTitle id="contact" title="我們可以幫忙" icon="/assets/web/tree.webp" />
        <div className="flex items-center gap-4">
          <img src="/assets/web/harvest.webp" alt="" aria-hidden="true" className="h-20 w-24 shrink-0 object-contain" />
          <p className="font-serif text-[18px] leading-[1.8] font-bold text-forest">
            我們提供官方可信任消息，
            <br />
            你喊價！你報價！
          </p>
        </div>
        <ul className="flex flex-col gap-1 pl-1 text-[14px]">
          <li><a href={links.line} className="text-forest hover:underline">→ 加入 LINE 收預警</a></li>
          <li><a href={links.faq} className="text-forest hover:underline">→ 常見問題</a></li>
          <li><a href={links.sources} className="text-forest hover:underline">→ 資料來源與授權</a></li>
        </ul>
      </section>
    </div>
  )
}

/** 右側欄：說明卡、聯絡卡、業者回饋與橫幅列（版面參考右側欄）。 */
export function Sidebar() {
  return (
    <aside className="flex flex-col gap-5" aria-label="側欄">
      <section className="overflow-hidden rounded-xl border-2 border-field bg-white">
        <h2 className="bg-field px-4 py-2 text-center text-[15px] leading-snug font-bold text-white">
          價格預測
          <br />
          只當參考
        </h2>
        <div className="flex flex-col gap-3 p-4 text-[13px] leading-relaxed text-ink-soft">
          <p>商品頁可展開未來 4 週的週均價參考區間（80%），但不給建議報價。判斷的主角，還是看得到出處的上游資料。</p>
          <a href="#why" className="rounded-full bg-forest py-2 text-center font-medium text-white hover:bg-ink">→ 詳細說明</a>
        </div>
      </section>

      <section className="overflow-hidden rounded-xl bg-sun/35">
        <h2 className="flex items-center gap-2 px-4 pt-3 text-[15px] font-bold text-carrot">
          <span aria-hidden="true">✉</span> 聯絡我們
        </h2>
        <div className="flex flex-col gap-3 p-4 text-[13px] leading-relaxed text-ink-soft">
          <p>想試用、想加入 UAT，或對資料有疑問，都歡迎來信。</p>
          <a href={links.contact} className="rounded-full bg-carrot py-2 text-center font-medium text-white hover:brightness-95">→ 聯絡我們</a>
        </div>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="rounded-md bg-ink-soft px-3 py-1.5 text-[13px] font-bold text-white">業者怎麼說（UAT 回饋）</h2>
        <div className="flex items-center gap-3 px-1 text-[13px] text-ink-soft">
          <img src="/assets/illust/trader.webp" alt="" aria-hidden="true" width={160} height={160} loading="lazy" className="h-16 w-16 shrink-0 object-contain" />
          <p>12 月 UAT 後放上行口與供貨商的使用心得。</p>
        </div>
      </section>

      <ul className="flex flex-col gap-3">
        {sideBanners.map((b) => (
          <li key={b.title}>
            <a href={b.href} className="flex items-center gap-3 rounded-lg border-2 border-sprout bg-white px-3 py-2.5 transition hover:border-field">
              <img src={b.image} alt="" aria-hidden="true" className="h-10 w-12 shrink-0 object-contain" />
              <span className="flex flex-col">
                <span className="text-[14px] font-bold text-forest">{b.title}</span>
                <span className="text-[11px] text-ink-soft">{b.sub}</span>
              </span>
            </a>
          </li>
        ))}
      </ul>
    </aside>
  )
}

export function BackToTop() {
  return (
    <div className="flex justify-end">
      <a href="#top" className="inline-flex items-center gap-1 rounded-full border border-ink/30 bg-white px-4 py-2 text-[13px] text-ink-soft hover:text-ink">
        <span aria-hidden="true">↑</span> 回到頁首
      </a>
    </div>
  )
}

const footerNav = [
  { href: '#top', label: '首頁' },
  { href: '#why', label: '看得懂的理由' },
  { href: '#quote', label: '報價試算怎麼用' },
  { href: '#map', label: '七項商品產地' },
  { href: '#news', label: '最新情報' },
]

export function Footer() {
  return (
    <footer id="sources" className="mt-16">
      <nav aria-label="頁尾選單" className="bg-[#9a9a92] px-5 py-3 text-[13px] text-white">
        <ul className="mx-auto flex max-w-[1120px] flex-wrap gap-x-1 gap-y-1">
          {footerNav.map((n, i) => (
            <li key={n.href} className="flex items-center">
              {i > 0 && <span className="px-2 text-white/50" aria-hidden="true">|</span>}
              <a href={n.href} className="py-1 hover:underline">→ {n.label}</a>
            </li>
          ))}
        </ul>
      </nav>
      <div className="bg-[#7d7d76] px-5 py-6 text-white">
        <div className="mx-auto flex max-w-[1120px] flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="flex flex-col gap-2 text-[13px]">
            <div className="flex flex-wrap gap-x-4">
              <a href={links.contact} className="py-1 hover:underline">→ 聯絡我們</a>
              <a href={links.sources} className="py-1 hover:underline">→ 資料來源與授權</a>
              <a href={links.line} className="py-1 hover:underline">→ LINE 官方帳號</a>
            </div>
            <p className="text-white/80">資料來源：農業部、農糧署、交通部中央氣象署、財政部關務署、臺北市政府等政府開放資料。</p>
          </div>
          <div className="flex flex-col items-start gap-1 md:items-end">
            <Logo inverse className="w-40" />
            <p className="text-[11px] text-white/70">© 蔬果小道 Agri-Wire</p>
          </div>
        </div>
      </div>
    </footer>
  )
}
