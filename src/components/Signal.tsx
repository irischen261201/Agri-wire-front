import type { Trend } from '../data/outlook'

/** 和台股一樣：紅漲、綠跌。箭頭和文字一定要跟著，不能只靠顏色。 */
export const signals: Record<Trend, { mark: string; label: string; solid: string }> = {
  up: { mark: '▲', label: '行情偏漲', solid: 'bg-[#c62f2f] text-white' },
  down: { mark: '▼', label: '行情偏跌', solid: 'bg-[#1f7a3d] text-white' },
  unknown: { mark: '－', label: '漲跌趨勢不明', solid: 'bg-[#66706a] text-white' },
}

/** 小標籤：箭頭加文字 */
export function SignalTag({ trend, label = signals[trend].label }: { trend: Trend; label?: string }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[13px] font-bold whitespace-nowrap ${trend === 'unknown' ? 'bg-ink/8 text-ink-soft' : signals[trend].solid}`}>
      <span aria-hidden="true" className="text-[11px]">{signals[trend].mark}</span>{label}
    </span>
  )
}

/** AI 判讀的大燈號：一眼看出方向，旁邊寫原因 */
export function SignalLight({ trend, why }: { trend: Trend; why: string }) {
  return (
    <div className="flex items-center gap-3">
      <span aria-hidden="true" className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-full text-[24px] ${signals[trend].solid}`}>{signals[trend].mark}</span>
      <div className="min-w-0">
        <p className="text-[20px] leading-tight font-bold">{signals[trend].label}</p>
        <p className="mt-1 text-[15px] leading-relaxed">{why}</p>
      </div>
    </div>
  )
}
