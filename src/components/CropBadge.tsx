import type { Tone } from '../data/home'

const wash: Record<Tone, string> = {
  green: './assets/web/wash-green.webp',
  yellow: './assets/web/wash-yellow.webp',
  orange: './assets/web/wash-orange.webp',
  blue: './assets/web/wash-blue.webp',
}

/** 有插畫時：淡暈染底＋單品插畫；沒有時：水彩暈染底＋首字。 */
export default function CropBadge({ name, tone, size = 56, image }: { name: string; tone: Tone; size?: number; image?: string }) {
  if (image) {
    return (
      <span className="relative inline-flex shrink-0 items-center justify-center" style={{ width: size, height: size }} aria-hidden="true">
        <img src={wash[tone]} alt="" className="absolute inset-0 h-full w-full scale-110 object-contain opacity-40" />
        <img src={image} alt="" width={240} height={240} loading="lazy" className="relative h-full w-full object-contain" />
      </span>
    )
  }
  return (
    <span className="relative inline-flex shrink-0 items-center justify-center" style={{ width: size, height: size }} aria-hidden="true">
      <img src={wash[tone]} alt="" className="absolute inset-0 h-full w-full scale-125 object-contain" />
      <span className="relative font-serif text-xl font-bold text-ink">{name.slice(0, 1)}</span>
    </span>
  )
}
