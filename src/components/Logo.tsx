/** 文字版 Logo。正式 Logo 檔（brand-board 上的彩色字標）切出後可直接換成 <img>。 */
export default function Logo({ inverse = false, stacked = false }: { inverse?: boolean; stacked?: boolean }) {
  const mark = (
    <svg width={stacked ? 44 : 40} height={stacked ? 44 : 40} viewBox="0 0 64 64" aria-hidden="true">
      <path d="M8 46c12-10 30-14 46-12" fill="none" stroke="#91B65C" strokeWidth="6" strokeLinecap="round" />
      <path d="M8 55c14-8 30-10 46-8" fill="none" stroke={inverse ? '#C6DC97' : '#46683C'} strokeWidth="6" strokeLinecap="round" />
      <path d="M32 37c-2-11 4-21 17-23-1 12-8 20-17 23z" fill="#91B65C" />
      <circle cx="19" cy="18" r="7" fill="#EBD078" />
    </svg>
  )
  if (stacked) {
    return (
      <span className="flex flex-col items-center gap-1">
        {mark}
        <span className="font-serif text-[20px] leading-none font-bold tracking-wider text-forest">蔬果小道</span>
      </span>
    )
  }
  return (
    <span className="flex items-center gap-2.5">
      {mark}
      <span className="flex flex-col leading-none">
        <span className={`font-serif text-[22px] font-bold tracking-wider ${inverse ? 'text-white' : 'text-forest'}`}>蔬果小道</span>
        <span className={`mt-1 text-[11px] font-medium tracking-[0.18em] ${inverse ? 'text-sprout' : 'text-field'}`}>AGRI-WIRE</span>
      </span>
    </span>
  )
}
