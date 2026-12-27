// 推播核准：管理者用 Supabase 帳號登入，決定哪些風險消息可以發給使用者。
import type { SupabaseClient } from 'npm:@supabase/supabase-js@2'
import { riskNotices, taipeiToday } from './notices.ts'

export const PRODUCTS = ['CABBAGE', 'CHN_CABBAGE', 'CAULIFLOWER', 'SCALLION']

export async function approvedIds(db: SupabaseClient): Promise<string[]> {
  const { data, error } = await db.from('push_approvals').select('notice_id').eq('approved', true)
  if (error) throw error
  return data.map((r) => r.notice_id as string)
}

/** 沒登入或登入過期是 null；登入了但不是管理者是 false */
async function adminId(db: SupabaseClient, req: Request) {
  const token = /^Bearer (.+)$/.exec(req.headers.get('authorization') ?? '')?.[1]
  if (!token) return null
  const { data, error } = await db.auth.getUser(token)
  if (error || !data.user) return null
  const { data: admin, error: readError } = await db.from('push_admins').select('user_id').eq('user_id', data.user.id).maybeSingle()
  if (readError) throw readError
  return admin ? data.user.id : false
}

export async function handleAdmin(db: SupabaseClient, req: Request): Promise<{ body: unknown; status: number }> {
  const user = await adminId(db, req)
  if (user === null) return { body: { error: 'unauthorized' }, status: 401 }
  if (user === false) return { body: { error: 'forbidden' }, status: 403 }

  const notices = riskNotices(PRODUCTS, taipeiToday(new Date()))
  if (req.method === 'POST') {
    const input = await req.json().catch(() => null)
    const notice = notices.find((n) => n.id === input?.id)
    if (!notice || typeof input.approved !== 'boolean') return { body: { error: 'invalid request' }, status: 400 }
    const { error } = await db.from('push_approvals').upsert({
      notice_id: notice.id, title: notice.title, body: notice.body, approved: input.approved, decided_by: user, decided_at: new Date().toISOString(),
    })
    if (error) throw error
  } else if (req.method !== 'GET') return { body: { error: 'invalid request' }, status: 400 }

  const { data, error } = await db.from('push_approvals').select('notice_id, approved, decided_at')
  if (error) throw error
  const decided = new Map(data.map((r) => [r.notice_id, r]))
  return {
    body: { notices: notices.map((n) => ({ ...n, approved: decided.get(n.id)?.approved ?? null, decidedAt: decided.get(n.id)?.decided_at ?? null })) },
    status: 200,
  }
}
