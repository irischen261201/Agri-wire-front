// 把正式資料庫複製到備份專案。每一段都用私鑰簽章，備份專案只有公鑰，所以兩邊都不用存對方的密碼。
import type { Sql } from '../api/handler.ts'

/** 要備份的表和讀法。順序就是寫入順序（外鍵）；push_config 和 push_subscriptions 含推播金鑰，不備份 */
export const SOURCES: Record<string, string> = {
  ...Object.fromEntries([
    'products', 'markets', 'countries', 'product_code_maps', 'weather_stations', 'weather_station_products', 'market_prices', 'market_closures',
    'seedling_reports', 'typhoon_events', 'typhoon_warning_snapshots', 'weather_daily', 'monthly_imports', 'crop_survey', 'fruit_production',
    'data_loads', 'watchlists', 'replays',
  ].map((name) => [`agri.${name}`, `select * from agri.${name}`])),
  'public.push_approvals': 'select * from public.push_approvals',
  'public.push_admins': 'select * from public.push_admins',
  // 只留帳號清單，不含密碼
  'backup.accounts': `select id, email::text, created_at, array(select provider from auth.identities where user_id = u.id order by provider) as providers from auth.users u`,
}

const PART = 5000
const ALGORITHM = { name: 'ECDSA', namedCurve: 'P-256' }

/** 第一次執行時產生金鑰，私鑰只留在正式資料庫 */
export async function signingKey(sql: Sql) {
  const [saved] = await sql`select private_key from public.backup_config`
  if (saved) return crypto.subtle.importKey('jwk', saved.private_key, ALGORITHM, false, ['sign'])
  const pair = await crypto.subtle.generateKey(ALGORITHM, true, ['sign', 'verify'])
  const [privateKey, publicKey] = await Promise.all([pair.privateKey, pair.publicKey].map((key) => crypto.subtle.exportKey('jwk', key)))
  await sql`insert into public.backup_config (private_key, public_key) values (${JSON.stringify(privateKey)}::text::jsonb, ${JSON.stringify(publicKey)}::text::jsonb)`
  return pair.privateKey
}

export async function backup(sql: Sql, send: (headers: Record<string, string>, body: string) => Promise<Response>) {
  const key = await signingKey(sql)
  const run = new Date().toISOString()
  const post = async (table: string, part: number, body: string) => {
    const signature = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, new TextEncoder().encode(`${run}\n${table}\n${part}\n${body}`))
    const response = await send({ 'x-run': run, 'x-table': table, 'x-part': String(part), 'x-signature': btoa(String.fromCharCode(...new Uint8Array(signature))) }, body)
    if (!response.ok) throw new Error(`backup ${table || 'apply'} ${response.status} ${await response.text()}`)
  }
  const manifest: { table: string; rows: number; hash: string | null }[] = []
  // 同一個時間點的資料，備份途中有人更新也不會前後不一致
  await sql.begin(async (tx) => {
    await tx.unsafe('set transaction isolation level repeatable read, read only')
    for (const [table, query] of Object.entries(SOURCES)) {
      const [{ rows, hash }] = await tx.unsafe(`select count(*)::int as rows, md5(string_agg(t::text, E'\\n' order by t::text collate "C")) as hash from (${query}) t`)
      manifest.push({ table, rows, hash })
      for (let part = 0; part * PART < rows; part++) {
        const [{ body }] = await tx.unsafe(`select jsonb_agg(t)::text as body from (select * from (${query}) q order by q::text collate "C" limit ${PART} offset ${part * PART}) t`)
        await post(table, part, body)
      }
    }
  })
  await post('', 0, JSON.stringify(manifest))
  return { run, tables: manifest.length, rows: manifest.reduce((sum, t) => sum + t.rows, 0) }
}
