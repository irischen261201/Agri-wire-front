import { useEffect, type ReactNode } from 'react'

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

/** 讓布料、木板邊緣略為不規則的濾鏡，整頁放一次即可。 */
export function RoughEdge() {
  return (
    <svg width="0" height="0" className="absolute" aria-hidden="true">
      <filter id="rough-edge" x="-5%" y="-20%" width="110%" height="140%">
        <feTurbulence type="fractalNoise" baseFrequency="0.02" numOctaves="2" seed="7" />
        <feDisplacementMap in="SourceGraphic" scale="4" xChannelSelector="R" yChannelSelector="G" />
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

export function Bubble({ children }: { children: ReactNode }) {
  return <p data-reveal className="bubble">{children}</p>
}

export function LabelLink({ href, children, big = false }: { href: string; children: ReactNode; big?: boolean }) {
  return <a href={href} className={big ? 'label-link label-link-big' : 'label-link'}>{children}</a>
}

/** 每行一條點線的橫線紙，文字由左往右逐行出現。 */
export function Ruled({ lines, className = '' }: { lines: string[]; className?: string }) {
  return (
    <p data-reveal className={`ruled ${className}`}>
      {lines.map((l, i) => (
        <span key={l} style={{ transitionDelay: `${i * 0.2}s` }}>{l}</span>
      ))}
    </p>
  )
}
