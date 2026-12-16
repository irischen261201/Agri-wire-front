import { useMemo, useState } from 'react'
import { crops, regions, type RegionId } from '../data/home'
import CropBadge from './CropBadge'

// 臺灣海岸線簡化點（經緯度換算到 200×300 viewBox），用 Catmull-Rom 轉成圓滑曲線，像手繪。
const coast: [number, number][] = [
  [148, 4], [170, 14], [189, 29], [173, 42], [176, 64], [168, 88], [154, 116], [140, 160], [124, 196],
  [112, 221], [90, 255], [86, 293], [74, 290], [62, 252], [46, 244], [33, 232], [22, 214], [18, 199],
  [22, 168], [22, 140], [36, 121], [54, 92], [76, 64], [92, 45], [108, 26], [137, 14],
]

function smoothClosedPath(pts: [number, number][]): string {
  const n = pts.length
  let d = `M${pts[0][0]} ${pts[0][1]}`
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n]
    const p1 = pts[i]
    const p2 = pts[(i + 1) % n]
    const p3 = pts[(i + 2) % n]
    const c1x = p1[0] + (p2[0] - p0[0]) / 6
    const c1y = p1[1] + (p2[1] - p0[1]) / 6
    const c2x = p2[0] - (p3[0] - p1[0]) / 6
    const c2y = p2[1] - (p3[1] - p1[1]) / 6
    d += ` C${c1x.toFixed(1)} ${c1y.toFixed(1)} ${c2x.toFixed(1)} ${c2y.toFixed(1)} ${p2[0]} ${p2[1]}`
  }
  return d + 'Z'
}

export default function ProduceMap() {
  const [region, setRegion] = useState<RegionId | null>(null)
  const [hoverCrop, setHoverCrop] = useState<string | null>(null)
  const outline = useMemo(() => smoothClosedPath(coast), [])

  const litRegions = new Set<RegionId>(
    hoverCrop ? crops.find((c) => c.id === hoverCrop)?.regions ?? [] : region ? [region] : [],
  )
  const activeRegion = regions.find((r) => r.id === region)

  return (
    <section id="map" className="bg-white pt-10 pb-20 md:pb-24">
      <div className="mx-auto flex max-w-7xl flex-col gap-10 px-5 md:px-10">
        <div className="flex flex-col items-center gap-2 text-center">
          <p className="text-[13px] font-medium tracking-[0.22em] text-field">PRODUCE MAP</p>
          <h2 className="font-serif text-[32px] font-bold md:text-[36px]">產地地圖</h2>
          <p className="text-ink-soft">七項商品，各自追蹤最關鍵的上游訊號</p>
        </div>

        <div className="grid items-start gap-8 lg:grid-cols-[minmax(280px,4fr)_8fr] lg:gap-12">
          {/* 地圖 */}
          <div className="relative mx-auto w-full max-w-sm rounded-[28px] bg-paper p-6 lg:sticky lg:top-24">
            <svg viewBox="0 0 200 300" className="relative w-full" role="img" aria-label="臺灣手繪地圖，標出甘藍、大白菜、花椰菜、青蔥、柳橙的主要產區，以及進口商品">
              <path d={outline} fill="#C6DC97" fillOpacity="0.55" stroke="#46683C" strokeWidth="2" strokeLinejoin="round" />
              <path d={outline} fill="none" stroke="#91B65C" strokeWidth="1" strokeDasharray="3 5" transform="translate(2 2)" opacity="0.7" />
              {/* 中央山脈示意 */}
              <path d="M150 60 Q135 110 118 160 T96 236" fill="none" stroke="#8DA9C3" strokeWidth="3" strokeLinecap="round" opacity="0.6" />
              {/* 進口船 */}
              <path d="M4 238 h22 l-4 7 h-14 z M14 238 v-12 l7 8 h-7" fill="none" stroke="#46683C" strokeWidth="1.6" strokeLinejoin="round" />
              {regions.map((r) => {
                const lit = litRegions.has(r.id)
                return (
                  <g key={r.id}>
                    {lit && <circle cx={r.x} cy={r.y} r="13" fill="#EBD078" opacity="0.7" />}
                    {r.id !== 'import' && <circle cx={r.x} cy={r.y} r={lit ? 6.5 : 5} fill={lit ? '#CC705B' : '#46683C'} stroke="#fff" strokeWidth="1.5" />}
                  </g>
                )
              })}
            </svg>

            <div className="relative mt-4 flex flex-wrap justify-center gap-2" role="group" aria-label="選擇產區">
              {regions.map((r) => {
                const pressed = region === r.id
                return (
                  <button
                    key={r.id}
                    type="button"
                    aria-pressed={pressed}
                    onClick={() => setRegion(pressed ? null : r.id)}
                    className={`min-h-11 rounded-full border-2 px-4 text-sm font-medium transition ${
                      pressed ? 'border-forest bg-forest text-white' : 'border-forest/30 bg-white text-ink hover:border-forest'
                    }`}
                  >
                    {r.name}
                  </button>
                )
              })}
            </div>
            <p className="relative mt-3 text-center text-[13px] text-ink-soft" aria-live="polite">
              {activeRegion ? `${activeRegion.name}：${activeRegion.detail}` : '點產區，看看那裡種什麼'}
            </p>
          </div>

          {/* 商品卡 */}
          <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {crops.map((c) => {
              const dim = region !== null && !c.regions.includes(region)
              return (
                <li key={c.id}>
                  <a
                    href={`/login?next=/dashboard/${c.id}`}
                    onMouseEnter={() => setHoverCrop(c.id)}
                    onMouseLeave={() => setHoverCrop(null)}
                    onFocus={() => setHoverCrop(c.id)}
                    onBlur={() => setHoverCrop(null)}
                    className={`group flex h-full flex-col gap-3 rounded-[22px] border-2 bg-paper/60 p-5 transition hover:-translate-y-0.5 hover:border-field hover:bg-white hover:shadow-[0_12px_30px_-18px_rgba(48,69,56,0.5)] ${
                      dim ? 'border-transparent opacity-45' : 'border-sprout/70'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <CropBadge name={c.name} tone={c.tone} />
                      <div className="flex flex-col">
                        <span className="text-lg font-bold text-ink">{c.name}</span>
                        <span className="text-[13px] text-ink-soft">{c.origin}</span>
                      </div>
                    </div>
                    <p className="text-sm text-ink">
                      <span className="mr-1 rounded bg-sprout/50 px-1.5 py-0.5 text-[12px] font-medium text-forest">追蹤</span>
                      {c.track}
                    </p>
                    {c.note && <p className="text-[12px] text-ink-soft">※ {c.note}</p>}
                    <p className="mt-auto flex items-center justify-between border-t border-dashed border-ink/15 pt-3 text-[13px] text-ink-soft">
                      <span>[日期]・[最新一則情報標題]</span>
                      <span className="text-forest transition group-hover:translate-x-1" aria-hidden="true">→</span>
                    </p>
                  </a>
                </li>
              )
            })}
          </ul>
        </div>
      </div>
    </section>
  )
}
