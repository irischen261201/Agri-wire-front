// 手機 App（Capacitor）專用：由手機自己排通知，並把內容交給桌面小工具。
import { App } from '@capacitor/app'
import { Capacitor, registerPlugin } from '@capacitor/core'
import { LocalNotifications } from '@capacitor/local-notifications'
import { allReadIds, approvedIds, getReminder, read, usedProducts, write } from './notices'
import { finishGoogle } from './session'
import { planNotifications, widgetTimeline, type Planned } from './plan'

export const isNative = Capacitor.isNativePlatform()

/** status 和 pin 只有 Android 有 */
export const QuoteWidget = registerPlugin<{
  update(options: { timeline: string }): Promise<void>
  status(): Promise<{ supported: boolean; placed: boolean }>
  pin(): Promise<void>
}>('QuoteWidget')
const PLAN_STORE = 'agri-wire-plan'
const SENT_STORE = 'agri-wire-sent'
const CHANNEL = 'quote'
const PAGES = ['quote-check', 'notices', 'reminder']

let lastKey = ''
let queue: Promise<unknown> = Promise.resolve()

async function sync(ask: boolean) {
  const now = new Date()
  const reminder = getReminder()
  const products = usedProducts()
  const approved = approvedIds()
  const readIds = allReadIds()

  const { display } = await (ask ? LocalNotifications.requestPermissions() : LocalNotifications.checkPermissions())
  const granted = display === 'granted'
  const key = JSON.stringify([reminder, products, approved, readIds, granted, now.toISOString().slice(0, 13)])
  if (key !== lastKey) {
    await QuoteWidget.update({ timeline: JSON.stringify(widgetTimeline(reminder, products, approved, readIds, now)) })

    // 上次排的通知中，時間已過的就是發過了
    const previous = read<Planned[]>(PLAN_STORE, [])
    const passed = previous.filter((p) => p.at <= now.getTime()).map((p) => p.id)
    const sent = [...new Set([...read<string[]>(SENT_STORE, []), ...passed])].slice(-100)
    const plan = granted ? planNotifications(reminder, products, approved, [...readIds, ...sent], now) : []

    const { notifications: pending } = await LocalNotifications.getPending()
    if (pending.length) await LocalNotifications.cancel({ notifications: pending.map(({ id }) => ({ id })) })
    if (plan.length) {
      if (Capacitor.getPlatform() === 'android') await LocalNotifications.createChannel({ id: CHANNEL, name: '報價前提醒', importance: 4 })
      await LocalNotifications.schedule({
        notifications: plan.map((p) => ({
          // 用時間當編號，同一時間的多則再往後加
          id: Math.floor(p.at / 3_600_000) * 10 + plan.filter((x) => x.at === p.at).indexOf(p),
          title: p.title,
          body: p.body,
          channelId: CHANNEL,
          // 不要求「鬧鐘」權限，可能比整點晚幾分鐘
          isExactNotification: false,
          schedule: { at: new Date(p.at), allowWhileIdle: true },
          extra: { notice: p.id },
        })),
      })
    }
    write(SENT_STORE, sent)
    write(PLAN_STORE, plan)

    // 讀過的消息，也從通知列收掉
    const { notifications: shown } = await LocalNotifications.getDeliveredNotifications()
    const old = shown.filter((n) => readIds.includes(n.data?.notice ?? n.extra?.notice))
    if (old.length) await LocalNotifications.removeDeliveredNotifications({ notifications: old })
    lastKey = key
  }
  return !reminder ? null : granted ? ('on' as const) : ('denied' as const)
}

/** ask：由使用者按下按鈕時才跳出「允許通知」 */
export function syncNative(ask = false) {
  const next = queue.then(() => sync(ask)).catch((error) => {
    console.error(error)
    return 'error' as const
  })
  queue = next
  return next
}

/** 從小工具、圖示選單（agriwire://notices）或通知打開時，換到指定畫面 */
export function onNativeOpen(go: (hash: string) => void) {
  const open = (url?: string) => {
    if (url?.startsWith('agriwire://login')) {
      void finishGoogle(url).then((hash) => { if (hash) go(hash) })
      return
    }
    const page = url?.replace(/^agriwire:\/\//, '').replace(/\/$/, '')
    if (page && PAGES.includes(page)) go(`#${page}`)
  }
  void App.addListener('appUrlOpen', ({ url }) => open(url))
  void App.getLaunchUrl().then((launch) => open(launch?.url))
  void LocalNotifications.addListener('localNotificationActionPerformed', () => go('#notices'))
}
