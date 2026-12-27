// 從 ETL repo 載入官方資料。MVP 的資料固定到 2026-11-30，所以固定讀同一個版本。
import type { Sql } from './handler.ts'

const COMMIT = 'd14d7cb5361277061759dc06ca6a9ffb4aeb6c85'
const BASE = `https://raw.githubusercontent.com/irischen261201/Agri-wire/${COMMIT}/etl/data/`

interface Table {
  /** 觀測日欄位或算式，給資料狀態頁算最新一筆 */
  observed?: string
  /** ETL repo 裡的路徑；`./` 開頭的放在這個 repo，和程式同一個版本 */
  path: string
  source: string
  mode: 'verified_live' | 'manual_verified'
  /** 原始檔抓取時間（bronze 資料夾名稱） */
  fetched?: string
}

/** 依外鍵順序載入 */
export const TABLES: Record<string, Table> = {
  products: { path: 'silver/products.csv', source: '專案主資料', mode: 'manual_verified' },
  markets: { path: 'silver/markets.csv', source: '專案主資料', mode: 'manual_verified' },
  countries: { path: 'silver/countries.csv', source: '財政部關務署', mode: 'manual_verified' },
  product_code_maps: { path: 'silver/product_code_maps.csv', source: '專案主資料', mode: 'manual_verified' },
  weather_stations: { path: 'silver/weather_stations.csv', source: '中央氣象署', mode: 'manual_verified' },
  weather_station_products: { path: 'silver/weather_station_products.csv', source: '農情統計', mode: 'manual_verified' },
  market_prices: { path: 'bronze/DS01/20261218T153351/market_prices.csv', source: '農業部農產品交易行情', mode: 'verified_live', observed: 'trade_date', fetched: '2026-12-18T15:33:51+08:00' },
  market_closures: { path: 'bronze/DS09/20261218T151734/market_closures.csv', source: '臺北市資料大平臺休市日', mode: 'verified_live', observed: 'closure_date', fetched: '2026-12-18T15:17:34+08:00' },
  seedling_reports: { path: 'silver/seedling_reports.csv', source: '農糧署供苗預警', mode: 'verified_live', observed: 'period_end', fetched: '2026-12-17T13:51:37+08:00' },
  typhoon_events: { path: 'silver/typhoon_events.csv', source: '中央氣象署颱風資料庫（人工抄錄）', mode: 'manual_verified', observed: 'd0_date', fetched: '2026-12-17T18:02:16+08:00' },
  typhoon_warning_snapshots: { path: 'silver/typhoon_warning_snapshots.csv', source: '中央氣象署颱風警報', mode: 'verified_live', observed: 'effective', fetched: '2026-12-17T17:40:45+08:00' },
  weather_daily: { path: 'silver/weather_daily.csv', source: '中央氣象署 CODiS', mode: 'manual_verified', observed: 'obs_date', fetched: '2026-12-17T16:13:17+08:00' },
  monthly_imports: { path: 'silver/monthly_imports.csv', source: '財政部關務署進口統計', mode: 'manual_verified', observed: 'trade_month', fetched: '2026-12-17T18:07:58+08:00' },
  crop_survey: { path: './crop_survey.csv', source: '農業部農情調查', mode: 'verified_live', observed: 'make_date(year, 12, 31)', fetched: '2026-12-28T04:13:37+08:00' },
  fruit_production: { path: './fruit_production.csv', source: '農業部臺灣地區果品生產概況', mode: 'verified_live', observed: 'make_date(year, 12, 31)', fetched: '2026-12-28T04:13:37+08:00' },
}

/** CSV 轉成物件；空欄位是 null。欄位可以用雙引號包住逗號與換行。 */
export function parseCsv(text: string): Record<string, string | null>[] {
  const rows: string[][] = []
  let row: string[] = []
  let cell = ''
  let quoted = false
  const s = text.replace(/^\uFEFF/, '')
  for (let i = 0; i < s.length; i++) {
    const c = s[i]
    if (quoted) {
      if (c !== '"') cell += c
      else if (s[i + 1] === '"') { cell += '"'; i++ } else quoted = false
    } else if (c === '"') quoted = true
    else if (c === ',') { row.push(cell); cell = '' }
    else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = '' }
    else if (c !== '\r') cell += c
  }
  if (cell || row.length) { row.push(cell); rows.push(row) }
  const [head, ...body] = rows
  return body.filter((r) => r.length === head.length).map((r) => Object.fromEntries(head.map((h, i) => [h, r[i] === '' ? null : r[i]])))
}

const BATCH = 5000

/** 載入一張表，回傳筆數。同一筆會更新，不會重複；颱風事件的核准結果不會被蓋掉。 */
export async function load(sql: Sql, name: string, read = async (path: string) => {
  const response = await fetch(path.startsWith('./') ? new URL(`../../data/${path}`, import.meta.url) : BASE + path)
  if (!response.ok) throw new Error(`etl ${path} ${response.status}`)
  return response.text()
}): Promise<number> {
  const table = TABLES[name]
  const rows = parseCsv(await read(table.path))
  if (!rows.length) throw new Error(`etl ${table.path} 沒有資料`)
  await sql.begin(async (tx) => {
    const columns = (await tx`select column_name from information_schema.columns where table_schema = 'agri' and table_name = ${name} order by ordinal_position`)
      .map((c) => c.column_name as string).filter((c) => c in rows[0] && !(name === 'typhoon_events' && c.startsWith('review')))
    const key = (await tx`
      select a.attname from pg_index i join pg_attribute a on a.attrelid = i.indrelid and a.attnum = any(i.indkey)
      where i.indrelid = ${`agri.${name}`}::regclass and i.indisprimary`).map((c) => c.attname as string)
    const updates = columns.filter((c) => !key.includes(c))
    const names = columns.map((c) => `"${c}"`).join(', ')
    for (let i = 0; i < rows.length; i += BATCH) {
      const part = rows.slice(i, i + BATCH).map((r) => Object.fromEntries(columns.map((c) => [c, r[c]])))
      await tx.unsafe(
        `insert into agri.${name} (${names}) select ${names} from jsonb_populate_recordset(null::agri.${name}, $1::text::jsonb)
         on conflict (${key.join(', ')}) do ${updates.length ? `update set ${updates.map((c) => `"${c}" = excluded."${c}"`).join(', ')}` : 'nothing'}`,
        [JSON.stringify(part)],
      )
    }
    await tx`
      insert into agri.data_loads (table_name, row_count, source_path) values (${name}, ${rows.length}, ${table.path})
      on conflict (table_name) do update set row_count = excluded.row_count, source_path = excluded.source_path, loaded_at = now()`
  })
  return rows.length
}
