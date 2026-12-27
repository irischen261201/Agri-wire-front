import type { Feature } from '../data/home'

/** 功能介紹區：一側是情境插畫，另一側是吊掛木牌、橫線紙說明、兩張入口卡和一句話。 */
export default function FeatureIntro({ feature: f, flip = false }: { feature: Feature; flip?: boolean }) {
  return (
    <section id={f.id} className="feature lg:scroll-mt-4" style={{ backgroundColor: f.background }}>
      <div className={`mx-auto grid max-w-[1120px] items-end gap-x-12 px-4 pb-16 sm:px-6 lg:pb-20 ${flip ? 'lg:grid-cols-[8fr_5fr]' : 'lg:grid-cols-[5fr_8fr]'}`}>
        <div className={`flex min-w-0 flex-col ${flip ? '' : 'lg:order-last'}`}>
          <div data-reveal className="sign">
            <p className="sign-tab">{f.tab}</p>
            <div className="board flex items-center justify-center gap-3 px-5 py-6 text-forest sm:gap-5 sm:py-7">
              <span className="stamp text-[40px]" aria-hidden="true">{f.stamp}</span>
              <h2 className="flex flex-col leading-tight">
                <span className="text-[17px] sm:text-[19px]">{f.sub}</span>
                <span className="text-[27px] tracking-[0.04em] sm:text-[36px]">{f.title}</span>
              </h2>
            </div>
          </div>

          <ul data-reveal className="ruled ruled-list mt-8">
            {f.lines.map((l, i) => (
              <li key={l.text} style={{ transitionDelay: `${i * 0.2}s` }}>
                {l.label ? <b>{l.label}</b> : <i aria-hidden="true" />}
                <span>{l.text}</span>
              </li>
            ))}
          </ul>

          <ul className="mt-8 grid gap-4 sm:grid-cols-2">
            {f.cards.map((c) => (
              <li key={c.title}>
                <a href={c.href} className="entry-card">
                  <span className="entry-card-pic" style={{ backgroundColor: f.background }}><img src={c.image} alt="" loading="lazy" /></span>
                  <span className="flex flex-1 flex-col leading-snug">
                    <span className="text-[15px]">{c.sub}</span>
                    <span className="text-[21px]">{c.title}</span>
                  </span>
                  <svg width="26" height="26" viewBox="0 0 26 26" aria-hidden="true"><circle cx="13" cy="13" r="12" fill="#bad151" /><path d="m10.5 7.5 6 5.5-6 5.5" fill="none" stroke="#3d6529" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
                </a>
              </li>
            ))}
          </ul>

          <div className="dots-box mt-8 flex items-center gap-4 sm:gap-6">
            <img src={f.note.image} alt="" loading="lazy" className="w-20 shrink-0 sm:w-28" />
            <div>
              <h3 className="speech-tag">{f.note.tag}</h3>
              <p className="mt-3 text-[17px] leading-relaxed text-forest sm:text-[18px]">{f.note.text}</p>
            </div>
          </div>
        </div>

        <img src={f.scene} alt={f.sceneAlt} width={840} height={1080} loading="lazy" className="mx-auto mt-10 h-auto w-full max-w-[330px] lg:mt-0 lg:max-w-none" />
      </div>
    </section>
  )
}
