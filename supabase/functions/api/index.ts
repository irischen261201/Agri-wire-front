// /functions/v1/api/v1/…：官方資料不用登入；關注、重演和管理功能由 handler.ts 檢查登入，所以關閉 verify_jwt。
import postgres from 'npm:postgres@3.4.9'
import { handle, type Sql } from './handler.ts'

const sql = postgres(Deno.env.get('SUPABASE_DB_URL')!, { max: 4, idle_timeout: 20, prepare: false }) as unknown as Sql

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT',
  'Access-Control-Allow-Headers': 'content-type, authorization',
  'Access-Control-Max-Age': '86400',
}

async function user(req: Request) {
  const authorization = req.headers.get('authorization')
  if (!authorization?.startsWith('Bearer ')) return null
  const response = await fetch(`${Deno.env.get('SUPABASE_URL')}/auth/v1/user`, { headers: { authorization, apikey: Deno.env.get('SUPABASE_ANON_KEY')! } })
  if (response.status >= 500) throw new Error(`auth ${response.status}`)
  return response.ok ? ((await response.json()).id as string) : null
}

async function isInternal(req: Request) {
  const secret = req.headers.get('x-cron-secret')
  return secret !== null && secret === (await sql`select cron_secret from public.push_config`)[0].cron_secret
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors })
  try {
    const { status, body, cache } = await handle({ sql, user, isInternal }, req)
    return Response.json(body, { status, headers: { ...cors, 'Cache-Control': cache ? 'public, max-age=600' : 'no-store' } })
  } catch (error) {
    console.error(error)
    return Response.json({ error: '伺服器暫時有問題' }, { status: 503, headers: { ...cors, 'Cache-Control': 'no-store' } })
  }
})
