// 備份專案：檢查簽章後先暫存，最後一次換上。中途失敗時，上一次的備份不受影響。
import type { Sql } from '../../../functions/api/handler.ts'

const MAX_AGE = 10 * 60_000

export async function receive(sql: Sql, req: Request): Promise<Response> {
  const [run, table, part, signature] = ['x-run', 'x-table', 'x-part', 'x-signature'].map((name) => req.headers.get(name) ?? '')
  const body = await req.text()
  const [config] = await sql`select public_key from backup.config`
  if (!config || !(Math.abs(Date.now() - Date.parse(run)) < MAX_AGE)) return new Response(null, { status: 401 })
  const key = await crypto.subtle.importKey('jwk', config.public_key, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify'])
  let valid = false
  try {
    valid = await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, key, Uint8Array.from(atob(signature), (c) => c.charCodeAt(0)), new TextEncoder().encode(`${run}\n${table}\n${part}\n${body}`))
  } catch { /* 簽章格式不對 */ }
  if (!valid) return new Response(null, { status: 401 })

  if (table) await sql`insert into backup.incoming (run, table_name, part, rows) values (${run}, ${table}, ${Number(part)}, ${body}::text::jsonb)`
  else await sql`select backup.apply(${run}, ${body}::text::jsonb)`
  return Response.json({ ok: true })
}
