import type { Tone } from '../data/home'

const wash: Record<Tone, string> = {
  green: '/assets/web/wash-green.webp',
  yellow: '/assets/web/wash-yellow.webp',
  orange: '/assets/web/wash-orange.webp',
  blue: '/assets/web/wash-blue.webp',
}

/** 水彩暈染底＋商品首字。各商品插畫完成後可換成 <img>。 */
export default function CropBadge({ name, tone, size = 56 }: { name: string; tone: Tone; size?: number }) {
  return (
    <span className="relative inline-flex shrink-0 items-center justify-center" style={{ width: size, height: size }} aria-hidden="true">
      <img src={wash[tone]} alt="" className="absolute inset-0 h-full w-full scale-125 object-contain" />
      <span className="relative font-serif text-xl font-bold text-ink">{name.slice(0, 1)}</span>
    </span>
  )
}
