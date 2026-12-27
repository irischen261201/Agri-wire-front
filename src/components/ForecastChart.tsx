import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import type { ForecastWeek } from '../data/quote'

const DAY = 86_400_000
const time = (iso: string) => new Date(`${iso}T00:00:00`).getTime()
const md = (t: number) => `${new Date(t).getMonth() + 1}/${new Date(t).getDate()}`

const HEIGHT = 260
const PAD = { top: 24, right: 14, bottom: 26, left: 34 }
const spans = [
  { label: '3 個月', weeks: 13 },
  { label: '半年', weeks: 26 },
  { label: '1 年', weeks: 52 },
]

interface Point {
  t: number
  price: number
  low?: number
  high?: number
}

/** 刻度取 1、2、5 的倍數，約 4 格 */
function ticksTo(max: number) {
  const raw = max / 4
  const unit = 10 ** Math.floor(Math.log10(raw))
  const step = [1, 2, 5, 10].map((n) => n * unit).find((n) => n >= raw)!
  return Array.from({ length: Math.ceil(max / step) + 1 }, (_, i) => i * step)
}

const path = (points: [number, number][]) => points.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join('')

/** 像股價走勢圖：左邊是實際週均價，右邊是往外張開的預測範圍。 */
export default function ForecastChart({ name, history, forecast, now }: {
  name: string
  history: [string, number][]
  forecast: ForecastWeek[]
  now: Date
}) {
  const box = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(0)
  const [weeks, setWeeks] = useState(26)
  const [picked, setPicked] = useState<number | null>(null)

  useEffect(() => {
    const watcher = new ResizeObserver(([e]) => setWidth(e.contentRect.width))
    watcher.observe(box.current!)
    return () => watcher.disconnect()
  }, [])

  const actual: Point[] = history.slice(-weeks).map(([d, price]) => ({ t: time(d), price }))
  const ahead: Point[] = forecast.map((w) => ({ t: time(w.weekEnd), price: w.price, low: w.low, high: w.high }))
  const points = [...actual, ...ahead]
  const last = actual[actual.length - 1]
  const end = points[points.length - 1]

  const ticks = ticksTo(Math.max(...points.map((p) => p.high ?? p.price)))
  const [t0, t1, top] = [points[0].t, end.t, ticks[ticks.length - 1]]
  const x = (t: number) => PAD.left + ((t - t0) / (t1 - t0)) * (width - PAD.left - PAD.right)
  const y = (v: number) => HEIGHT - PAD.bottom - (v / top) * (HEIGHT - PAD.top - PAD.bottom)

  // 範圍從最後一筆實際價格張開
  const fan = [{ ...last, low: last.price, high: last.price }, ...ahead]
  const band = `${path([...fan.map((p) => [x(p.t), y(p.high!)] as [number, number]), ...[...fan].reverse().map((p) => [x(p.t), y(p.low!)] as [number, number])])}Z`

  const months: number[] = []
  for (let d = new Date(new Date(t0).getFullYear(), new Date(t0).getMonth() + 1, 1); d.getTime() <= t1; d = new Date(d.getFullYear(), d.getMonth() + 1, 1)) months.push(d.getTime())
  const every = Math.ceil(months.length / Math.max(1, Math.floor((width - PAD.left) / 46)))

  const today = now.getTime()
  const at = Math.min(picked ?? points.length - 1, points.length - 1)
  const shown = points[at]

  const pick = (e: PointerEvent<SVGSVGElement>) => {
    const px = e.clientX - e.currentTarget.getBoundingClientRect().left
    let best = 0
    points.forEach((p, i) => { if (Math.abs(x(p.t) - px) < Math.abs(x(points[best].t) - px)) best = i })
    setPicked(best)
  }
  const move = (e: KeyboardEvent) => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key]
    if (!step) return
    e.preventDefault()
    setPicked(Math.min(points.length - 1, Math.max(0, at + step)))
  }

  return (
    <div className="mt-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <p className="min-h-[52px]" aria-live="polite">
          <span className="block text-[13px] text-ink-soft">
            {md(shown.t - 6 * DAY)}–{md(shown.t)}　{shown.low === undefined ? '實際週均價' : '預測範圍'}
          </span>
          <b className="text-[22px]">
            {shown.low === undefined ? shown.price.toFixed(1) : `${Math.round(shown.low)}–${Math.round(shown.high!)}`}
          </b>
          <span className="ml-1 text-[13px] text-ink-soft">
            元/公斤{shown.low !== undefined && `，參考價 ${Math.round(shown.price)}`}
          </span>
        </p>
        <div className="flex gap-1" role="group" aria-label="過去行情顯示多久">
          {spans.map((s) => (
            <button key={s.weeks} type="button" aria-pressed={weeks === s.weeks} onClick={() => { setWeeks(s.weeks); setPicked(null) }}
              className={`min-h-10 rounded-full px-3 text-[14px] ${weeks === s.weeks ? 'bg-forest font-bold text-white' : 'border border-ink/15 text-ink-soft'}`}>
              {s.label}
            </button>
          ))}
        </div>
      </div>

      <div ref={box} className="mt-1" style={{ height: HEIGHT }}>
        {width > 0 && (
          <svg width={width} height={HEIGHT} tabIndex={0} role="img" className="block touch-pan-y select-none"
            aria-label={`${name}批發週均價走勢。最新實際價 ${last.price} 元，${md(end.t)} 那週預測範圍 ${Math.round(end.low!)} 到 ${Math.round(end.high!)} 元。按左右鍵看每一週。`}
            onPointerMove={pick} onPointerDown={pick} onPointerLeave={(e) => { if (e.pointerType === 'mouse') setPicked(null) }} onKeyDown={move}>
            <g className="fill-ink-soft text-[12px]">
              {ticks.map((v) => (
                <g key={v}>
                  <line x1={PAD.left} x2={width - PAD.right} y1={y(v)} y2={y(v)} className={v ? 'stroke-ink/10' : 'stroke-ink/30'} />
                  <text x={PAD.left - 6} y={y(v) + 4} textAnchor="end">{v}</text>
                </g>
              ))}
              {months.map((t, i) => i % every === 0 && x(t) < width - 24 && (
                <text key={t} x={x(t)} y={HEIGHT - 8} textAnchor="middle">{new Date(t).getMonth() + 1} 月</text>
              ))}
            </g>

            <path d={band} className="fill-field/40" />
            <path d={path(fan.map((p) => [x(p.t), y(p.price)]))} className="fill-none stroke-forest" strokeWidth="2" strokeDasharray="5 4" />
            <path d={path(actual.map((p) => [x(p.t), y(p.price)]))} className="fill-none stroke-forest" strokeWidth="2" strokeLinejoin="round" />

            {today > last.t && today < t1 && (
              <g>
                <line x1={x(today)} x2={x(today)} y1={PAD.top - 4} y2={y(0)} className="stroke-ink-soft" strokeDasharray="2 3" />
                <text x={x(today)} y={PAD.top - 10} textAnchor="middle" className="fill-ink text-[12px] font-bold">今天</text>
              </g>
            )}

            {picked !== null && <line x1={x(shown.t)} x2={x(shown.t)} y1={PAD.top} y2={y(0)} className="stroke-ink/50" />}
            <circle cx={x(shown.t)} cy={y(shown.price)} r="5" className="fill-forest stroke-white" strokeWidth="2" />
          </svg>
        )}
      </div>

      <ul className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-ink-soft">
        <li className="flex items-center gap-1.5"><svg width="20" height="8" aria-hidden="true"><path d="M0 4H20" className="stroke-forest" strokeWidth="2" /></svg>實際週均價（到 {md(last.t)}）</li>
        <li className="flex items-center gap-1.5"><svg width="20" height="8" aria-hidden="true"><path d="M0 4H20" className="stroke-forest" strokeWidth="2" strokeDasharray="5 4" /></svg>參考價</li>
        <li className="flex items-center gap-1.5"><span className="h-3 w-5 rounded-sm bg-field/40" aria-hidden="true" />可能範圍（10 次約 8 次）</li>
      </ul>
    </div>
  )
}
