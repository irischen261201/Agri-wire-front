const wash = './assets/web/wash-green.webp'

/** 有插畫時：淡暈染底＋單品插畫；沒有時：水彩暈染底＋首字。 */
export default function CropBadge({ name, size = 56, image }: { name: string; size?: number; image?: string }) {
  if (image) {
    return (
      <span className="relative inline-flex shrink-0 items-center justify-center" style={{ width: size, height: size }} aria-hidden="true">
        <img src={wash} alt="" className="absolute inset-0 h-full w-full scale-110 object-contain opacity-40" />
        <img src={image} alt="" width={240} height={240} loading="lazy" className="relative h-full w-full object-contain" />
      </span>
    )
  }
  return (
    <span className="relative inline-flex shrink-0 items-center justify-center" style={{ width: size, height: size }} aria-hidden="true">
      <img src={wash} alt="" className="absolute inset-0 h-full w-full scale-125 object-contain" />
      <span className="relative font-serif text-xl font-bold text-ink">{name.slice(0, 1)}</span>
    </span>
  )
}
