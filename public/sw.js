// 離線可開（先連網路，斷線才用快取），並接收推播、更新圖示上的數字。
const CACHE = 'agri-wire-v1'

self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('agri-wire-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return
  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response.ok) {
          const copy = response.clone()
          event.waitUntil(caches.open(CACHE).then((cache) => cache.put(request, copy)))
        }
        return response
      })
      .catch(async () => (await caches.match(request)) ?? Response.error()),
  )
})

async function syncBadge() {
  if (!('setAppBadge' in navigator)) return
  const count = (await self.registration.getNotifications()).length
  await (count ? navigator.setAppBadge(count) : navigator.clearAppBadge()).catch(() => {})
}

// 內容格式：{ "id": "...", "title": "...", "body": "..." }
self.addEventListener('push', (event) => {
  let message = {}
  try {
    message = event.data?.json() ?? {}
  } catch {
    message = { body: event.data?.text() }
  }
  event.waitUntil(
    self.registration
      .showNotification(message.title ?? '報價前檢查', {
        body: message.body ?? '有新的風險消息',
        tag: message.id,
        icon: './icons/icon-192.png',
      })
      .then(syncBadge),
  )
})

self.addEventListener('notificationclose', (event) => event.waitUntil(syncBadge()))
self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  event.waitUntil(
    (async () => {
      await syncBadge()
      const [open] = await self.clients.matchAll({ type: 'window' })
      if (open) return open.focus()
      return self.clients.openWindow(new URL('./#quote-check', self.registration.scope))
    })(),
  )
})
