import { crops, links } from '../data/home'
import { LabelLink, Ruled } from './Craft'
import Logo from './Logo'

const title: [string, string][] = [
  ['報', '#a5452f'], ['價', '#46683c'], ['前', '#5f8233'], ['，', '#46683c'],
  ['先', '#b35c22'], ['看', '#3f7391'], ['會', '#46683c'], ['不', '#5f8233'], ['會', '#b35c22'], ['賠', '#a5452f'],
]

/** 首屏：滿版水彩田野，彩色貼紙標題、七項商品依序彈出，下緣壓一塊木框看板。 */
export default function Hero() {
  return (
    <section id="top" className="linen relative">
      <div className="relative overflow-hidden pb-28 sm:pb-24">
        <img
          src="./assets/hero/hero-mobile.webp"
          alt="水彩插畫：群山腳下的田野、道路與村落"
          width={1211}
          height={1299}
          className="absolute inset-0 h-full w-full scale-[1.18] object-cover object-[50%_38%] sm:object-[50%_54%]"
        />
        <img src="./assets/web/cloud.webp" alt="" className="anim-drift pointer-events-none absolute top-6 left-0 w-40 opacity-80 md:w-56" style={{ animationDuration: '80s' }} />
        {/* 下緣桌面：蔬果站在上面 */}
        <div className="linen absolute inset-x-0 bottom-0 h-40 sm:h-36" aria-hidden="true"><div className="shelf absolute inset-x-0 -top-2 h-5" /></div>

        <div className="relative mx-auto flex max-w-[1120px] flex-col items-center px-4 pt-10 sm:pt-14">
          <h1 className="sticker-text text-center text-[42px] leading-[1.25] tracking-[0.04em] sm:text-[60px] lg:text-[76px]" aria-label="報價前，先看會不會賠">
            <span aria-hidden="true">
              {title.map(([c, color], i) => (
                <span key={i} style={{ color }}>
                  {c}
                  {i === 3 && <br className="sm:hidden" />}
                </span>
              ))}
            </span>
          </h1>
          <div className="mt-5 rounded-xl bg-[#fffefa]/92 px-6 pt-2 pb-3 text-center">
            <Ruled className="sm:text-[19px]" lines={['選商品、填你的報價，', '馬上知道進貨漲到多少會賠錢。']} />
          </div>

          <ul className="mt-14 flex w-full items-end justify-center gap-1 sm:mt-20 sm:gap-3 lg:mt-24" aria-label="七項商品">
            {crops.map((c, i) => (
              <li key={c.id} className={`crop-pop w-[24%] sm:w-[13%] ${i > 3 ? 'hidden sm:block' : ''}`} style={{ animationDelay: `${0.5 + i * 0.3}s` }}>
                <div className="crop-sway" style={{ animationDelay: `${-i * 0.7}s`, animationDuration: `${2.4 + (i % 3) * 0.4}s` }}>
                  <img src={`./assets/craft/sticker-crop-${c.id}.webp`} alt={c.name} width={268} height={268} className="h-auto w-full" />
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="relative z-10 mx-auto -mt-20 max-w-[900px] px-4 pb-20 sm:-mt-16">
        <div className="board board-drop flex flex-col items-center gap-5 px-8 py-8 sm:flex-row sm:gap-8 sm:px-10">
          <Logo className="w-44 shrink-0 sm:w-48" />
          <p className="flex-1 text-center text-[20px] leading-relaxed text-forest sm:pl-4 sm:text-left">
            超越價格，
            <br />
            看懂農業經濟
          </p>
          <LabelLink href={links.quote} big>檢查我的報價</LabelLink>
        </div>
      </div>
    </section>
  )
}
