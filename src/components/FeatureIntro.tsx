import type { Feature } from '../data/home'
import { after } from './Craft'
import Scene from './Scene'

/** 功能介紹區：一側是情境插畫，另一側是吊掛木牌、橫線紙說明、兩張入口卡和一句話。 */
export default function FeatureIntro({ feature: f, flip = false }: { feature: Feature; flip?: boolean }) {
  const ground = flip ? 'linen' : 'linen-leaf'
  return (
    <section id={f.id} className={`${ground} lg:scroll-mt-4`}>
      <div className={`mx-auto grid max-w-[1120px] items-end gap-x-12 px-4 pb-16 sm:px-6 lg:pb-20 ${flip ? 'lg:grid-cols-[8fr_5fr]' : 'lg:grid-cols-[5fr_8fr]'}`}>
        <div className={`flex min-w-0 flex-col ${flip ? '' : 'lg:order-last'}`}>
          <div className="sign">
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
              <li key={l.text} className="wipe" style={after(i * 0.2)}>
                {l.label ? <b>{l.label}</b> : <i aria-hidden="true" />}
                <span>{l.text}</span>
              </li>
            ))}
          </ul>

          <ul data-reveal className="mt-8 grid gap-4 sm:grid-cols-2">
            {f.cards.map((c, i) => (
              <li key={c.title}>
                <a href={c.href} className="entry-card">
                  <span className={`entry-card-pic ${ground}`}><img src={c.image} alt="" loading="lazy" /></span>
                  <span className="wipe flex flex-1 flex-col leading-snug" style={after(0.2 + i * 0.1)}>
                    <span className="text-[15px]">{c.sub}</span>
                    <span className="text-[21px]">{c.title}</span>
                  </span>
                  <svg width="26" height="26" viewBox="0 0 26 26" aria-hidden="true"><circle cx="13" cy="13" r="12" fill="#3f7d3a" /><path d="m10.5 7.5 6 5.5-6 5.5" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
                </a>
              </li>
            ))}
          </ul>

          <div data-reveal className="dots-box mt-8 flex items-center gap-4 sm:gap-6">
            <img src={f.note.image} alt="" loading="lazy" className="w-20 shrink-0 sm:w-28" />
            <div>
              <h3 className="wipe speech-tag" style={after(1.2)}>{f.note.tag}</h3>
              <p style={after(1.6)} className="wipe wipe-slow mt-3 text-[17px] leading-relaxed text-forest sm:text-[18px]">{f.note.text}</p>
            </div>
          </div>
        </div>

        <Scene name={f.scene} label={f.sceneAlt} className="mx-auto mt-10 w-full max-w-[330px] lg:mt-0 lg:max-w-none" />
      </div>
    </section>
  )
}
