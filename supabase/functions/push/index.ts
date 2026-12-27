// GET 取得公鑰；POST 訂閱或更新；DELETE 取消；帶 x-cron-secret 的 POST 是每小時的定時發送。
// /push/admin 是推播核准，只給 push_admins 裡的帳號使用（見 admin.ts）。
// 開放給未登入的瀏覽器使用，所以關閉 verify_jwt，由這裡自行檢查內容。
import { createClient } from 'npm:@supabase/supabase-js@2'
import webpush from 'npm:web-push@3.6.7'
import { approvedIds, handleAdmin, PRODUCTS } from './admin.ts'
import { buildNotices, DEFAULT_HOUR, taipeiHour, taipeiToday, type Notice } from './notices.ts'

const SITE = 'https://irischen261201.github.io/Agri-wire-front/'
const MAX_SUBSCRIPTIONS = 5000
// 只送往瀏覽器廠商的推播主機，避免被拿來對任意網址發請求
const PUSH_HOSTS = /^(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|([a-z0-9-]+\.)+push\.apple\.com|([a-z0-9-]+\.)+notify\.windows\.com)$/

const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, DELETE',
  'Access-Control-Allow-Headers': 'content-type, authorization',
}
const reply = (body: unknown, status = 200) => Response.json(body, { status, headers: cors })

interface Row {
  endpoint: string
  p256dh: string
  auth: string
  quote_day: number
  lead_days: number
  products: string[]
  sent: string[]
}

async function loadConfig() {
  const read = async () => {
    const { data, error } = await db.from('push_config').select('*').single()
    if (error) throw error
    return data
  }
  let config = await read()
  if (!config.vapid_public) {
    const keys = webpush.generateVAPIDKeys()
    // 只在還沒有金鑰時寫入；同時有兩個請求時，兩邊都改用先寫入的那一組
    const { error } = await db.from('push_config').update({ vapid_public: keys.publicKey, vapid_private: keys.privateKey }).eq('id', 1).is('vapid_public', null)
    if (error) throw error
    config = await read()
  }
  webpush.setVapidDetails(SITE, config.vapid_public, config.vapid_private)
  return config as { cron_secret: string; vapid_public: string }
}

/** 送出一則；訂閱已失效就刪掉。回傳是否送達推播主機。 */
async function send(row: Pick<Row, 'endpoint' | 'p256dh' | 'auth'>, notice: Notice) {
  try {
    await webpush.sendNotification({ endpoint: row.endpoint, keys: { p256dh: row.p256dh, auth: row.auth } }, JSON.stringify(notice), { TTL: 43_200, timeout: 10_000 })
    return true
  } catch (error) {
    const status = (error as { statusCode?: number }).statusCode
    console.error('push failed', new URL(row.endpoint).host, status ?? error)
    if (status === 404 || status === 410) await db.from('push_subscriptions').delete().eq('endpoint', row.endpoint)
    return false
  }
}

/** 每小時執行一次，只處理選了這個鐘點的訂閱 */
async function sendDue() {
  const now = new Date()
  const today = taipeiToday(now)
  const hour = taipeiHour(now)
  const approved = await approvedIds(db)
  let delivered = 0
  let failed = 0
  let after = ''
  while (true) {
    const { data, error } = await db.from('push_subscriptions').select('*').eq('notify_hour', hour).gt('endpoint', after).order('endpoint').limit(50)
    if (error) throw error
    if (!data.length) return { delivered, failed }
    after = data[data.length - 1].endpoint
    await Promise.all((data as Row[]).map(async (row) => {
      const done: string[] = []
      for (const notice of buildNotices({ day: row.quote_day, lead: row.lead_days }, row.products, approved, today)) {
        if (row.sent.includes(notice.id)) continue
        if (await send(row, notice)) {
          done.push(notice.id)
          delivered++
        } else failed++
      }
      if (done.length) {
        const { error } = await db.from('push_subscriptions').update({ sent: [...row.sent, ...done].slice(-50) }).eq('endpoint', row.endpoint)
        if (error) console.error('save sent failed', error.message)
      }
    }))
  }
}

const text = (v: unknown, max: number): v is string => typeof v === 'string' && v.length > 0 && v.length <= max
const whole = (v: unknown, min: number, max: number): v is number => Number.isInteger(v) && (v as number) >= min && (v as number) <= max

function allowed(endpoint: unknown): endpoint is string {
  if (!text(endpoint, 1000)) return false
  try {
    const url = new URL(endpoint)
    return url.protocol === 'https:' && !url.port && PUSH_HOSTS.test(url.hostname)
  } catch {
    return false
  }
}

async function subscribe(body: Record<string, any>) {
  const { subscription, reminder } = body
  // 舊版網頁不會送鐘點
  const hour = reminder?.hour ?? DEFAULT_HOUR
  const products = Array.isArray(body.products) ? PRODUCTS.filter((p) => body.products.includes(p)) : []
  const seen = Array.isArray(body.seen) ? body.seen.filter((x: unknown) => text(x, 60)).slice(0, 10) : []
  if (!allowed(subscription?.endpoint) || !text(subscription.keys?.p256dh, 200) || !text(subscription.keys?.auth, 100) || !whole(reminder?.day, 1, 28) || !whole(reminder?.lead, 1, 7) || !whole(hour, 0, 23)) {
    return reply({ error: 'invalid request' }, 400)
  }

  const { data: old, error: readError } = await db.from('push_subscriptions').select('sent').eq('endpoint', subscription.endpoint).maybeSingle()
  if (readError) throw readError
  if (!old) {
    const { count, error } = await db.from('push_subscriptions').select('endpoint', { count: 'exact', head: true })
    if (error) throw error
    if ((count ?? 0) >= MAX_SUBSCRIPTIONS) return reply({ error: 'full' }, 503)
  }

  const row = {
    endpoint: subscription.endpoint as string,
    p256dh: subscription.keys.p256dh as string,
    auth: subscription.keys.auth as string,
    quote_day: reminder.day as number,
    lead_days: reminder.lead as number,
    notify_hour: hour as number,
    products,
    // 在 App 裡按過「知道了」的消息，不再推播
    sent: [...new Set([...(old?.sent ?? []), ...seen])].slice(-50),
    updated_at: new Date().toISOString(),
  }
  const { error } = await db.from('push_subscriptions').upsert(row)
  if (error) throw error
  if (old) return reply({ ok: true })
  // 第一次開啟時馬上送一則，讓使用者確認真的收得到
  const ok = await send(row, { id: 'welcome', title: '提醒已開啟', body: `每月 ${row.quote_day} 日報價前 ${row.lead_days} 天，${row.notify_hour}:00 會在這裡提醒你。` })
  return reply({ ok }, ok ? 200 : 502)
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors })
  try {
    if (new URL(req.url).pathname.endsWith('/admin')) {
      const { body, status } = await handleAdmin(db, req)
      return reply(body, status)
    }
    const config = await loadConfig()
    if (req.method === 'GET') return reply({ publicKey: config.vapid_public, approved: await approvedIds(db) })

    const secret = req.headers.get('x-cron-secret')
    if (secret !== null) return secret === config.cron_secret ? reply(await sendDue()) : reply({ error: 'forbidden' }, 403)

    const body = await req.json().catch(() => null)
    if (!body || typeof body !== 'object') return reply({ error: 'invalid request' }, 400)
    if (req.method === 'POST') return await subscribe(body)
    if (req.method === 'DELETE' && text(body.endpoint, 1000)) {
      const { error } = await db.from('push_subscriptions').delete().eq('endpoint', body.endpoint)
      if (error) throw error
      return reply({ ok: true })
    }
    return reply({ error: 'invalid request' }, 400)
  } catch (error) {
    console.error(error)
    return reply({ error: 'server error' }, 500)
  }
})
