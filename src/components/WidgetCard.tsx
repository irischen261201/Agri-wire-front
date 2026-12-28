import { useEffect, useState } from 'react'
import { Capacitor } from '@capacitor/core'
import { QuoteWidget } from '../data/native'

const platform = Capacitor.getPlatform()
const isAndroidApp = platform === 'android'

/** 從 App 直接把小工具放到桌面，只有 Android 做得到；iPhone 要從主畫面自己加。 */
export default function WidgetCard() {
  const [state, setState] = useState<{ supported: boolean; placed: boolean } | null>(null)
  const [message, setMessage] = useState('')

  useEffect(() => {
    if (!isAndroidApp) return
    const check = () => {
      if (!document.hidden) QuoteWidget.status().then(setState).catch(console.error)
    }
    check()
    // 系統的確認畫面關掉後，重新確認放好了沒
    addEventListener('focus', check)
    document.addEventListener('visibilitychange', check)
    return () => {
      removeEventListener('focus', check)
      document.removeEventListener('visibilitychange', check)
    }
  }, [])

  if (platform === 'ios') {
    return (
      <section id="widget" className="rounded-2xl border border-ink/10 bg-white p-5">
        <h2 className="font-serif text-[20px] font-bold">桌面小工具</h2>
        <p className="mt-2 text-[15px]">放在主畫面，不用打開 App 就看得到新消息和下次報價日。</p>
        <p className="mt-2 text-[13px] text-ink-soft">長按主畫面空白處，按左上角的「編輯」或「＋」，選「加入小工具」，再找「蔬菜小道」。</p>
      </section>
    )
  }
  if (!state) return null

  const manual = '請長按手機桌面空白處，選「小工具」，再找「蔬菜小道」。'
  const pin = async () => {
    try {
      await QuoteWidget.pin()
      setMessage('請在跳出的畫面按「加入」。')
    } catch (error) {
      console.error(error)
      setMessage(manual)
    }
  }

  return (
    <section id="widget" className="rounded-2xl border border-ink/10 bg-white p-5">
      <h2 className="font-serif text-[20px] font-bold">桌面小工具</h2>
      <p className="mt-2 text-[15px]">放在手機桌面，不用打開 App 就看得到新消息和下次報價日。</p>
      {state.supported && !state.placed && (
        <button type="button" onClick={() => void pin()} className="mt-3 rounded-full border-2 border-forest bg-forest px-5 py-3 text-[16px] font-bold text-white hover:bg-ink">
          放到桌面
        </button>
      )}
      <p role="status" className="mt-2 text-[13px] text-ink-soft">
        {state.placed ? '已放在桌面。要移除時，在桌面長按小工具。' : message || (state.supported ? '' : manual)}
      </p>
    </section>
  )
}
