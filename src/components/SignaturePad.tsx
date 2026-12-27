import { useRef, type PointerEvent } from 'react'

/** 用手指或滑鼠簽名；每寫完一筆就交出圖片。 */
export default function SignaturePad({ signed, onChange }: { signed: boolean; onChange: (image: string) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const drawing = useRef(false)

  const at = (e: PointerEvent<HTMLCanvasElement>) => {
    const box = e.currentTarget.getBoundingClientRect()
    return [((e.clientX - box.left) / box.width) * e.currentTarget.width, ((e.clientY - box.top) / box.height) * e.currentTarget.height] as const
  }
  const start = (e: PointerEvent<HTMLCanvasElement>) => {
    const c = e.currentTarget.getContext('2d')!
    e.currentTarget.setPointerCapture(e.pointerId)
    drawing.current = true
    c.lineWidth = 7
    c.lineCap = 'round'
    c.lineJoin = 'round'
    c.strokeStyle = '#1d2b22'
    c.beginPath()
    c.moveTo(...at(e))
    c.lineTo(...at(e))
    c.stroke()
  }
  const move = (e: PointerEvent<HTMLCanvasElement>) => {
    if (!drawing.current) return
    const c = e.currentTarget.getContext('2d')!
    c.lineTo(...at(e))
    c.stroke()
  }
  const end = (e: PointerEvent<HTMLCanvasElement>) => {
    if (!drawing.current) return
    drawing.current = false
    onChange(e.currentTarget.toDataURL('image/png'))
  }
  const clear = () => {
    const el = canvas.current!
    el.getContext('2d')!.clearRect(0, 0, el.width, el.height)
    onChange('')
  }

  return (
    <div>
      <div className="relative">
        <canvas
          ref={canvas}
          width={900}
          height={400}
          aria-label="簽名板"
          onPointerDown={start}
          onPointerMove={move}
          onPointerUp={end}
          onPointerCancel={end}
          className="block w-full touch-none rounded-xl border-2 border-dashed border-ink/30 bg-white"
        />
        {!signed && <span className="pointer-events-none absolute inset-0 grid place-items-center text-[15px] text-ink-soft">在這裡簽名</span>}
      </div>
      {signed && <button type="button" onClick={clear} className="py-2 text-[14px] font-medium text-forest underline">重簽</button>}
    </div>
  )
}
