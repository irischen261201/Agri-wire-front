import { crops, links } from '../data/home'
import { LabelLink, Ruled } from './Craft'
import Logo from './Logo'

const title = [...'報價前，先看會不會賠']

/** 首屏：滿版田野插畫，貼紙標題（只有「賠」用橘紅）、七項商品依序彈出，下緣壓一塊木框看板。 */
export default function Hero() {
  return (
    <section id="top" className="linen relative">
      <div className="relative overflow-hidden pb-28 sm:pb-24">
        <img
          src="./assets/craft/hero-fields.webp"
          srcSet="./assets/craft/hero-fields-1536.webp 1536w, ./assets/craft/hero-fields.webp 2560w"
          sizes="(max-width: 639px) 900px, clamp(1100px, 100vw, 1600px)"
          alt="插畫：遠山下的田壟，戴斗笠的農民走在田間，一旁有大樹和小路"
          width={2560}
          height={784}
          className="absolute bottom-24 left-[62%] h-auto w-[900px] max-w-none -translate-x-[68%] sm:bottom-16 sm:left-1/2 sm:w-full sm:min-w-[1100px] sm:max-w-[1600px] sm:-translate-x-1/2 lg:left-[56%]"
        />
        <img src="./assets/craft/cloud.webp" alt="" className="anim-drift pointer-events-none absolute top-6 left-0 w-40 opacity-80 md:w-56" style={{ animationDuration: '80s' }} />
        {/* 下緣桌面：蔬果站在上面 */}
        <div className="linen absolute inset-x-0 bottom-0 h-40 sm:h-36" aria-hidden="true"><div className="shelf absolute inset-x-0 -top-2 h-5" /></div>

        <div className="relative mx-auto flex max-w-[1120px] flex-col items-center px-4 pt-10 sm:pt-14">
          <h1 className="sticker-text text-center text-[42px] leading-[1.25] tracking-[0.04em] sm:text-[60px] lg:text-[76px]" aria-label="報價前，先看會不會賠">
            <span aria-hidden="true">
              {title.map((c, i) => (
                <span key={i} className={c === '賠' ? 'text-[#c4532c]' : 'text-[#2f6330]'}>
                  {c}
                  {i === 3 && <br className="sm:hidden" />}
                </span>
              ))}
            </span>
          </h1>
          <div className="mt-5 rounded-xl bg-[#fffefa]/92 px-6 pt-2 pb-3 text-center">
            <Ruled className="sm:text-[19px]" lines={['選商品、填你的報價，', '馬上知道進貨漲到多少會賠錢。']} />
          </div>

          <ul className="mt-24 flex w-full items-end justify-center gap-1 sm:mt-28 sm:gap-3" aria-label="七項商品">
            {crops.map((c, i) => (
              <li key={c.id} className={`crop-pop w-[24%] sm:w-[13%] ${i > 3 ? 'hidden sm:block' : ''}`} style={{ animationDelay: `${0.5 + i * 0.3}s` }}>
                <div className="crop-sway" style={{ animationDelay: `${-i * 0.7}s`, animationDuration: `${2.4 + (i % 3) * 0.4}s` }}>
                  <img src={c.sticker} alt={c.name} width={268} height={268} className="h-auto w-full" />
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
