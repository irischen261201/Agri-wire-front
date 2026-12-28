// 每天由 pg_cron 呼叫，把資料送到備份專案（supabase/backup）。用排程密碼檢查，所以關閉 verify_jwt。
import postgres from 'npm:postgres@3.4.9'
import type { Sql } from '../api/handler.ts'
import { backup } from './send.ts'

const RECEIVER = 'https://obcbjfdhaskzkgyplumi.supabase.co/functions/v1/receive'
const sql = postgres(Deno.env.get('SUPABASE_DB_URL')!, { max: 2, idle_timeout: 20, prepare: false }) as unknown as Sql

Deno.serve(async (req) => {
  try {
    const secret = req.headers.get('x-cron-secret')
    if (secret === null || secret !== (await sql`select cron_secret from public.push_config`)[0].cron_secret) return new Response(null, { status: 401 })
    return Response.json(await backup(sql, (headers, body) => fetch(RECEIVER, { method: 'POST', headers, body })))
  } catch (error) {
    console.error(error)
    return Response.json({ error: 'backup failed' }, { status: 500 })
  }
})
