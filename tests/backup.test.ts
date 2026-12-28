// 需要 PostgreSQL：BACKUP_TEST_URL=postgres://…@localhost/… npm test。會重建 agri_from、agri_to 兩個資料庫。
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { after, before, describe, test } from 'node:test'
import postgres from 'postgres'
import type { Sql } from '../supabase/functions/api/handler.ts'
import { load, TABLES } from '../supabase/functions/api/load.ts'
import { receive } from '../supabase/backup/functions/receive/receive.ts'
import { backup, signingKey, SOURCES } from '../supabase/functions/backup/send.ts'

const { BACKUP_TEST_URL, ETL_DATA } = process.env

describe('備份', { skip: !BACKUP_TEST_URL || !ETL_DATA }, () => {
  const user = '00000000-0000-0000-0000-000000000001'
  const clients: ReturnType<typeof postgres>[] = []
  let from: Sql
  let to: Sql
  const file = (path: string) => readFile(new URL(`../supabase/${path}`, import.meta.url), 'utf8')
  const send = (headers: Record<string, string>, body: string) => receive(to, new Request('https://x/', { method: 'POST', headers, body }))

  before(async () => {
    assert.match(new URL(BACKUP_TEST_URL!).hostname, /^(localhost|127\.0\.0\.1)$/, '只能用本機資料庫')
    const root = postgres(BACKUP_TEST_URL!, { onnotice: () => {} })
    clients.push(root)
    for (const name of ['agri_from', 'agri_to']) {
      await root.unsafe(`drop database if exists ${name} with (force)`)
      await root.unsafe(`create database ${name}`)
      const url = new URL(BACKUP_TEST_URL!)
      url.pathname = `/${name}`
      const client = postgres(url.href, { prepare: false, onnotice: () => {} })
      clients.push(client)
      await client.unsafe(`create schema auth; create table auth.users (id uuid primary key, email varchar, created_at timestamptz);
        create table auth.identities (user_id uuid, provider text);
        do $$ begin create role anon; exception when duplicate_object then null; end $$; do $$ begin create role authenticated; exception when duplicate_object then null; end $$; do $$ begin create role service_role; exception when duplicate_object then null; end $$;`)
      for (const m of ['20261228000000_push_approval', '20261228100000_data_api', '20261228110000_agri_rls', '20261228120000_production']) await client.unsafe(await file(`migrations/${m}.sql`))
    }
    from = clients[1] as unknown as Sql
    to = clients[2] as unknown as Sql
    await from.unsafe((await file('migrations/20261228130000_backup.sql')).split('-- 每天')[0])
    await to.unsafe(await file('backup/schema.sql'))
    const read = (path: string) => (path.startsWith('./') ? file(`data/${path}`) : readFile(`${ETL_DATA}/${path}`, 'utf8'))
    for (const name of Object.keys(TABLES)) await load(from, name, read)
    await from.unsafe(`insert into auth.users values ('${user}', 'a@example.test', now()); insert into auth.identities values ('${user}', 'google'), ('${user}', 'email');
      insert into public.push_admins values ('${user}'); insert into public.push_approvals values ('n1', '標題', '內容,"引號"', true, '${user}');
      insert into agri.replays (user_id, product_id, as_of, weeks, price, other, qty) select '${user}', product_id, '2026-11-01', 4, 30.50, 2, 100 from agri.products limit 3`)
    await signingKey(from)
    const [{ public_key: key }] = await from`select public_key from public.backup_config`
    await to`insert into backup.config (public_key) values (${JSON.stringify(key)}::text::jsonb)`
  })
  after(() => Promise.all(clients.map((c) => c.end())))

  test('每張表都複製過去，重跑會換成最新內容', async () => {
    const first = await backup(from, send)
    assert.equal(first.tables, Object.keys(SOURCES).length)
    assert.equal((await to`select count(*)::int as n from agri.market_prices`)[0].n, 28201)
    assert.deepEqual((await to`select email, providers from backup.accounts`)[0], { email: 'a@example.test', providers: ['email', 'google'] })
    await from`delete from agri.replays where id = 1`
    await backup(from, send)
    assert.equal((await to`select count(*)::int as n from agri.replays`)[0].n, 2)
    assert.deepEqual((await to`select jsonb_array_length(rows) as n from backup.history where table_name = 'agri.replays' order by run`).map((r) => r.n), [3, 2])
    assert.equal((await to`select count(*)::int as n from backup.incoming`)[0].n, 0)
  })

  test('內容被改過或簽章不對就拒收', async () => {
    const answers: number[] = []
    await assert.rejects(backup(from, async (headers, body) => {
      const response = await send(headers, `${body} `)
      answers.push(response.status)
      return response
    }))
    assert.deepEqual(answers, [401])
    assert.equal((await send({}, '')).status, 401)
    assert.equal((await send({ 'x-run': new Date().toISOString(), 'x-signature': '%%' }, '')).status, 401)
  })

  test('少了一段或官方資料變空時，保留上一次的備份', async () => {
    await assert.rejects(backup(from, (headers, body) => (headers['x-table'] === 'agri.market_prices' && headers['x-part'] === '1' ? Promise.resolve(new Response()) : send(headers, body))), /和正式資料庫不同/)
    await from`delete from agri.market_closures`
    await assert.rejects(backup(from, send), /是空的/)
    assert.equal((await to`select count(*)::int as n from agri.market_closures`)[0].n, 438)
    assert.equal((await to`select count(*)::int as n from agri.market_prices`)[0].n, 28201)
  })
})
