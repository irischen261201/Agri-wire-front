import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'

export interface Series {
  name: string
  color: string
  type: 'line' | 'bar'
  /** 沒有資料是 null，畫面留空，不畫成 0 */
  values: (number | null)[]
}

const HEIGHT = 240
const PAD = { top: 22, right: 12, bottom: 26, left: 46 }

/** 刻度取 1、2、5 的倍數，約 4 格 */
export function ticksTo(max: number) {
  const raw = Math.max(max, 1e-9) / 4
  const unit = 10 ** Math.floor(Math.log10(raw))
  const step = [1, 2, 5, 10].map((n) => n * unit).find((n) => n >= raw)!
  return Array.from({ length: Math.ceil(max / step) + 1 }, (_, i) => i * step)
}

/** 寬度跟著容器變的圖都用這個量 */
export function useWidth() {
  const box = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(0)
  useEffect(() => {
    const watcher = new ResizeObserver(([e]) => setWidth(e.contentRect.width))
    watcher.observe(box.current!)
    return () => watcher.disconnect()
  }, [])
  return { box, width }
}

/** 線圖或長條圖。上方顯示選到那一點的數字，滑過、點選或按左右鍵都可以換。 */
export default function Chart({ title, unit, labels, full = labels, series, mark, format = (n) => n.toFixed(1), start, connect = false }: {
  title: string
  unit: string
  /** 橫軸短標籤；空字串就不寫 */
  labels: string[]
  /** 選到時顯示的完整標籤 */
  full?: string[]
  series: Series[]
  /** 直線標記，例如颱風警報日 */
  mark?: { at: number; label: string }
  format?: (n: number) => string
  /** 一開始選哪一點；不填就選最後一個有資料的 */
  start?: number
  /** 空值前後要不要連起來；每日行情遇到休市時用 */
  connect?: boolean
}) {
  const { box, width } = useWidth()
  const [picked, setPicked] = useState<number | null>(null)
  const count = labels.length
  const lastFilled = Math.max(0, ...labels.map((_, i) => (series.some((s) => s.values[i] != null) ? i : 0)))
  const at = Math.min(picked ?? start ?? lastFilled, count - 1)

  const ticks = ticksTo(Math.max(1e-9, ...series.flatMap((s) => s.values.map((v) => v ?? 0))))
  const top = ticks[ticks.length - 1]
  const slot = (width - PAD.left - PAD.right) / count
  const x = (i: number) => PAD.left + slot * (i + 0.5)
  const y = (v: number) => HEIGHT - PAD.bottom - (v / top) * (HEIGHT - PAD.top - PAD.bottom)
  const bars = series.filter((s) => s.type === 'bar')
  const barWidth = Math.min(24, (slot * 0.76 - 2 * (bars.length - 1)) / Math.max(1, bars.length))

  const line = (values: (number | null)[]) => {
    let path = ''
    values.forEach((v, i) => { if (v !== null) path += `${path && (connect || values[i - 1] !== null) ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}` })
    return path
  }
  const pick = (e: PointerEvent<SVGSVGElement>) =>
    setPicked(Math.min(count - 1, Math.max(0, Math.floor((e.clientX - e.currentTarget.getBoundingClientRect().left - PAD.left) / slot))))
  const move = (e: KeyboardEvent) => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key]
    if (!step) return
    e.preventDefault()
    setPicked(Math.min(count - 1, Math.max(0, at + step)))
  }
  // 標籤太擠時跳著寫
  const written = labels.map((l, i) => ({ l, i })).filter((t) => t.l)
  const every = Math.ceil(written.length / Math.max(1, Math.floor((width - PAD.left) / 48)))

  return (
    <figure>
      <figcaption className="text-[16px] font-bold">{title}<span className="ml-2 text-[13px] font-normal text-ink-soft">{unit}</span></figcaption>
      <p className="mt-1 flex min-h-6 flex-wrap items-center gap-x-4 text-[14px]" aria-live="polite">
        <span className="text-ink-soft">{full[at]}</span>
        {series.map((s) => (
          <span key={s.name} className="inline-flex items-center gap-1.5">
            <span className={s.type === 'bar' ? 'h-3 w-3 rounded-sm' : 'h-0.5 w-4'} style={{ background: s.color }} aria-hidden="true" />
            <span className="text-ink-soft">{s.name}</span>
            <b>{s.values[at] === null || s.values[at] === undefined ? '沒有資料' : format(s.values[at])}</b>
          </span>
        ))}
      </p>
      <div ref={box} style={{ height: HEIGHT }}>
        {width > 0 && (
          <svg width={width} height={HEIGHT} tabIndex={0} role="img" aria-label={`${title}，單位${unit}。按左右鍵看每一點。`} className="block touch-pan-y select-none"
            onPointerMove={pick} onPointerDown={pick} onPointerLeave={(e) => { if (e.pointerType === 'mouse') setPicked(null) }} onKeyDown={move}>
            <g className="fill-ink-soft text-[12px]">
              {ticks.map((v) => (
                <g key={v}>
                  <line x1={PAD.left} x2={width - PAD.right} y1={y(v)} y2={y(v)} className={v ? 'stroke-ink/10' : 'stroke-ink/30'} />
                  <text x={PAD.left - 6} y={y(v) + 4} textAnchor="end">{v.toLocaleString('zh-TW')}</text>
                </g>
              ))}
              {written.filter((_, n) => n % every === 0).map(({ l, i }) => <text key={i} x={x(i)} y={HEIGHT - 8} textAnchor="middle">{l}</text>)}
            </g>
            <rect x={x(at) - slot / 2} y={PAD.top} width={slot} height={HEIGHT - PAD.top - PAD.bottom} className="fill-ink/5" />
            {bars.map((s, b) => s.values.map((v, i) => v !== null && v > 0 && (
              <path key={`${s.name}${i}`} fill={s.color} d={(() => {
                const left = x(i) - (barWidth * bars.length + 2 * (bars.length - 1)) / 2 + b * (barWidth + 2)
                const r = Math.min(4, barWidth / 2, y(0) - y(v))
                return `M${left} ${y(0)}V${y(v) + r}Q${left} ${y(v)} ${left + r} ${y(v)}H${left + barWidth - r}Q${left + barWidth} ${y(v)} ${left + barWidth} ${y(v) + r}V${y(0)}Z`
              })()} />
            )))}
            {series.filter((s) => s.type === 'line').map((s) => (
              <g key={s.name}>
                <path d={line(s.values)} fill="none" stroke={s.color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
                {s.values[at] != null && <circle cx={x(at)} cy={y(s.values[at])} r="4.5" fill={s.color} stroke="#fff" strokeWidth="2" />}
              </g>
            ))}
            {mark && (
              <g>
                <line x1={x(mark.at)} x2={x(mark.at)} y1={PAD.top - 4} y2={y(0)} className="stroke-ink" strokeDasharray="3 3" />
                <text x={Math.min(width - 50, Math.max(60, x(mark.at)))} y={PAD.top - 9} textAnchor="middle" className="fill-ink text-[12px] font-bold">{mark.label}</text>
              </g>
            )}
          </svg>
        )}
      </div>
    </figure>
  )
}
