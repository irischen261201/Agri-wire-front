import { useState } from 'react'
import { slash, useApi, type FeedCard } from '../data/api'
import { crops, regions, type RegionId } from '../data/home'
import { countyShapes, mapSize } from '../data/taiwanMap'
import CropBadge from './CropBadge'
import { Ribbon, after } from './Craft'

export default function ProduceMap() {
  const [region, setRegion] = useState<RegionId | null>(null)
  const [hoverCrop, setHoverCrop] = useState<string | null>(null)

  // 每項商品最新的一則情報；沒有情報或讀不到時，卡片只留儀表板的連結
  const { reply } = useApi<FeedCard[]>('/intelligence/feed')
  const latest = (slug: string) =>
    reply?.data.filter((n) => n.product === slug).reduce<FeedCard | null>((a, b) => (a && a.observed >= b.observed ? a : b), null)

  const litRegions = new Set<RegionId>(
    hoverCrop ? crops.find((c) => c.id === hoverCrop)?.regions ?? [] : region ? [region] : [],
  )
  const activeRegion = regions.find((r) => r.id === region)

  return (
    <section className="grid-paper py-20">
      <Ribbon id="map">七項商品產地</Ribbon>
      <p className="mt-10 px-4 text-center text-[18px] text-forest">每項商品各自追蹤最關鍵的上游訊號</p>
      <div className="mx-auto mt-10 max-w-[1120px] px-4 sm:px-6">
        <div className="grid items-start gap-6 lg:grid-cols-[5fr_7fr]">
          {/* 地圖 */}
          <div className="relative mx-auto w-full max-w-md board p-7 lg:sticky lg:top-28">
            <svg viewBox={`0 0 ${mapSize.width} ${mapSize.height}`} className="relative w-full" role="img" aria-label="臺灣地圖，標出宜蘭、南投、彰化、雲林四個產區，以及進口商品">
              <image href="./assets/craft/taiwan-map.webp" {...mapSize} />
              <image href="./assets/craft/tone-reason-04-ship.webp" x="10" y="1096" width="260" height="195" />
              {regions.map((r) => {
                const lit = litRegions.has(r.id)
                const width = r.name.length * 46 + 44
                return (
                  <g key={r.id} className={`county ${lit ? 'county-lit' : ''}`} onClick={() => setRegion(region === r.id ? null : r.id)}>
                    {countyShapes[r.id] && <path d={countyShapes[r.id]} />}
                    <g transform={`translate(${r.x} ${r.y})`}>
                      <rect x={-width / 2} y="-34" width={width} height="68" rx="12" />
                      <text y="16" textAnchor="middle" fontSize="46">{r.name}</text>
                    </g>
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
            <p className="relative mt-3 text-center text-[15px] text-ink-soft" aria-live="polite">
              {activeRegion ? `${activeRegion.name}：${activeRegion.detail}` : '點產區，看看那裡種什麼'}
            </p>
          </div>

          {/* 商品卡 */}
          <ul className="grid gap-4 sm:grid-cols-2">
            {crops.map((c, i) => {
              const news = latest(c.id)
              const dim = region !== null && !c.regions.includes(region)
              return (
                <li key={c.id} data-reveal>
                  <a
                    href={`#product/${c.id}`}
                    onMouseEnter={() => setHoverCrop(c.id)}
                    onMouseLeave={() => setHoverCrop(null)}
                    onFocus={() => setHoverCrop(c.id)}
                    onBlur={() => setHoverCrop(null)}
                    className={`group flex h-full flex-col gap-3 p-4 transition hover:-translate-y-0.5 hover:shadow-[0_12px_30px_-18px_rgba(48,69,56,0.5)] ${
                      dim ? 'bg-[#fffefa]/60 opacity-45' : 'dotted-card'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="drop flex" style={after((i % 2) * 0.1)}><CropBadge name={c.name} image={c.image} size={64} /></span>
                      <div className="wipe flex flex-col" style={after(0.2 + (i % 2) * 0.1)}>
                        <span className="text-[21px] text-forest">{c.name}</span>
                        <span className="text-[15px] text-ink-soft [word-break:keep-all]">{c.origin}</span>
                      </div>
                    </div>
                    <p className="text-[16px] text-ink">
                      <span className="mr-1 rounded bg-sprout/50 px-1.5 py-0.5 text-[14px] font-medium text-forest">追蹤</span>
                      {c.track}
                    </p>
                    {c.note && <p className="text-[14px] text-ink-soft">※ {c.note}</p>}
                    <p className="mt-auto flex items-center justify-between gap-3 border-t border-dashed border-ink/15 pt-3 text-[15px] text-ink-soft">
                      <span>{news ? `${slash(news.observed)}・${news.title}` : `看${c.name}儀表板`}</span>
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
