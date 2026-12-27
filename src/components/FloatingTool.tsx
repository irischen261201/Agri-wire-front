import { useEffect, useState } from 'react'
import { Capacitor, registerPlugin } from '@capacitor/core'

interface State {
  allowed: boolean
  on: boolean
}

const FloatingToolPlugin = registerPlugin<{ status(): Promise<State>; enable(): Promise<State>; disable(): Promise<State> }>('FloatingTool')
const isAndroidApp = Capacitor.getPlatform() === 'android'

/** 桌面懸浮工具的開關，只有 Android App 有；iPhone 不允許 App 浮在桌面上。 */
export default function FloatingTool() {
  const [state, setState] = useState<State | null>(null)
  const [refused, setRefused] = useState(false)

  useEffect(() => {
    if (!isAndroidApp) return
    // 也可能從懸浮面板、通知或系統設定關掉，回到 App 時重新確認
    const check = () => {
      if (!document.hidden) FloatingToolPlugin.status().then(setState).catch(console.error)
    }
    check()
    document.addEventListener('visibilitychange', check)
    return () => document.removeEventListener('visibilitychange', check)
  }, [])

  if (!state) return null

  const toggle = async () => {
    try {
      const next = await (state.on ? FloatingToolPlugin.disable() : FloatingToolPlugin.enable())
      setState(next)
      setRefused(!state.on && !next.on)
    } catch (error) {
      console.error(error)
      setRefused(!state.on)
    }
  }

  return (
    <section id="floating" className="rounded-2xl border border-ink/10 bg-white p-5">
      <h2 className="font-serif text-[20px] font-bold">桌面懸浮工具</h2>
      <p className="mt-2 text-[15px]">離開 App 後，畫面邊緣會留一個高麗菜圖示。點開就能用計算機，並換算公斤、台斤、兩。</p>
      <button
        type="button"
        onClick={() => void toggle()}
        className={`mt-3 rounded-full border-2 border-forest px-5 py-3 text-[16px] font-bold ${state.on ? 'bg-white text-forest' : 'bg-forest text-white hover:bg-ink'}`}
      >
        {state.on ? '關閉懸浮工具' : '開啟懸浮工具'}
      </button>
      <p role="status" className="mt-2 text-[13px] text-ink-soft">
        {state.on
          ? '已開啟。回到手機桌面就會看到，可以拖到順手的位置。'
          : refused
            ? '還沒有權限。請在「顯示在其他應用程式上層」允許「報價檢查」。如果開關是灰色的，先到手機的 App 資訊頁，從右上角選單點「允許受限制的設定」。'
            : '第一次開啟時，手機會要求允許「顯示在其他應用程式上層」。'}
      </p>
    </section>
  )
}
