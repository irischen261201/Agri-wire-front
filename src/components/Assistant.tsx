import { useEffect, useState } from 'react'
import { currentNotices, markRead, onNoticesChange } from '../data/notices'
import { refreshApproved, refreshPush } from '../data/push'

/** 提醒助理：有未讀消息才出現在右下角，讀完或過期就整個隱藏，安裝後的圖示數字也同步。 */
export default function Assistant({ asked }: { asked: boolean }) {
  const [notices, setNotices] = useState(() => currentNotices(new Date()))
  const [open, setOpen] = useState(asked)

  useEffect(() => {
    void refreshPush()
    void refreshApproved()
    // 開著或切回來時，也要拿到新核准的消息
    const timer = setInterval(refreshApproved, 3_600_000)
    const shown = () => { if (!document.hidden) void refreshApproved() }
    document.addEventListener('visibilitychange', shown)
    const stop = onNoticesChange(() => {
      setNotices(currentNotices(new Date()))
      void refreshPush()
    })
    return () => {
      stop()
      clearInterval(timer)
      document.removeEventListener('visibilitychange', shown)
    }
  }, [])
  useEffect(() => {
    if (!('setAppBadge' in navigator)) return
    const done = notices.length ? navigator.setAppBadge(notices.length) : navigator.clearAppBadge()
    done.catch(() => {})
  }, [notices.length])
  // 已讀或過期的消息，也從系統通知區收掉
  const ids = notices.map((n) => n.id).join()
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return
    navigator.serviceWorker.getRegistration()
      .then((r) => r?.getNotifications())
      .then((shown) => shown?.forEach((n) => { if (!ids.split(',').includes(n.tag)) n.close() }))
      .catch(() => {})
  }, [ids])
  // 從選單點「看提醒」時直接展開；離開後收合
  useEffect(() => setOpen(asked), [asked])
  // 隱藏時收合，下次有消息先只出現圖示
  useEffect(() => {
    if (!notices.length) setOpen(false)
  }, [notices.length])

  if (!notices.length) {
    if (!asked) return null
    return (
      <p role="status" className="fixed right-4 bottom-4 z-50 rounded-2xl border-2 border-field bg-white px-5 py-4 text-[15px] shadow-xl">
        目前沒有新消息。<a href="#quote-check" className="ml-2 font-bold text-forest underline">關閉</a>
      </p>
    )
  }

  return (
    <aside aria-label="提醒助理" className="fixed right-4 bottom-4 z-50 flex max-w-[calc(100vw-2rem)] flex-col items-end gap-3">
      {open && (
        <ul id="assistant-list" className="max-h-[60vh] w-80 max-w-full divide-y divide-ink/10 overflow-y-auto rounded-2xl border-2 border-field bg-white shadow-xl">
          {notices.map((n) => (
            <li key={n.id} className="p-4">
              <b className="text-[16px]">{n.title}</b>
              <p className="mt-1 text-[14px] leading-relaxed">{n.body}</p>
              <div className="mt-3 flex gap-2 text-[14px] font-bold">
                <a href="#quote-check" onClick={() => setOpen(false)} className="rounded-full bg-forest px-4 py-2.5 text-white">去檢查</a>
                <button type="button" onClick={() => markRead(n.id)} className="rounded-full border-2 border-ink/20 px-4 py-2">知道了</button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls="assistant-list"
        aria-label={`${notices.length} 則報價提醒`}
        className="relative h-16 w-16 rounded-full border-2 border-field bg-white shadow-lg hover:border-forest"
      >
        <img src="./assets/illust/crop-cabbage.webp" alt="" className="h-full w-full object-contain p-1.5" />
        <span className="absolute -top-1 -right-1 flex h-6 min-w-6 items-center justify-center rounded-full bg-[#a5452f] px-1 text-[13px] font-bold text-white">{notices.length}</span>
      </button>
    </aside>
  )
}
