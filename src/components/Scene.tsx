import scenes from '../data/scenes.json'
import { after } from './Craft'

export type SceneName = keyof typeof scenes

/** 情境插畫：牆上的東西由下浮出，桌上的東西由上放下，依序出現。物件由 scripts/build_scene_assets.py 產生。 */
export default function Scene({ name, label, className = '' }: { name: SceneName; label: string; className?: string }) {
  return (
    <div role="img" aria-label={label} data-reveal="0.4" className={`relative aspect-[7/9] ${className}`}>
      {scenes[name].map((p) => (
        <img
          key={p.src}
          src={p.src}
          alt=""
          width={p.w}
          height={p.h}
          className={`absolute h-auto max-w-none ${p.motion}`}
          style={{ left: `${p.left}%`, top: `${p.top}%`, width: `${p.width}%`, ...after(0.5 + p.order * 0.1 + (p.motion === 'fade' ? 0.2 : 0)) }}
        />
      ))}
    </div>
  )
}
