import { useState } from 'react'
import Chart from '../components/Chart'
import { Card, Loading, NeedLogin, Page, Source, Tabs } from '../components/Parts'
import { SignalLight } from '../components/Signal'
import PriceForecast from '../components/PriceForecast'
import { int, slash, slugList, slugs, useApi, type Slug, type WeekPrice } from '../data/api'
import { signalOf, type ForecastWeek } from '../data/quote'

// 三色在白底上通過色盲與對比檢查，順序不要換
const COLORS = ['#3a6b2a', '#d07a3e', '#3f7fbf']
const th = 'py-2 pr-3 text-left text-[13px] font-medium whitespace-nowrap text-ink-soft'
const td = 'border-t border-ink/10 py-2 pr-3 text-[15px] whitespace-nowrap'

interface Market {
  main: 'domestic' | 'import'
  months: { month: string; domestic: number | null; import: number | null }[]
  codes: { code: string; name: string; role: string; benchmark: boolean; price: number; kg: number }[]
}
const roles: Record<string, string> = { domestic_member: '國產', import_line: '進口', separate: '另列，不計入合計' }

function MarketTab({ slug }: { slug: Slug }) {
  const market = useApi<Market>(`/market/prices?product=${slug}`)
  const ahead = useApi<{ history: WeekPrice[]; weeks: ForecastWeek[] }>(`/market/forecast?product=${slug}`)
  const [now] = useState(() => new Date())
  if (!market.reply) return <Loading error={market.error} retry={market.reload} />
  const { main, months, codes } = market.reply.data
  const price = new Map(months.map((m) => [m.month, m]))
  const years = ['2026', '2025', '2024']
  const every = Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, '0'))
  const recent = months.slice(-24)
  const has = (key: 'domestic' | 'import') => recent.some((m) => m[key] !== null)

  return (
    <div className="flex flex-col gap-4">
      {ahead.reply ? (
        <div className="-mt-4">
          <PriceForecast name={slugs[slug].name} history={ahead.reply.data.history.map((w) => [w.weekEnd, w.price])} forecast={ahead.reply.data.weeks} now={now} source={main === 'import' ? '（進口貨）' : ''} />
        </div>
      ) : <Loading error={ahead.error} retry={ahead.reload} />}
      <Card>
        <Chart title="同一個月，三年比一比" unit="元/公斤" labels={every.map((m) => `${+m} 月`)}
          series={years.map((y, i) => ({ name: `${y} 年`, color: COLORS[i], type: 'line', values: every.map((m) => price.get(`${y}-${m}`)?.[main] ?? null) }))} start={10} />
        <Source meta={{ ...market.reply.meta, note: `每月加權批發均價，${main === 'import' ? '進口貨' : '國產合計'}。2026 年 12 月還沒有資料。` }} />
      </Card>
      {has('domestic') && has('import') && (
        <Card>
          <Chart title="國產和進口的批發價" unit="元/公斤" labels={recent.map((m) => (+m.month.slice(5) % 3 === 1 ? `${m.month.slice(2, 4)}/${+m.month.slice(5)}` : ''))} full={recent.map((m) => slash(m.month))}
            series={[{ name: '國產', color: COLORS[0], type: 'line', values: recent.map((m) => m.domestic) }, { name: '進口', color: COLORS[1], type: 'line', values: recent.map((m) => m.import) }]} />
          <Source meta={{ ...market.reply.meta, note: '線斷開的月份是市場沒有交易，不是 0 元。' }} />
        </Card>
      )}
      <Card>
        <h2 className="text-[16px] font-bold">各規格最近 4 週</h2>
        <div className="overflow-x-auto">
          <table className="mt-2 w-full">
            <thead><tr><th className={th}>規格</th><th className={th}>類別</th><th className={th}>均價（元/公斤）</th><th className={th}>到貨（公斤）</th></tr></thead>
            <tbody>
              {codes.map((c) => (
                <tr key={c.code}><td className={td}>{c.name}{c.benchmark && <span className="ml-1.5 rounded-full bg-sprout/60 px-2 text-[12px]">代表規格</span>}</td><td className={td}>{roles[c.role] ?? c.role}</td><td className={td}>{c.price.toFixed(1)}</td><td className={td}>{int(c.kg)}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
        <Source meta={market.reply.meta} />
      </Card>
    </div>
  )
}

interface Seedling {
  period_start: string
  harvest_start: string
  harvest_end: string
  seedling_count: number
  avg_3yr_count: number
  comparison_pct: number
  comparison_pct_calc: number
  warning_level: string
  official_error: boolean
}
const lights: Record<string, string> = { green: '綠燈', yellow: '黃燈', red: '紅燈', purple: '紫燈' }
const tenDays = (iso: string) => `${+iso.slice(5, 7)} 月${+iso.slice(8) < 11 ? '上' : +iso.slice(8) < 21 ? '中' : '下'}旬`

function SeedlingTab({ slug }: { slug: Slug }) {
  const { reply, error, reload } = useApi<Seedling[]>(`/production/seedlings?product=${slug}`)
  if (!reply) return <Loading error={error} retry={reload} />
  if (!reply.data.length) return <Card><p className="text-[15px]">{reply.meta.note}不能當成貨量正常，只是官方沒有公布。</p></Card>
  const rows = reply.data.slice(-18)
  const today = new Date().toISOString().slice(0, 10)
  const ahead = reply.data.filter((r) => r.harvest_end >= today)
  return (
    <div className="flex flex-col gap-4">
      <Card>
        <h2 className="text-[16px] font-bold">接下來要採收的貨</h2>
        {ahead.length ? (
          <div className="overflow-x-auto">
            <table className="mt-2 w-full">
              <thead><tr><th className={th}>採收期</th><th className={th}>和近三年平均比</th><th className={th}>官方燈號</th></tr></thead>
              <tbody>
                {ahead.map((r) => (
                  <tr key={r.period_start}>
                    <td className={td}>{tenDays(r.harvest_start)}</td>
                    <td className={td}>
                      <b>{r.comparison_pct > 0 ? `多 ${r.comparison_pct}%` : r.comparison_pct < 0 ? `少 ${-r.comparison_pct}%` : '差不多'}</b>
                      {r.official_error && <span className="ml-2 rounded-full bg-sun/50 px-2 text-[12px]">官方資訊有誤，自算是 {r.comparison_pct_calc}%</span>}
                    </td>
                    <td className={td}>{lights[r.warning_level] ?? r.warning_level}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <p className="mt-2 text-[15px]">這份資料裡已經沒有還沒採收的批次。</p>}
      </Card>
      <Card>
        <Chart title="供苗數量" unit="萬株" labels={rows.map((r) => (r.period_start.endsWith('01') ? `${+r.period_start.slice(5, 7)} 月` : ''))} full={rows.map((r) => `${slash(r.period_start.slice(0, 7))}出苗，${tenDays(r.harvest_start)}採收`)}
          series={[{ name: '供苗', color: COLORS[0], type: 'bar', values: rows.map((r) => r.seedling_count / 10_000) }, { name: '近三年平均', color: COLORS[1], type: 'line', values: rows.map((r) => r.avg_3yr_count / 10_000) }]} format={(n) => int(n)} />
        <Source meta={reply.meta} />
      </Card>
    </div>
  )
}

interface Amount { planted_ha: number; harvested_ha: number; kg: number; kg_per_ha: number | null }
interface Place { name: string; kg: number; share: number; before_kg: number | null }
interface Annual {
  years: (Amount & { year: number; planted_trees: number | null; kg_per_tree: number | null })[]
  seasons: (Amount & { year: number; season: string })[]
  counties: Place[]
  townships: Place[]
}
// 農糧署的定義
const seasonMonths: Record<string, string> = { 裡作: '前一年 10–12 月種', 一期作: '1–4 月種', 二期作: '5–9 月種' }
const tons = (kg: number) => (kg < 1_000_000 ? (kg / 1000).toLocaleString('zh-TW', { maximumFractionDigits: 1 }) : int(kg / 1000))
const versus = (now: number, before: number) => {
  const pct = (now / before - 1) * 100
  return Math.abs(pct) < 0.5 ? '差不多' : `${pct > 0 ? '多' : '少'} ${Math.abs(pct).toFixed(Math.abs(pct) < 10 ? 1 : 0)}%`
}

function OriginTab({ slug }: { slug: Slug }) {
  const { reply, error, reload } = useApi<Annual | null>(`/structure/annual?product=${slug}`)
  if (!reply) return <Loading error={error} retry={reload} />
  if (!reply.data) return <Card><p className="text-[15px]">{reply.meta.note}</p></Card>
  const { years, seasons, counties, townships } = reply.data
  const [before, now] = years.slice(-2)
  const rows: { label: string; unit: string; value: (y: Annual['years'][number]) => number | null; show: (n: number) => string }[] = [
    { label: '產量', unit: '公噸', value: (y) => y.kg, show: tons },
    { label: '種植面積', unit: '公頃', value: (y) => y.planted_ha, show: int },
    { label: '收穫面積', unit: '公頃', value: (y) => y.harvested_ha, show: int },
    { label: '每公頃產量', unit: '公斤', value: (y) => y.kg_per_ha, show: int },
    { label: '種植株數', unit: '萬株', value: (y) => y.planted_trees, show: (n) => (n / 10_000).toFixed(1) },
    { label: '每株產量', unit: '公斤', value: (y) => y.kg_per_tree, show: (n) => n.toFixed(1) },
  ]
  const top = counties.slice(0, 6)
  return (
    <div className="flex flex-col gap-4">
      <Card>
        <h2 className="text-[16px] font-bold">{now.year} 年全臺產量 {tons(now.kg)} 公噸，和前一年比{versus(now.kg, before.kg)}</h2>
        {slug === 'apple' && <p className="mt-1 text-[15px]">這是臺灣自己種的，市場上的貨以進口為主。</p>}
        <div className="overflow-x-auto">
          <table className="mt-2 w-full">
            <thead><tr><th className={th}>項目</th><th className={th}>{before.year} 年</th><th className={th}>{now.year} 年</th><th className={th}>增減</th></tr></thead>
            <tbody>
              {rows.map((r) => {
                const [a, b] = [r.value(before), r.value(now)]
                return a !== null && b !== null && <tr key={r.label}><td className={td}>{r.label}<span className="block text-[12px] text-ink-soft">{r.unit}</span></td><td className={td}>{r.show(a)}</td><td className={td}>{r.show(b)}</td><td className={td}><b>{versus(b, a)}</b></td></tr>
              })}
            </tbody>
          </table>
        </div>
        <Source meta={{ ...reply.meta, note: `${reply.meta.note}官方一年公布一次，${now.year + 1} 年的還沒出來。只有兩年，看得出增減，看不出長期趨勢。` }} />
      </Card>
      <Card>
        <Chart title="主要產區的產量" unit="公噸" labels={top.map((c) => c.name)} start={0} format={(n) => tons(n * 1000)}
          series={[{ name: `${before.year} 年`, color: COLORS[1], type: 'bar', values: top.map((c) => (c.before_kg === null ? null : c.before_kg / 1000)) }, { name: `${now.year} 年`, color: COLORS[0], type: 'bar', values: top.map((c) => c.kg / 1000) }]} />
        <h2 className="mt-5 text-[16px] font-bold">產量前 {townships.length} 名的鄉鎮，{now.year} 年</h2>
        <div className="overflow-x-auto">
          <table className="mt-2 w-full">
            <thead><tr><th className={th}>鄉鎮</th><th className={th}>占全臺</th><th className={th}>公噸</th><th className={th}>和前一年比</th></tr></thead>
            <tbody>{townships.map((t) => <tr key={t.name}><td className={td}>{t.name}</td><td className={td}>{(t.share * 100).toFixed(1)}%</td><td className={td}>{tons(t.kg)}</td><td className={td}>{t.before_kg ? versus(t.kg, t.before_kg) : '前一年沒有資料'}</td></tr>)}</tbody>
          </table>
        </div>
        <Source meta={{ ...reply.meta, note: null }} />
      </Card>
      {!!seasons.length && (
        <Card>
          <h2 className="text-[16px] font-bold">哪個時期種的比較多<span className="ml-2 text-[13px] font-normal text-ink-soft">公噸</span></h2>
          <div className="overflow-x-auto">
            <table className="mt-2 w-full">
              <thead><tr><th className={th}>期作</th><th className={th}>{before.year} 年</th><th className={th}>{now.year} 年</th><th className={th}>增減</th></tr></thead>
              <tbody>
                {Object.entries(seasonMonths).map(([name, months]) => {
                  const [a, b] = [before.year, now.year].map((y) => seasons.find((s) => s.year === y && s.season === name)?.kg)
                  return a && b && <tr key={name}><td className={td}>{name}<span className="block text-[13px] text-ink-soft">{months}</span></td><td className={td}>{tons(a)}</td><td className={td}>{tons(b)}</td><td className={td}>{versus(b, a)}</td></tr>
                })}
              </tbody>
            </table>
          </div>
          <Source meta={{ ...reply.meta, note: '期作是依種植時間分的，不是採收時間。' }} />
        </Card>
      )}
    </div>
  )
}

export interface Typhoon {
  id: string
  name: string
  name_en: string
  event_type: string
  d0: string | null
  in_event_analysis: boolean
  analysis_note: string | null
  detail_url: string
  transcribed_by: string | null
  review_status: 'PENDING_REVIEW' | 'APPROVED' | 'REJECTED'
  sea_warning_issued_at: string | null
  land_warning_issued_at: string | null
  land_warning_lifted_at: string | null
  sea_warning_lifted_at: string | null
}
interface Impact {
  event: Typhoon
  days: { date: string; offset: number; price: number }[]
  windows: { label: string; days: number; price: number | null; daily_kg: number | null }[]
  weather: { station: string; county: string; rain_mm: number | null; gust_ms: number | null }[]
}

function TyphoonTab({ slug }: { slug: Slug }) {
  const { reply, error, reload } = useApi<Typhoon[]>('/risk/typhoons')
  const [chosen, setChosen] = useState('')
  const ready = reply?.data.filter((t) => t.in_event_analysis && t.review_status === 'APPROVED') ?? []
  const id = chosen || ready[0]?.id
  const impact = useApi<Impact>(id ? `/risk/typhoons/${id}/impact?product=${slug}` : null)
  if (!reply) return <Loading error={error} retry={reload} />
  const waiting = reply.data.filter((t) => t.in_event_analysis && t.review_status === 'PENDING_REVIEW').length
  if (!ready.length) return <Card><p className="text-[15px]">有 {waiting} 個颱風的抄錄資料還沒核准，核准後才會顯示前後的價格變化。管理者可以到<a href="#admin" className="text-forest underline">管理工作台</a>核准。</p></Card>

  const d = impact.reply?.data
  const byOffset = new Map(d?.days.map((x) => [x.offset, x]))
  const span = Array.from({ length: 61 }, (_, i) => i - 30)
  const base = d?.windows[0].price
  return (
    <div className="flex flex-col gap-4">
      <label className="flex max-w-[320px] flex-col gap-1 text-[14px] font-medium">選颱風
        <select value={id} onChange={(e) => setChosen(e.target.value)} className="rounded-xl border-2 border-ink/20 bg-white px-3 py-2.5 text-[16px]">
          {ready.map((t) => <option key={t.id} value={t.id}>{t.d0?.slice(0, 4)} 年 {t.name}</option>)}
        </select>
      </label>
      {!d ? <Loading error={impact.error} retry={impact.reload} /> : (
        <>
          <Card>
            <Chart title={`${d.event.name}前後的批發價`} unit="元/公斤" labels={span.map((o) => (o % 10 ? '' : o === 0 ? '當天' : `${o > 0 ? '+' : ''}${o}`))} full={span.map((o) => byOffset.get(o)?.date.replaceAll('-', '/') ?? `第 ${o} 天，沒有交易`)}
              series={[{ name: slugs[slug].name, color: COLORS[0], type: 'line', values: span.map((o) => byOffset.get(o)?.price ?? null) }]} mark={{ at: 30, label: '發布陸上警報' }} start={30} connect />
            <div className="overflow-x-auto">
              <table className="mt-3 w-full">
                <thead><tr><th className={th}>期間</th><th className={th}>均價（元/公斤）</th><th className={th}>和前 7 天比</th><th className={th}>每個交易日到貨</th></tr></thead>
                <tbody>
                  {d.windows.map((w) => {
                    const pct = base && w.price !== null ? Math.round((w.price / base - 1) * 100) : null
                    return (
                      <tr key={w.label}><td className={td}>{w.label}</td><td className={td}>{w.price?.toFixed(1) ?? '沒有交易'}</td><td className={td}>{w === d.windows[0] || pct === null ? '' : pct > 0 ? `漲 ${pct}%` : pct < 0 ? `跌 ${-pct}%` : '一樣'}</td><td className={td}>{w.daily_kg === null ? '沒有交易' : `${int(w.daily_kg)} 公斤`}</td></tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </Card>
          {!!d.weather.length && (
            <Card>
              <h2 className="text-[16px] font-bold">產地測站，警報前 1 天到後 3 天</h2>
              <ul className="mt-2 divide-y divide-ink/10">
                {d.weather.map((w) => <li key={w.station} className="py-2 text-[15px]">{w.county}{w.station}站：雨量 {w.rain_mm ?? '沒有觀測'}{w.rain_mm !== null && ' 毫米'}，最大陣風 {w.gust_ms ?? '沒有觀測'}{w.gust_ms !== null && ' 公尺/秒'}</li>)}
              </ul>
            </Card>
          )}
          <Source meta={impact.reply!.meta} />
        </>
      )}
      {!!waiting && <p className="text-[14px] text-ink-soft">還有 {waiting} 個颱風等管理者核准，核准後才會列出來。</p>}
    </div>
  )
}

interface Imports {
  months: { month: string; kg: number; unit_price: number | null; wholesale_kg: number | null }[]
  countries: { country: string; kg: number; share: number; unit_price: number | null }[]
  hhi: number
}

function ImportTab({ slug }: { slug: Slug }) {
  const { reply, error, reload } = useApi<Imports | null>(`/trade/imports?product=${slug}`)
  if (!reply) return <Loading error={error} retry={reload} />
  if (!reply.data) return <Card><p className="text-[15px]">{reply.meta.note}</p></Card>
  const { countries, hhi } = reply.data
  // 沒有進口的月份關務署不列，補成 0：這裡是真的沒有進口
  const known = new Map(reply.data.months.map((m) => [m.month, m]))
  const months = Array.from({ length: 35 }, (_, i) => `${2024 + Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, '0')}`)
  const labels = months.map((m) => (+m.slice(5) % 6 === 1 ? `${m.slice(2, 4)}/${+m.slice(5)}` : ''))
  const total = countries.reduce((sum, c) => sum + c.kg, 0)
  const arrived = months.slice(-12).reduce((sum, m) => sum + (known.get(m)?.wholesale_kg ?? 0), 0)
  return (
    <div className="flex flex-col gap-4">
      <Card>
        <Chart title="每月進口量" unit="公噸" labels={labels} full={months.map(slash)} series={[{ name: '進口淨重', color: COLORS[0], type: 'bar', values: months.map((m) => (known.get(m)?.kg ?? 0) / 1000) }]} format={int} />
        <Source meta={reply.meta} />
      </Card>
      <Card>
        <Chart title="進口單價" unit="元/公斤" labels={labels} full={months.map(slash)} series={[{ name: '報關單價', color: COLORS[0], type: 'line', values: months.map((m) => known.get(m)?.unit_price ?? null) }]} />
        <Source meta={{ ...reply.meta, note: '報關金額除以淨重，不含關稅、運費和利潤，不是你的進貨價。' }} />
      </Card>
      <Card>
        <h2 className="text-[16px] font-bold">最近 12 個月從哪裡進口</h2>
        <table className="mt-2 w-full">
          <thead><tr><th className={th}>國家</th><th className={th}>占比</th><th className={th}>公噸</th><th className={th}>報關單價</th></tr></thead>
          <tbody>
            {countries.slice(0, 8).map((c) => (
              <tr key={c.country}>
                <td className={td}>{c.country}</td>
                <td className={`${td} w-2/5`}><span className="flex items-center gap-2"><span className="h-2.5 rounded-r" style={{ background: COLORS[0], width: `${Math.max(1, c.share * 70)}%` }} aria-hidden="true" />{(c.share * 100).toFixed(c.share < 0.01 ? 1 : 0)}%</span></td>
                <td className={td}>{int(c.kg / 1000)}</td><td className={td}>{c.unit_price?.toFixed(1)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-3 text-[15px]">來源集中度 {hhi.toFixed(2)}（1 代表只靠一個國家）。{hhi > 0.5 ? '很依賴少數國家，那裡出狀況時影響會很大。' : ''}</p>
        {arrived > 0 && total > 0 && <p className="mt-1 text-[15px]">同期間臺北一、二市場的進口到貨量約是海關進口量的 {((arrived / total) * 100).toFixed(1)}%，其他可能直接賣給超市或走別的通路，也包括外縣市。</p>}
        <Source meta={{ ...reply.meta, note: null }} />
      </Card>
    </div>
  )
}

interface Detail {
  codes: { code_system: string; code: string; name: string | null; role: string; note: string | null }[]
  stations: { name: string; county: string; township: string; gap_note: string | null }[]
}
const systems: Record<string, string> = { MOA_MARKET: '行情代碼', CCC: '海關號列', MOA_SEEDLING: '供苗資料集' }
const allRoles: Record<string, string> = { ...roles, excluded: '排除', trade_member: '計入', seedling: '計入' }

function SourceTab({ slug }: { slug: Slug }) {
  const { reply, error, reload } = useApi<Detail>(`/products/${slug}`)
  if (!reply) return <Loading error={error} retry={reload} />
  return (
    <div className="flex flex-col gap-4">
      <Card>
        <h2 className="text-[16px] font-bold">這項商品用了哪些官方代碼</h2>
        <div className="overflow-x-auto">
          <table className="mt-2 w-full">
            <thead><tr><th className={th}>種類</th><th className={th}>代碼</th><th className={th}>官方名稱</th><th className={th}>怎麼算</th></tr></thead>
            <tbody>{reply.data.codes.map((c) => <tr key={c.code_system + c.code}><td className={td}>{systems[c.code_system]}</td><td className={td}>{c.code}</td><td className={td}>{c.name ?? '查無資料'}</td><td className={td}>{allRoles[c.role] ?? c.role}</td></tr>)}</tbody>
          </table>
        </div>
      </Card>
      <Card>
        <h2 className="text-[16px] font-bold">產地氣象測站</h2>
        {reply.data.stations.length ? (
          <ul className="mt-2 divide-y divide-ink/10">{reply.data.stations.map((s) => <li key={s.name} className="py-2 text-[15px]">{s.county}{s.township}，{s.name}站{s.gap_note && <span className="block text-[13px] text-ink-soft">{s.gap_note}</span>}</li>)}</ul>
        ) : <p className="mt-2 text-[15px]">以進口為主，沒有配產地測站。</p>}
        <Source meta={reply.meta} />
      </Card>
    </div>
  )
}

const tabs = [
  { id: 'market', label: '行情與預測', view: MarketTab },
  { id: 'seedling', label: '供苗', view: SeedlingTab },
  { id: 'origin', label: '產量與產地', view: OriginTab },
  { id: 'typhoon', label: '颱風影響', view: TyphoonTab },
  { id: 'import', label: '進口', view: ImportTab },
  { id: 'source', label: '資料來源', view: SourceTab },
] as const

export default function ProductPage({ slug }: { slug: Slug }) {
  const [tab, setTab] = useState<(typeof tabs)[number]['id']>('market')
  const View = tabs.find((t) => t.id === tab)!.view
  return (
    <NeedLogin page="dashboard" title="登入後看商品儀表板">
      <Page page="dashboard" title={slugs[slug].name} intro="資料固定到 2026/11/30，不是今天的行情。">
        <nav aria-label="換商品" className="mt-3 flex flex-wrap gap-2">
          {slugList.map((s) => (
            <a key={s} href={`#product/${s}`} aria-current={s === slug ? 'page' : undefined} className={`flex shrink-0 items-center gap-1.5 rounded-xl border-2 px-3 py-1.5 text-[15px] ${s === slug ? 'border-forest bg-white font-bold' : 'border-transparent bg-white/60'}`}>
              <img src={slugs[s].image} alt="" className="h-7 w-7 object-contain" />{slugs[s].name}
            </a>
          ))}
        </nav>
        <section aria-label="AI 判讀" className="mt-4 rounded-2xl border-2 border-field bg-white p-4">
          <SignalLight {...signalOf(slug)} />
          <p className="mt-2 text-[12px] text-ink-soft">AI 判讀，尚未經人工審核。紅色上升線偏漲，綠色下降線偏跌，灰色看不出方向。<a href="#quote-check" className="text-forest underline">到報價檢查看完整判讀</a></p>
        </section>
        <Tabs label="看哪一種資料" items={[...tabs]} value={tab} onChange={setTab} />
        <div className="mt-4"><View key={slug} slug={slug} /></div>
      </Page>
    </NeedLogin>
  )
}
