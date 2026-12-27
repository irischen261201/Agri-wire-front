import assert from 'node:assert/strict'
import { test } from 'node:test'
import { approvedIds, handleAdmin } from '../supabase/functions/push/admin.ts'

type Approval = { notice_id: string; approved: boolean; decided_at: string }

/** 只模擬 admin.ts 用到的查詢 */
function fakeDb(rows: Approval[]) {
  return {
    auth: { getUser: async (token: string) => (token === 'bad' ? { data: { user: null }, error: new Error('expired') } : { data: { user: { id: token } }, error: null }) },
    from: (table: string) => table === 'push_admins'
      ? { select: () => ({ eq: (_: string, id: string) => ({ maybeSingle: async () => ({ data: id === 'boss' ? { user_id: id } : null, error: null }) }) }) }
      : {
          select: () => Object.assign(Promise.resolve({ data: rows, error: null }), { eq: async () => ({ data: rows.filter((r) => r.approved), error: null }) }),
          upsert: async (row: Approval) => {
            rows.splice(0, rows.length, ...rows.filter((r) => r.notice_id !== row.notice_id), row)
            return { error: null }
          },
        },
  } as never
}
const request = (token?: string, body?: unknown) => new Request('https://x/push/admin', {
  method: body ? 'POST' : 'GET',
  headers: token ? { authorization: `Bearer ${token}` } : {},
  body: body ? JSON.stringify(body) : undefined,
})

test('沒登入、登入過期、不是管理者都不能看也不能核准', async () => {
  const rows: Approval[] = []
  const body = { id: 'seed-CABBAGE-2026-11-29', approved: true }
  assert.equal((await handleAdmin(fakeDb(rows), request())).status, 401)
  assert.equal((await handleAdmin(fakeDb(rows), request('bad', body))).status, 401)
  assert.equal((await handleAdmin(fakeDb(rows), request('guest', body))).status, 403)
  assert.equal(rows.length, 0)
})

test('管理者可以核准和停發，不存在的消息不能核准', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: new Date('2026-12-28T02:00:00Z') })
  const rows: Approval[] = []
  const db = fakeDb(rows)
  const list = async (body?: unknown) => (await handleAdmin(db, request('boss', body))).body as { notices: { id: string; approved: boolean | null }[] }
  const first = await list()
  assert.ok(first.notices.length > 0)
  assert.ok(first.notices.every((n) => n.approved === null))

  const id = first.notices[0].id
  assert.equal((await list({ id, approved: true })).notices[0].approved, true)
  assert.deepEqual(await approvedIds(db), [id])
  assert.equal((await list({ id, approved: false })).notices[0].approved, false)
  assert.deepEqual(await approvedIds(db), [])
  assert.equal((await handleAdmin(db, request('boss', { id: 'seed-X', approved: true }))).status, 400)
  assert.equal((await handleAdmin(db, request('boss', { id, approved: 'yes' }))).status, 400)
})
