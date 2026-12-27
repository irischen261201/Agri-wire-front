import { useEffect, useState } from 'react'
import { isNative } from '../data/native'

interface InstallPrompt extends Event {
  prompt(): Promise<unknown>
}

let saved: InstallPrompt | null = null
// 瀏覽器可能在畫面出來前就發出事件，所以在載入時就先接住
addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault()
  saved = e as InstallPrompt
  dispatchEvent(new Event('agri-wire-installable'))
})

const isIos = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)

export default function InstallApp() {
  const [prompt, setPrompt] = useState(saved)
  const [installed, setInstalled] = useState(() => matchMedia('(display-mode: standalone)').matches)

  useEffect(() => {
    const ready = () => setPrompt(saved)
    const done = () => setInstalled(true)
    addEventListener('agri-wire-installable', ready)
    addEventListener('appinstalled', done)
    return () => {
      removeEventListener('agri-wire-installable', ready)
      removeEventListener('appinstalled', done)
    }
  }, [])

  if (installed || isNative) return null

  return (
    <section className="rounded-2xl border border-ink/10 bg-white p-5">
      <h2 className="font-serif text-[20px] font-bold">裝到手機或電腦</h2>
      {prompt ? (
        <button
          type="button"
          onClick={() => {
            void prompt.prompt()
            // 同一個安裝提示只能用一次
            saved = null
            setPrompt(null)
          }}
          className="mt-3 rounded-full bg-forest px-5 py-3 text-[16px] font-bold text-white hover:bg-ink"
        >
          安裝蔬菜小道
        </button>
      ) : (
        <p className="mt-2 text-[15px]">
          {isIos ? '在 Safari 按「分享」，再選「加入主畫面」。' : '打開瀏覽器選單，選「安裝應用程式」或「加到主畫面」。'}
        </p>
      )}
      <p className="mt-2 text-[13px] text-ink-soft">安裝後，圖示上的數字就是未讀消息。要在 App 關著時也收到，請開啟「報價前提醒我」。</p>
    </section>
  )
}
