// 只收正式專案簽過章的資料，所以關閉 verify_jwt。
import postgres from 'npm:postgres@3.4.9'
import type { Sql } from '../../../functions/api/handler.ts'
import { receive } from './receive.ts'

const sql = postgres(Deno.env.get('SUPABASE_DB_URL')!, { max: 2, idle_timeout: 20, prepare: false }) as unknown as Sql

Deno.serve(async (req) => {
  try {
    return await receive(sql, req)
  } catch (error) {
    console.error(error)
    return Response.json({ error: 'receive failed' }, { status: 500 })
  }
})
