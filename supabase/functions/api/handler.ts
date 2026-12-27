// /api/v1：讀官方資料、關注商品、歷史重演和管理功能。資料庫和登入檢查由外面傳入，測試時可以換成本機的。
import { addDays, forecast, STEPS, type Week } from './forecast.ts'
import { load, TABLES } from './load.ts'

// 只用到 postgres.js 的這幾個功能
// deno-lint-ignore no-explicit-any
type Row = Record<string, any>
export interface Sql {
  (text: TemplateStringsArray, ...values: unknown[]): Promise<Row[]>
  unsafe(text: string, values?: unknown[]): Promise<Row[]>
  begin(run: (tx: Sql) => Promise<unknown>): Promise<unknown>
}
export interface Context {
  sql: Sql
  /** 回傳帳號 id；沒登入或過期是 null */
  user: (req: Request) => Promise<string | null>
  /** 排程或部署時使用的密碼 */
  isInternal: (req: Request) => Promise<boolean>
}

class HttpError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

interface Product {
  id: string
  name: string
  /** 畫圖和預測用哪一條線：蘋果和櫻桃以進口為主 */
  main: 'domestic' | 'import'
  tradeNote: string | null
}
/** 對外用的商品代號 */
export const PRODUCTS: Record<string, Product> = {
  cabbage: { id: 'CABBAGE', name: '高麗菜', main: 'domestic', tradeNote: null },
  chinese_cabbage: { id: 'CHN_CABBAGE', name: '大白菜', main: 'domestic', tradeNote: null },
  cauliflower: { id: 'CAULIFLOWER', name: '花椰菜', main: 'domestic', tradeNote: '海關把花椰菜和青花菜合在同一個號列，無法分開。' },
  scallion: { id: 'SCALLION', name: '青蔥', main: 'domestic', tradeNote: '這個海關號列還包含韮蔥等其他蔥屬蔬菜，不是只有青蔥。' },
  sweet_orange: { id: 'ORANGE', name: '柳橙', main: 'domestic', tradeNote: '含所有鮮甜橙，不含乾橙。' },
  apple: { id: 'APPLE', name: '蘋果', main: 'import', tradeNote: null },
  cherry: { id: 'CHERRY', name: '櫻桃', main: 'import', tradeNote: '不含酸櫻桃。' },
}
const slugOf = (id: string) => Object.keys(PRODUCTS).find((s) => PRODUCTS[s].id === id)!
const DATA_END = '2026-11-30'

const number = (v: unknown) => (v === null || v === undefined ? null : Number(v))
const day = (v: unknown) => (v === null || v === undefined ? null : v instanceof Date ? v.toISOString().slice(0, 10) : String(v).slice(0, 10))
const taipeiToday = () => new Date(Date.now() + 8 * 3_600_000).toISOString().slice(0, 10)

function productOf(slug: unknown): Product & { slug: string } {
  if (typeof slug !== 'string' || !Object.hasOwn(PRODUCTS, slug)) throw new HttpError(422, '沒有這個商品')
  return { ...PRODUCTS[slug], slug }
}
const meta = (...tables: string[]) => ({
  sources: [...new Set(tables.map((t) => TABLES[t].source))],
  // 混合時標最弱的一種
  data_mode: tables.some((t) => TABLES[t].mode === 'manual_verified') ? 'manual_verified' : 'verified_live',
  data_end: DATA_END,
})

/** 每週日結算的加權均價；角色以代碼對照表為準，不用行情檔裡的標記 */
async function weekly(sql: Sql, product: Product, until = DATA_END) {
  const rows = await sql`
    select (date_trunc('week', p.trade_date)::date + 6)::text as week,
      sum(p.avg_price * p.volume_kg) filter (where m.in_domestic_total) / nullif(sum(p.volume_kg) filter (where m.in_domestic_total), 0) as domestic,
      sum(p.avg_price * p.volume_kg) filter (where m.series_role = 'import_line') / nullif(sum(p.volume_kg) filter (where m.series_role = 'import_line'), 0) as import,
      sum(p.volume_kg) filter (where m.in_domestic_total) as domestic_kg,
      sum(p.volume_kg) filter (where m.series_role = 'import_line') as import_kg
    from agri.market_prices p join agri.product_code_maps m on m.code_system = 'MOA_MARKET' and m.external_code = p.crop_code
    where p.product_id = ${product.id} and p.trade_date <= ${until}::date
    group by 1 order by 1`
  return rows.map((r) => ({ week: r.week as string, domestic: number(r.domestic), import: number(r.import), domestic_kg: number(r.domestic_kg) ?? 0, import_kg: number(r.import_kg) ?? 0 }))
}
type Weekly = Awaited<ReturnType<typeof weekly>>

/** 補上沒有交易的週（價格是 null），只留完整的週，結尾是最後一個有交易的週 */
export function mainSeries(rows: Weekly, main: Product['main'], until: string): Week[] {
  const prices = new Map(rows.filter((r) => r[main] !== null && r.week <= until).map((r) => [r.week, Math.round(r[main]! * 10) / 10]))
  const weeks = [...prices.keys()].sort()
  const out: Week[] = []
  if (weeks.length) for (let w = weeks[0]; w <= weeks[weeks.length - 1]; w = addDays(w, 7)) out.push({ weekEnd: w, price: prices.get(w) ?? null })
  return out
}

async function market(sql: Sql, url: URL) {
  const product = productOf(url.searchParams.get('product'))
  const [weeks, months, codes] = await Promise.all([
    weekly(sql, product),
    sql`
      select to_char(p.trade_date, 'YYYY-MM') as month,
        sum(p.avg_price * p.volume_kg) filter (where m.in_domestic_total) / nullif(sum(p.volume_kg) filter (where m.in_domestic_total), 0) as domestic,
        sum(p.avg_price * p.volume_kg) filter (where m.series_role = 'import_line') / nullif(sum(p.volume_kg) filter (where m.series_role = 'import_line'), 0) as import
      from agri.market_prices p join agri.product_code_maps m on m.code_system = 'MOA_MARKET' and m.external_code = p.crop_code
      where p.product_id = ${product.id} group by 1 order by 1`,
    // 各規格最近 4 週
    sql`
      select p.crop_code as code, coalesce(m.code_name, p.crop_name) as name, m.series_role as role, m.is_benchmark as benchmark,
        sum(p.avg_price * p.volume_kg) / nullif(sum(p.volume_kg), 0) as price, sum(p.volume_kg) as kg
      from agri.market_prices p join agri.product_code_maps m on m.code_system = 'MOA_MARKET' and m.external_code = p.crop_code
      where p.product_id = ${product.id} and p.trade_date > ${DATA_END}::date - 29
      group by 1, 2, 3, 4 order by kg desc`,
  ])
  return {
    data: {
      main: product.main,
      weeks,
      months: months.map((r) => ({ month: r.month, domestic: number(r.domestic), import: number(r.import) })),
      codes: codes.map((r) => ({ ...r, price: number(r.price), kg: number(r.kg) })),
    },
    meta: { ...meta('market_prices'), unit: '元/公斤', markets: ['臺北一', '臺北二'] },
  }
}

async function prediction(sql: Sql, url: URL) {
  const product = productOf(url.searchParams.get('product'))
  const series = mainSeries(await weekly(sql, product), product.main, DATA_END)
  return {
    data: { series: product.main, history: series.slice(-52), weeks: forecast(series) },
    meta: { ...meta('market_prices'), unit: '元/公斤', algorithm_version: 'seasonal-blend-1', note: '參考預測，非建議報價' },
  }
}

/** 七項商品一次給齊，儀表板首頁用 */
async function overview(sql: Sql) {
  const list = await Promise.all(Object.entries(PRODUCTS).map(async ([slug, p]) => {
    const series = mainSeries(await weekly(sql, p), p.main, DATA_END)
    const last = series[series.length - 1]
    const before = series[series.length - 5]?.price ?? null
    return {
      slug, id: p.id, name: p.name, series: p.main, last_week: last.weekEnd, price: last.price, price_4w_ago: before,
      change_pct: before === null ? null : Math.round((last.price! / before - 1) * 100),
      recent: series.slice(-13).map((w) => w.price),
    }
  }))
  return { data: list, meta: { ...meta('market_prices'), unit: '元/公斤' } }
}

async function productDetail(sql: Sql, slug: string) {
  const p = productOf(slug)
  const [codes, stations] = await Promise.all([
    sql`select code_system, external_code as code, code_name as name, series_role as role, in_domestic_total, is_benchmark, decision_note as note
        from agri.product_code_maps where product_id = ${p.id} order by map_id`,
    sql`select s.station_name as name, s.county, s.township, sp.production_rank_113 as rank, sp.gap_note
        from agri.weather_station_products sp join agri.weather_stations s using (station_id) where sp.product_id = ${p.id} order by rank`,
  ])
  return { data: { slug, id: p.id, name: p.name, series: p.main, codes, stations }, meta: meta('product_code_maps', 'weather_stations') }
}

async function seedlings(sql: Sql, url: URL) {
  const p = productOf(url.searchParams.get('product'))
  const rows = await sql`
    select period_start::text, period_end::text, harvest_start::text, harvest_end::text, seedling_count, avg_3yr_count, comparison_pct, comparison_pct_calc, warning_level, dq_flag
    from agri.seedling_reports where product_id = ${p.id} order by period_start`
  return {
    data: rows.map((r) => ({
      ...r, seedling_count: number(r.seedling_count), avg_3yr_count: number(r.avg_3yr_count), comparison_pct: number(r.comparison_pct), comparison_pct_calc: number(r.comparison_pct_calc),
      official_error: r.dq_flag !== null, dq_flag: undefined,
    })),
    meta: { ...meta('seedling_reports'), unit: '株', note: rows.length ? '供苗不等於收穫量，公告會晚 2 到 4 週。' : '這項商品沒有官方供苗資料。' },
  }
}

/** 年度產量、面積和產地。官方一年公布一次，目前收 2024、2025 年 */
async function annual(sql: Sql, url: URL) {
  const p = productOf(url.searchParams.get('product'))
  const orange = p.id === 'ORANGE'
  const [seasons, places, trees] = await Promise.all([
    sql`select year, season, sum(planted_ha) as planted_ha, sum(harvested_ha) as harvested_ha, sum(production_kg) as kg
        from agri.crop_survey where product_id = ${p.id} group by 1, 2 order by 1, array_position(array['全年', '裡作', '一期作', '二期作'], season)`,
    sql`select year, county, township, production_kg as kg, harvested_ha from agri.crop_survey where product_id = ${p.id} and season = '全年' order by production_kg desc, county, township`,
    sql`select year, sum(planted_trees) as planted, sum(harvested_trees) as harvested from agri.fruit_production where product_id = ${p.id} group by 1`,
  ])
  const info = { ...meta(...(orange ? ['crop_survey', 'fruit_production'] : ['crop_survey'])), data_end: undefined }
  if (!seasons.length) return { data: null, meta: { ...info, note: `官方的農情調查沒有${p.name}，臺北一、二市場賣的${p.name}都是進口的。` } }

  const amount = (r: Row) => ({ planted_ha: Number(r.planted_ha), harvested_ha: Number(r.harvested_ha), kg: Number(r.kg), kg_per_ha: Number(r.harvested_ha) ? Number(r.kg) / Number(r.harvested_ha) : null })
  const years = seasons.filter((r) => r.season === '全年').map((r) => {
    const t = trees.find((x) => x.year === r.year)
    return { year: r.year as number, ...amount(r), planted_trees: t ? Number(t.planted) : null, kg_per_tree: t ? Number(r.kg) / Number(t.harvested) : null }
  })
  const last = years[years.length - 1]
  /** 最近一年依產量排序，附上前一年的產量；前一年沒有就是 null */
  const rank = (key: (r: Row) => string) => {
    const sum = (year: number) => {
      const out = new Map<string, number>()
      for (const r of places) if (r.year === year) out.set(key(r), (out.get(key(r)) ?? 0) + Number(r.kg))
      return out
    }
    const before = sum(last.year - 1)
    return [...sum(last.year)].sort((a, b) => b[1] - a[1]).map(([name, kg]) => ({ name, kg, share: kg / last.kg, before_kg: before.get(name) ?? null }))
  }
  return {
    data: {
      years,
      seasons: seasons.filter((r) => r.season !== '全年').map((r) => ({ year: r.year as number, season: r.season as string, ...amount(r) })),
      counties: rank((r) => r.county),
      townships: rank((r) => r.county + r.township).slice(0, 10),
    },
    meta: { ...info, note: '全臺產量，不是臺北一、二市場的到貨量。' },
  }
}

const EVENT = (sql: Sql, id: string | null = null) => sql`
  select typhoon_id as id, name_zh as name, name_en, path_class, event_type, d0_date::text as d0, land_warning_issued_at, land_warning_lifted_at, sea_warning_issued_at, sea_warning_lifted_at,
    in_event_analysis, analysis_note, detail_url, transcribed_by, review_status, reviewed_at
  from agri.typhoon_events where ${id}::text is null or typhoon_id = ${id} order by typhoon_id desc`

async function impact(sql: Sql, id: string, url: URL) {
  const p = productOf(url.searchParams.get('product') ?? 'scallion')
  const [event] = await EVENT(sql, id)
  if (!event) throw new HttpError(404, '沒有這個颱風')
  if (!event.in_event_analysis) throw new HttpError(409, event.analysis_note ?? '不納入分析')
  if (event.review_status !== 'APPROVED') throw new HttpError(409, '這個颱風的抄錄資料還沒核准')
  const role = p.main === 'domestic' ? 'domestic_member' : 'import_line'
  const [daily, weather] = await Promise.all([
    sql`
      select p.trade_date::text as date, (p.trade_date - ${event.d0}::date) as offset, sum(p.avg_price * p.volume_kg) / nullif(sum(p.volume_kg), 0) as price, sum(p.volume_kg) as kg
      from agri.market_prices p join agri.product_code_maps m on m.code_system = 'MOA_MARKET' and m.external_code = p.crop_code
      where p.product_id = ${p.id} and m.series_role = ${role} and p.trade_date between ${event.d0}::date - 30 and ${event.d0}::date + 30
      group by 1, 2 order by 1`,
    sql`
      select s.station_name as station, s.county, sum(w.precip_mm) as rain_mm, max(w.gust_ms) as gust_ms
      from agri.weather_station_products sp join agri.weather_stations s using (station_id) join agri.weather_daily w using (station_id)
      where sp.product_id = ${p.id} and w.obs_date between ${event.d0}::date - 1 and ${event.d0}::date + 3 group by 1, 2 order by 1`,
  ])
  const days = daily.map((r) => ({ date: r.date as string, offset: Number(r.offset), price: number(r.price)!, kg: number(r.kg)! }))
  // 價格用加權均價；量用每個交易日平均，休市日不算
  const windows = ([['前 7 天', -7, -1], ['當天到第 7 天', 0, 7], ['第 8 到 14 天', 8, 14], ['第 15 到 30 天', 15, 30]] as const).map(([label, from, to]) => {
    const part = days.filter((d) => d.offset >= from && d.offset <= to)
    const kg = part.reduce((sum, d) => sum + d.kg, 0)
    return { label, days: part.length, price: kg ? part.reduce((sum, d) => sum + d.price * d.kg, 0) / kg : null, daily_kg: part.length ? kg / part.length : null }
  })
  return {
    data: { event, product: p.slug, days, windows, weather: weather.map((w) => ({ ...w, rain_mm: number(w.rain_mm), gust_ms: number(w.gust_ms) })) },
    meta: { ...meta('typhoon_events', 'market_prices', 'weather_daily'), unit: '元/公斤', note: '颱風前後的變化是相關，不代表都由颱風造成。' },
  }
}

async function imports(sql: Sql, url: URL) {
  const p = productOf(url.searchParams.get('product'))
  if (p.id === 'CABBAGE') return { data: null, meta: { ...meta('monthly_imports'), note: '高麗菜的海關號列混了其他甘藍類蔬菜，所以不做進口分析。' } }
  const [months, countries, arrivals] = await Promise.all([
    sql`select to_char(trade_month, 'YYYY-MM') as month, sum(net_weight_kg) as kg, sum(value_twd) as twd from agri.monthly_imports where product_id = ${p.id} group by 1 order by 1`,
    sql`select country_name_zh as country, sum(net_weight_kg) as kg, sum(value_twd) as twd from agri.monthly_imports
        where product_id = ${p.id} and trade_month > ${DATA_END}::date - interval '1 year' group by 1 order by kg desc`,
    sql`select to_char(p.trade_date, 'YYYY-MM') as month, sum(p.volume_kg) as kg from agri.market_prices p
        join agri.product_code_maps m on m.code_system = 'MOA_MARKET' and m.external_code = p.crop_code
        where p.product_id = ${p.id} and m.series_role = 'import_line' group by 1`,
  ])
  const arrived = new Map(arrivals.map((r) => [r.month, number(r.kg)]))
  const total = countries.reduce((sum, r) => sum + Number(r.kg), 0)
  const shares = countries.map((r) => ({ country: r.country as string, kg: Number(r.kg), share: total ? Number(r.kg) / total : 0, unit_price: Number(r.kg) ? Number(r.twd) / Number(r.kg) : null }))
  return {
    data: {
      months: months.map((r) => ({ month: r.month, kg: Number(r.kg), unit_price: Number(r.kg) ? Number(r.twd) / Number(r.kg) : null, wholesale_kg: arrived.get(r.month) ?? null })),
      countries: shares,
      hhi: shares.reduce((sum, s) => sum + s.share ** 2, 0),
    },
    meta: { ...meta('monthly_imports', 'market_prices'), note: p.tradeNote },
  }
}

const md = (iso: string) => `${+iso.slice(5, 7)}/${+iso.slice(8, 10)}`
/** 標題先用白話講，數字放內文 */
const plainPrice = (pct: number) => (Math.abs(pct) < 5 ? '和 4 週前差不多' : `比 4 週前${pct > 0 ? '貴' : '便宜'}${Math.abs(pct) < 15 ? '一些' : '不少'}`)
const plainAmount = (pct: number, than: string) => (Math.abs(pct) < 5 ? `和${than}差不多` : `比${than}${pct > 0 ? '多' : '少'}`)
const change = (pct: number) => (pct > 0 ? `高 ${pct}%` : pct < 0 ? `低 ${-pct}%` : '差不多')
const tenDays = (iso: string) => `${+iso.slice(5, 7)} 月${+iso.slice(8) < 11 ? '上' : +iso.slice(8) < 21 ? '中' : '下'}旬`

/** 情報卡：文字由固定規則從官方資料產生 */
async function feed(sql: Sql) {
  const today = taipeiToday()
  const [{ data: products }, seeds, [warning], trade, closures] = await Promise.all([
    overview(sql),
    sql`select product_id, period_end::text, harvest_start::text, comparison_pct from agri.seedling_reports where harvest_end >= ${today}::date and dq_flag is null order by harvest_start`,
    sql`select typhoon_name, headline, effective from agri.typhoon_warning_snapshots where headline is not null order by effective desc, info_seq limit 1`,
    sql`
      with total as (select product_id, trade_month, sum(net_weight_kg) as kg from agri.monthly_imports where product_id in ('CHN_CABBAGE', 'ORANGE', 'APPLE', 'CHERRY') group by 1, 2)
      select a.product_id, to_char(a.trade_month, 'YYYY-MM') as month, a.kg, b.kg as last_year from total a join total b on b.product_id = a.product_id and b.trade_month = a.trade_month - interval '1 year'
      where a.trade_month = (select max(trade_month) from total) order by a.kg desc`,
    sql`select closure_date::text as date from agri.market_closures where closure_date between ${DATA_END}::date - 29 and ${DATA_END}::date group by 1 order by 1`,
  ])
  const cards: Row[] = []
  const add = (category: string, title: string, body: string, table: string, observed: string, slug: string | null) =>
    cards.push({ id: `${category}-${slug ?? 'all'}-${observed}`, category, title, body, product: slug, source: TABLES[table].source, data_mode: TABLES[table].mode, observed })

  for (const p of products.filter((x) => x.change_pct !== null).sort((a, b) => Math.abs(b.change_pct!) - Math.abs(a.change_pct!)).slice(0, 3)) {
    add('行情變化', `${p.name}${plainPrice(p.change_pct!)}`, `最近一週每公斤 ${p.price!.toFixed(1)} 元，比 4 週前${change(p.change_pct!)}。這是臺北一、二市場${p.series === 'import' ? '進口貨' : '國產貨'}的批發均價，截至 ${md(p.last_week)} 當週。`, 'market_prices', p.last_week, p.slug)
  }
  for (const id of ['CABBAGE', 'CHN_CABBAGE', 'CAULIFLOWER']) {
    const rows = seeds.filter((s) => s.product_id === id && Number(s.comparison_pct) !== 0)
    if (!rows.length) continue
    // 差最多的那一旬
    const top = rows.reduce((a, b) => (Math.abs(Number(b.comparison_pct)) > Math.abs(Number(a.comparison_pct)) ? b : a))
    const pct = Number(top.comparison_pct)
    add('供苗展望', `${tenDays(top.harvest_start)}的${PRODUCTS[slugOf(id)].name}可能${plainAmount(pct, '往年')}`, `這時採收的菜苗比近三年平均${pct > 0 ? `多 ${pct}` : `少 ${-pct}`}%。菜苗多寡不等於收穫量，只能當參考。`, 'seedling_reports', top.period_end, slugOf(id))
  }
  if (warning) add('颱風消息', `${warning.typhoon_name}：${warning.headline}`, '這是資料截止前最近一次的颱風警報。', 'typhoon_warning_snapshots', day(new Date(Date.parse(warning.effective) + 8 * 3_600_000))!, null)
  for (const t of trade.slice(0, 3)) {
    const pct = Math.round((Number(t.kg) / Number(t.last_year) - 1) * 100)
    add('進口月報', `${+t.month.slice(5)} 月進口的${PRODUCTS[slugOf(t.product_id)].name}${plainAmount(pct, '去年')}`, `進口 ${Math.round(Number(t.kg) / 1000).toLocaleString('en-US')} 公噸，比去年同月${pct > 0 ? `多 ${pct}%` : pct < 0 ? `少 ${-pct}%` : '差不多'}。`, 'monthly_imports', t.month, slugOf(t.product_id))
  }
  if (closures.length) add('休市', `11 月臺北一、二市場休市 ${closures.length} 天`, closures.map((c) => md(c.date)).join('、'), 'market_closures', DATA_END, null)
  return { data: cards, meta: { data_end: DATA_END } }
}

async function dataStatus(sql: Sql) {
  const loads = new Map((await sql`select * from agri.data_loads`).map((r) => [r.table_name, r]))
  const data = await Promise.all(Object.entries(TABLES).map(async ([name, t]) => {
    // 表名和欄位名都來自 TABLES，不是使用者輸入
    const [r] = await sql.unsafe(`select count(*)::int as rows, ${t.observed ? `max(${t.observed})::date::text` : 'null'} as latest from agri.${name}`)
    return { table: name, source: t.source, data_mode: t.mode, rows: r.rows, latest: r.latest, fetched_at: t.fetched ?? null, loaded_at: loads.get(name)?.loaded_at ?? null, loaded_rows: loads.get(name)?.row_count ?? null }
  }))
  return { data, meta: { data_end: DATA_END } }
}

const finite = (v: unknown, min: number, max: number): v is number => typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max
const FIRST_REPLAY = '2025-09-07'

/** 重演日期要是週日，而且之後還有實際行情可以對答案 */
function checkAsOf(asOf: unknown, weeks: number): string {
  if (typeof asOf !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(asOf) || Number.isNaN(Date.parse(asOf)) || new Date(asOf).getUTCDay() !== 0) throw new HttpError(422, '日期要選週日')
  if (asOf < FIRST_REPLAY || addDays(asOf, weeks * 7) > DATA_END) throw new HttpError(422, '這個日期沒有足夠的資料可以重演')
  return asOf
}

/** 只用當天以前的行情算出來的樣子 */
async function snapshot(sql: Sql, p: Product, asOf: string, weeks: number) {
  const series = mainSeries(await weekly(sql, p, asOf), p.main, asOf)
  if (series[series.length - 1]?.weekEnd !== asOf) throw new HttpError(422, `${p.name}那一週沒有交易，請換一週`)
  return { history: series.slice(-52), weeks: forecast(series).slice(0, weeks) }
}

async function answer(sql: Sql, r: Row) {
  const slug = slugOf(r.product_id)
  const p = PRODUCTS[slug]
  const asOf = day(r.as_of)!
  const target = addDays(asOf, r.weeks * 7)
  const series = mainSeries(await weekly(sql, p), p.main, DATA_END)
  const actual = series.find((w) => w.weekEnd === target)?.price ?? null
  const [price, other, qty] = [Number(r.price), Number(r.other), Number(r.qty)]
  return {
    id: Number(r.id), product: slug, name: p.name, as_of: asOf, target, weeks: r.weeks, price, other, qty, locked_at: r.locked_at,
    actual, profit: actual === null ? null : Math.round((price - other - actual) * qty),
    after: series.filter((w) => w.weekEnd > asOf && w.weekEnd <= target),
  }
}

async function body(req: Request): Promise<Row> {
  const input = await req.json().catch(() => null)
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new HttpError(422, '內容格式不對')
  return input
}

export async function handle(ctx: Context, req: Request): Promise<{ status: number; body: unknown; cache?: boolean }> {
  const { sql } = ctx
  const url = new URL(req.url)
  const path = url.pathname.replace(/^.*\/api\/v1(?=\/|$)/, '')
  const route = `${req.method} ${path}`
  const ok = (value: unknown) => ({ status: 200, body: value })
  const open = (value: unknown) => ({ status: 200, body: value, cache: true })
  const login = async () => {
    const id = await ctx.user(req)
    if (!id) throw new HttpError(401, '請先登入')
    return id
  }
  const admin = async () => {
    const id = await login()
    if (!(await sql`select 1 from public.push_admins where user_id = ${id}`).length) throw new HttpError(403, '這個帳號不是管理者')
    return id
  }

  try {
    // 官方資料：不用登入
    if (route === 'GET /products') return open(await overview(sql))
    if (route === 'GET /market/prices') return open(await market(sql, url))
    if (route === 'GET /market/forecast') return open(await prediction(sql, url))
    if (route === 'GET /market/closures') return open({ data: (await sql`select closure_date::text as date, array_agg(market_code order by market_code) as markets from agri.market_closures group by 1 order by 1`), meta: meta('market_closures') })
    if (route === 'GET /production/seedlings') return open(await seedlings(sql, url))
    if (route === 'GET /structure/annual') return open(await annual(sql, url))
    // 核准結果會變，不快取
    if (route === 'GET /risk/typhoons') return ok({ data: await EVENT(sql), meta: meta('typhoon_events') })
    if (route === 'GET /trade/imports') return open(await imports(sql, url))
    if (route === 'GET /intelligence/feed') return open(await feed(sql))
    const [, typhoon] = /^\/risk\/typhoons\/(\w+)\/impact$/.exec(path) ?? []
    if (typhoon && req.method === 'GET') return ok(await impact(sql, typhoon, url))
    const [, slug] = /^\/products\/(\w+)$/.exec(path) ?? []
    if (slug && req.method === 'GET') return open(await productDetail(sql, slug))

    // 登入後，只看得到自己的
    if (route === 'GET /me') {
      const id = await login()
      const [r] = await sql`select exists (select 1 from public.push_admins where user_id = ${id}) as admin`
      return ok({ data: { admin: r.admin } })
    }
    if (path === '/me/watchlist' && (req.method === 'GET' || req.method === 'PUT')) {
      const id = await login()
      if (req.method === 'PUT') {
        const { products } = await body(req)
        if (!Array.isArray(products) || products.length > 7) throw new HttpError(422, '商品清單格式不對')
        const list = [...new Set(products.map((s) => productOf(s).slug))]
        await sql`insert into agri.watchlists (user_id, products) values (${id}, ${list}) on conflict (user_id) do update set products = excluded.products, updated_at = now()`
      }
      const [r] = await sql`select products from agri.watchlists where user_id = ${id}`
      // 還沒設定過是 null，畫面會先顯示全部
      return ok({ data: r?.products ?? null })
    }
    if (route === 'GET /decision/replay') {
      await login()
      const p = productOf(url.searchParams.get('product'))
      const weeks = Number(url.searchParams.get('weeks') ?? 4)
      if (!Number.isInteger(weeks) || !finite(weeks, 1, STEPS)) throw new HttpError(422, '週數要在 1 到 12 之間')
      const asOf = checkAsOf(url.searchParams.get('as_of'), weeks)
      return ok({ data: { product: p.slug, as_of: asOf, ...(await snapshot(sql, p, asOf, weeks)) }, meta: { ...meta('market_prices'), data_mode: 'historical_replay', data_end: asOf } })
    }
    if (route === 'POST /decision/replay') {
      const id = await login()
      const b = await body(req)
      const p = productOf(b.product)
      if (!Number.isInteger(b.weeks) || !finite(b.weeks, 1, STEPS)) throw new HttpError(422, '週數要在 1 到 12 之間')
      if (!finite(b.price, 0.01, 100_000) || !finite(b.other, 0, 100_000) || !finite(b.qty, 1, 100_000_000)) throw new HttpError(422, '報價、其他成本或數量不對')
      const asOf = checkAsOf(b.as_of, b.weeks)
      await snapshot(sql, p, asOf, b.weeks)
      const [r] = await sql`
        insert into agri.replays (user_id, product_id, as_of, weeks, price, other, qty) values (${id}, ${p.id}, ${asOf}, ${b.weeks}, ${b.price}, ${b.other}, ${b.qty}) returning *`
      return ok({ data: await answer(sql, r), meta: { ...meta('market_prices'), data_mode: 'historical_replay' } })
    }
    if (route === 'GET /decision/replays') {
      const id = await login()
      const rows = await sql`select * from agri.replays where user_id = ${id} order by locked_at desc limit 10`
      return ok({ data: await Promise.all(rows.map((r) => answer(sql, r))) })
    }

    // 管理者
    if (route === 'GET /system/data-status') {
      await admin()
      return ok(await dataStatus(sql))
    }
    const [, event] = /^\/admin\/typhoons\/(\w+)\/review$/.exec(path) ?? []
    if (event && req.method === 'POST') {
      const id = await admin()
      const { status } = await body(req)
      if (!['APPROVED', 'REJECTED', 'PENDING_REVIEW'].includes(status)) throw new HttpError(422, '審核結果不對')
      const pending = status === 'PENDING_REVIEW'
      const rows = await sql`update agri.typhoon_events set review_status = ${status}, reviewed_by = ${pending ? null : id}, reviewed_at = ${pending ? null : new Date().toISOString()} where typhoon_id = ${event} returning typhoon_id`
      if (!rows.length) throw new HttpError(404, '沒有這個颱風')
      return ok({ data: await EVENT(sql) })
    }
    if (route === 'POST /admin/reload') {
      if (!(await ctx.isInternal(req))) await admin()
      const { table } = await body(req)
      if (typeof table !== 'string' || !Object.hasOwn(TABLES, table)) throw new HttpError(422, '沒有這張表')
      return ok({ data: { table, rows: await load(sql, table) } })
    }
    throw new HttpError(404, '沒有這個路徑')
  } catch (error) {
    if (error instanceof HttpError) return { status: error.status, body: { error: error.message } }
    throw error
  }
}
