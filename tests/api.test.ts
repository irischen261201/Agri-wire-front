// 需要 PostgreSQL 和 ETL repo：DATABASE_URL=… ETL_DATA=…/etl/data npm test。沒有設定時只跑不用資料庫的部分。
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { after, before, describe, test } from 'node:test'
import postgres from 'postgres'
import risk from '../src/data/risk.json' with { type: 'json' }
import { forecast } from '../supabase/functions/api/forecast.ts'
import { handle, type Sql } from '../supabase/functions/api/handler.ts'
import { load, parseCsv, TABLES } from '../supabase/functions/api/load.ts'

const { DATABASE_URL, ETL_DATA } = process.env

test('CSV：引號裡的逗號、換行和空欄位', () => {
  assert.deepEqual(parseCsv('\uFEFFa,b,c\r\n1,"x,""y""\nz",\n'), [{ a: '1', b: 'x,"y"\nz', c: null }])
})

test('預測：資料不夠時不給範圍', () => {
  assert.deepEqual(forecast([{ weekEnd: '2026-11-29', price: 10 }]), [])
})

describe('API', { skip: !DATABASE_URL || !ETL_DATA }, () => {
  const boss = '00000000-0000-0000-0000-000000000001'
  const shop = '00000000-0000-0000-0000-000000000002'
  let sql: Sql
  let close: () => Promise<void>
  const call = async (method: string, path: string, user?: string, body?: unknown) => {
    const request = new Request(`https://x/functions/v1/api/v1${path}`, { method, headers: user ? { authorization: user } : {}, body: body === undefined ? undefined : JSON.stringify(body) })
    const { status, body: result } = await handle({ sql, user: async (r) => r.headers.get('authorization'), isInternal: async () => false }, request)
    return { status, ...(JSON.parse(JSON.stringify(result)) as { data: any; meta: any; error?: string }) }
  }

  before(async () => {
    // 這個測試會清空資料庫
    assert.match(new URL(DATABASE_URL!).hostname, /^(localhost|127\.0\.0\.1)$/, '只能用本機資料庫')
    const client = postgres(DATABASE_URL!, { prepare: false, onnotice: () => {} })
    sql = client as unknown as Sql
    close = () => client.end()
    await sql.unsafe(`drop schema if exists agri cascade; drop table if exists public.push_admins; drop schema if exists auth cascade;
      create schema auth; create table auth.users (id uuid primary key); create table public.push_admins (user_id uuid primary key);
      insert into auth.users values ('${boss}'), ('${shop}'); insert into public.push_admins values ('${boss}');`)
    for (const file of ['20261228100000_data_api', '20261228110000_agri_rls', '20261228120000_production']) await sql.unsafe(await readFile(new URL(`../supabase/migrations/${file}.sql`, import.meta.url), 'utf8'))
    const read = (path: string) => readFile(path.startsWith('./') ? new URL(`../supabase/data/${path}`, import.meta.url) : `${ETL_DATA}/${path}`, 'utf8')
    for (const name of Object.keys(TABLES)) await load(sql, name, read)
  })
  after(() => close())

  test('載入筆數和檔案相同，重跑不會重複', async () => {
    const rows = async () => Object.fromEntries((await call('GET', '/system/data-status', boss)).data.map((t: any) => [t.table, t.rows]))
    const first = await rows()
    assert.deepEqual(first, { products: 7, markets: 2, countries: 23, product_code_maps: 68, weather_stations: 7, weather_station_products: 10, market_prices: 28201, market_closures: 438, seedling_reports: 180, typhoon_events: 14, typhoon_warning_snapshots: first.typhoon_warning_snapshots, weather_daily: 7455, monthly_imports: 876, crop_survey: 5792, fruit_production: 36 })
    await load(sql, 'market_closures', (path) => readFile(`${ETL_DATA}/${path}`, 'utf8'))
    assert.deepEqual(await rows(), first)
  })

  test('預測和網頁內建的 risk.json 一致', async () => {
    for (const [slug, id] of [['cabbage', 'CABBAGE'], ['chinese_cabbage', 'CHN_CABBAGE'], ['cauliflower', 'CAULIFLOWER'], ['scallion', 'SCALLION'], ['sweet_orange', 'ORANGE'], ['apple', 'APPLE'], ['cherry', 'CHERRY']] as const) {
      const { data } = await call('GET', `/market/forecast?product=${slug}`)
      const expected = risk.products[id]
      assert.deepEqual(data.history.map((w: any) => [w.weekEnd, w.price]), expected.history)
      data.weeks.forEach((w: any, i: number) => {
        const e = expected.forecast[i]
        assert.equal(w.weekEnd, e.weekEnd)
        assert.equal(w.tests, e.tests)
        // 這裡從四捨五入後的週均價算起，容許些微差異
        for (const key of ['price', 'low', 'high'] as const) assert.ok(Math.abs(w[key] - e[key]) <= 0.02 * e[key] + 0.1, `${slug} ${w.weekEnd} ${key} ${w[key]} ${e[key]}`)
      })
    }
  })

  test('七項商品都有行情、預測和總覽', async () => {
    const { data } = await call('GET', '/products')
    assert.equal(data.length, 7)
    for (const p of data) {
      const ahead = (await call('GET', `/market/forecast?product=${p.slug}`)).data.weeks
      assert.ok(ahead.length >= 8, `${p.slug} ${ahead.length}`)
      assert.ok(ahead.every((w: any) => w.low <= w.price * 1.2 && w.low < w.high), p.slug)
    }
    assert.equal((await call('GET', '/market/prices?product=banana')).status, 422)
    assert.equal((await call('GET', '/market/prices?product=toString')).status, 422)
  })

  test('蘋果進口線以對照表為準', async () => {
    const { data } = await call('GET', '/market/prices?product=apple')
    assert.equal(data.codes.find((c: any) => c.code === 'X59')?.role, 'import_line')
  })

  test('關注清單只看得到自己的', async () => {
    assert.equal((await call('GET', '/me/watchlist')).status, 401)
    assert.deepEqual((await call('PUT', '/me/watchlist', shop, { products: ['apple', 'apple', 'cabbage'] })).data, ['apple', 'cabbage'])
    assert.equal((await call('GET', '/me/watchlist', boss)).data, null)
    assert.equal((await call('PUT', '/me/watchlist', shop, { products: ['x'] })).status, 422)
  })

  test('重演：鎖定前看不到之後的行情，算法 40／2／5000', async () => {
    const before = await call('GET', '/decision/replay?product=cabbage&as_of=2026-06-07&weeks=4', shop)
    assert.equal(before.data.history.at(-1).weekEnd, '2026-06-07')
    assert.equal(before.data.weeks.length, 4)
    assert.equal(JSON.stringify(before.data).includes('"actual"'), false)
    const locked = (await call('POST', '/decision/replay', shop, { product: 'cabbage', as_of: '2026-06-07', weeks: 4, price: 40, other: 2, qty: 5000 })).data
    assert.equal(locked.target, '2026-07-05')
    assert.equal(locked.profit, Math.round((40 - 2 - locked.actual) * 5000))
    assert.equal((await call('GET', '/decision/replays', shop)).data.length, 1)
    assert.equal((await call('GET', '/decision/replays', boss)).data.length, 0)
    for (const bad of [{ as_of: '2026-06-08' }, { as_of: '2026-11-22' }, { qty: 0 }, { other: -1 }, { weeks: 1.5 }, { price: '40' }]) {
      assert.equal((await call('POST', '/decision/replay', shop, { product: 'cabbage', as_of: '2026-06-07', weeks: 4, price: 40, other: 2, qty: 5000, ...bad })).status, 422, JSON.stringify(bad))
    }
  })

  test('颱風要核准才能看影響，只有管理者能核准，重新載入不會蓋掉', async () => {
    assert.equal((await call('GET', '/risk/typhoons/202511/impact')).status, 409)
    assert.equal((await call('POST', '/admin/typhoons/202511/review', shop, { status: 'APPROVED' })).status, 403)
    assert.equal((await call('POST', '/admin/typhoons/202511/review', undefined, { status: 'APPROVED' })).status, 401)
    assert.equal((await call('POST', '/admin/typhoons/202511/review', boss, { status: 'APPROVED' })).status, 200)
    await load(sql, 'typhoon_events', (path) => readFile(`${ETL_DATA}/${path}`, 'utf8'))
    const { data } = await call('GET', '/risk/typhoons/202511/impact?product=scallion')
    assert.equal(data.windows.length, 4)
    assert.ok(data.windows.every((w: any) => w.price > 0))
    assert.ok(data.weather.length > 0)
    assert.equal((await call('GET', '/risk/typhoons/202506/impact')).status, 409)
    assert.equal((await call('GET', '/risk/typhoons/999/impact')).status, 404)
  })

  test('進口：占比加起來是 1；高麗菜不做', async () => {
    const { data } = await call('GET', '/trade/imports?product=apple')
    assert.ok(Math.abs(data.countries.reduce((s: number, c: any) => s + c.share, 0) - 1) < 1e-9)
    assert.equal(data.months.at(-1).month, '2026-11')
    assert.equal((await call('GET', '/trade/imports?product=cabbage')).data, null)
  })

  test('年度產量：柳橙和官方總計一致，占比加起來是 1，櫻桃沒有國內生產', async () => {
    const { data, meta } = await call('GET', '/structure/annual?product=sweet_orange')
    assert.deepEqual(data.years.map((y: any) => [y.year, y.kg, Math.round(y.planted_ha * 100) / 100]), [[2024, 98246189, 4651.92], [2025, 91242135, 4687.61]])
    assert.ok(data.years.every((y: any) => y.kg_per_tree > 15 && y.kg_per_tree < 60))
    assert.equal(data.seasons.length, 0)
    assert.equal(data.townships[0].name, '雲林縣古坑鄉')
    assert.equal(meta.sources.length, 2)
    const cabbage = (await call('GET', '/structure/annual?product=cabbage')).data
    assert.ok(Math.abs(cabbage.counties.reduce((s: number, c: any) => s + c.share, 0) - 1) < 1e-9)
    assert.equal(cabbage.seasons.length, 6)
    assert.equal(cabbage.years[0].planted_trees, null)
    assert.equal((await call('GET', '/structure/annual?product=cherry')).data, null)
  })

  test('情報卡都有來源和觀測日', async () => {
    const { data } = await call('GET', '/intelligence/feed')
    assert.ok(data.length >= 5)
    assert.ok(data.every((c: any) => c.source && c.observed && c.title))
    if (process.env.SHOW) console.log(data.map((c: any) => `${c.category}｜${c.title}｜${c.body}｜${c.observed}`).join('\n'))
  })
})
