import type { Trend } from '../data/outlook'

/** 和台股一樣：紅漲、綠跌。圖示和文字一定要跟著，不能只靠顏色。path 畫在 24×24 的格子上。 */
export const signals: Record<Trend, { path: string; label: string; solid: string }> = {
  up: { path: 'M3 17l6-6 4 4 8-8M15 7h6v6', label: '行情偏漲', solid: 'bg-[#c62f2f] text-white' },
  down: { path: 'M3 7l6 6 4-4 8 8M15 17h6v-6', label: '行情偏跌', solid: 'bg-[#1f7a3d] text-white' },
  unknown: { path: 'M8 20V4M4 8l4-4 4 4M16 4v16M12 16l4 4 4-4', label: '漲跌趨勢不明', solid: 'bg-[#66706a] text-white' },
}

/** 燈號圖示：上升折線、下降折線、一上一下兩個箭頭。顏色跟著文字色。 */
export function SignalIcon({ trend, className }: { trend: Trend; className: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.75" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d={signals[trend].path} />
    </svg>
  )
}

/** 小標籤：圖示加文字 */
export function SignalTag({ trend, label = signals[trend].label }: { trend: Trend; label?: string }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[13px] font-bold whitespace-nowrap ${trend === 'unknown' ? 'bg-ink/8 text-ink-soft' : signals[trend].solid}`}>
      <SignalIcon trend={trend} className="h-3.5 w-3.5" />{label}
    </span>
  )
}

/** AI 判讀的大燈號：一眼看出方向，旁邊寫原因 */
export function SignalLight({ trend, why }: { trend: Trend; why: string }) {
  return (
    <div className="flex items-center gap-3">
      <span aria-hidden="true" className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-full ${signals[trend].solid}`}><SignalIcon trend={trend} className="h-8 w-8" /></span>
      <div className="min-w-0">
        <p className="text-[20px] leading-tight font-bold">{signals[trend].label}</p>
        <p className="mt-1 text-[15px] leading-relaxed">{why}</p>
      </div>
    </div>
  )
}
