import { useEffect, type CSSProperties, type ReactNode } from 'react'

/** 手作風元件：緞帶標題、對話框、標籤按鈕、橫線紙文字。樣式在 src/craft.css。 */

/** 捲到畫面內時加上 data-in，讓帶 data-reveal 的元素播放一次進場動畫。 */
export function useReveal() {
  useEffect(() => {
    const seen = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue
          e.target.setAttribute('data-in', '')
          seen.unobserve(e.target)
        }
      },
      { rootMargin: '0px 0px -12% 0px' },
    )
    document.querySelectorAll('[data-reveal]').forEach((el) => seen.observe(el))
    return () => seen.disconnect()
  }, [])
}

const asset = (name: string) => `url("${new URL(`./assets/craft/${name}`, document.baseURI).href}")`

/** 素材網址交給 craft.css 使用；以網頁位置為準，放在子路徑也找得到。 */
export const craftVars = {
  '--linen': asset('linen.webp'),
  '--felt-img': asset('felt.webp'),
  '--header-edge': asset('header-edge.webp'),
  '--stitch-v': asset('stitch-v.svg'),
  '--stitch-frame': asset('stitch-frame.svg'),
  '--shelf': asset('shelf.webp'),
  '--board': asset('board.webp'),
  '--ribbon': asset('ribbon.webp'),
  '--ribbon-tail': asset('ribbon-tail.webp'),
  '--stamp': asset('stamp.webp'),
  '--dots': asset('dots.svg'),
  '--dots-frame': asset('dots-frame.svg'),
  '--dots-round': asset('dots-frame-round.svg'),
  '--bubble-tail': asset('bubble-tail.svg'),
} as CSSProperties

/** 標題的貼紙白邊：外擴後取中線，轉角保持圓滑，再加一層淡影。整頁放一次即可。 */
export function StickerFilter() {
  return (
    <svg width="0" height="0" className="absolute" aria-hidden="true">
      <filter id="sticker-outline" x="-5%" y="-15%" width="110%" height="135%" colorInterpolationFilters="sRGB">
        <feMorphology in="SourceAlpha" operator="dilate" radius="4" result="wide" />
        <feGaussianBlur in="wide" stdDeviation="3" />
        <feComponentTransfer result="edge"><feFuncA type="linear" slope="7" intercept="-1.6" /></feComponentTransfer>
        <feFlood floodColor="#fffefa" />
        <feComposite in2="edge" operator="in" result="white" />
        <feDropShadow in="white" dx="0" dy="3" stdDeviation="3" floodColor="#30382a" floodOpacity="0.35" result="base" />
        <feMerge><feMergeNode in="base" /><feMergeNode in="SourceGraphic" /></feMerge>
      </filter>
    </svg>
  )
}

/** 小節標題：車縫緞帶，進場時由中間往兩側展開。 */
export function Ribbon({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <div id={id} data-reveal className="ribbon">
      <h2>{children}</h2>
    </div>
  )
}

/** late：晚幾秒彈出，讓並排的幾個依序出現。 */
export function Bubble({ children, late = 0 }: { children: ReactNode; late?: number }) {
  return <p data-reveal className="bubble" style={{ '--late': `${late}s` } as CSSProperties}>{children}</p>
}

export function LabelLink({ href, children, big = false }: { href: string; children: ReactNode; big?: boolean }) {
  return <a href={href} className={big ? 'label-link label-link-big' : 'label-link'}>{children}</a>
}

/** 每行一條點線的橫線紙，文字由左往右逐行出現。 */
export function Ruled({ lines, className = '', late = 0 }: { lines: string[]; className?: string; late?: number }) {
  return (
    <p data-reveal className={`ruled ${className}`}>
      {lines.map((l, i) => (
        <span key={l} style={{ transitionDelay: `${late + i * 0.2}s` }}>{l}</span>
      ))}
    </p>
  )
}
