import { isNative, syncNative } from './native'
import { getReminder, QUOTE_STORE, read, readIds, saveApproved } from './notices'

export const PUSH_API = 'https://bganqyvvmbccayqrviur.supabase.co/functions/v1/push'

/** on：App 關著也會通知；其餘是還不能通知的原因 */
export type PushState = 'on' | 'install' | 'denied' | 'unsupported' | 'error'

const isIos = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
const supported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window

const request = async (method: string, body?: unknown) => {
  const response = await fetch(PUSH_API, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  })
  if (!response.ok) throw new Error(`push ${response.status}`)
  return response.json()
}

let lastSent = ''
// 一次只跑一件，避免連按時重複訂閱或順序顛倒
let queue: Promise<unknown> = Promise.resolve()
const inTurn = <T>(run: () => Promise<T>): Promise<T> => {
  const next = queue.then(run)
  queue = next.catch(() => {})
  return next
}

/** 把目前的提醒設定和試算過的商品同步到推播後端；內容沒變就不送。 */
async function sync(): Promise<PushState | null> {
  const reminder = getReminder()
  if (!reminder) return null
  // 沒註冊成功時 ready 會一直等，所以先確認有註冊
  if (!(await navigator.serviceWorker.getRegistration())) throw new Error('service worker 沒有註冊')
  const registration = await navigator.serviceWorker.ready
  let subscription = await registration.pushManager.getSubscription()
  if (!subscription) {
    const { publicKey } = await request('GET')
    subscription = await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: publicKey })
  }
  const settings = { subscription, reminder, products: Object.keys(read<Record<string, unknown>>(QUOTE_STORE, {})), seen: readIds(new Date()) }
  const key = JSON.stringify(settings)
  if (key !== lastSent) {
    await request('POST', settings)
    lastSent = key
  }
  return 'on'
}

/** 要在按鈕的點擊事件裡呼叫，瀏覽器才會跳出「允許通知」。 */
export async function enablePush(): Promise<PushState | null> {
  if (isNative) return syncNative(true)
  if (!supported()) return isIos ? 'install' : 'unsupported'
  try {
    if ((await Notification.requestPermission()) !== 'granted') return 'denied'
    return await inTurn(sync)
  } catch (error) {
    console.error(error)
    return 'error'
  }
}

export const disablePush = () => inTurn(async () => {
  if (isNative) return void (await syncNative())
  if (!supported()) return
  lastSent = ''
  try {
    const subscription = await (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription()
    if (!subscription) return
    // 先在這台裝置停掉，後端就算沒連上，也不會再收到通知
    await subscription.unsubscribe()
    await request('DELETE', { endpoint: subscription.endpoint })
  } catch (error) {
    console.error(error)
  }
})

/** 取得核准過的風險消息；連不上就沿用上次的 */
export const refreshApproved = () => request('GET').then(({ approved }) => saveApproved(approved)).catch(console.error)

/** 開啟 App 或設定改變時呼叫。已允許通知才同步，不會主動跳出詢問。 */
export async function refreshPush(): Promise<PushState | null> {
  // 手機 App 沒設提醒時，也要更新桌面小工具
  if (isNative) return syncNative()
  if (!getReminder()) return null
  if (!supported()) return isIos ? 'install' : 'unsupported'
  if (Notification.permission !== 'granted') return 'denied'
  return inTurn(sync).catch((error) => {
    console.error(error)
    return 'error' as const
  })
}
