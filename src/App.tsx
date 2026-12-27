import './craft.css'
import { StickerFilter, craftVars, useReveal } from './components/Craft'
import FeatureIntro from './components/FeatureIntro'
import Header from './components/Header'
import Hero from './components/Hero'
import ProduceMap from './components/ProduceMap'
import { features } from './data/home'
import { BottomPair, Footer, MoreLinks } from './components/Sections'

/**
 * 首頁版面（2026-12-27 改版）：單欄滿版色帶，亞麻布與方格紙交替，
 * 手作風元件在 components/Craft.tsx 與 craft.css。
 */
export default function App() {
  useReveal()
  return (
    <div className="craft" style={craftVars}>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded focus:bg-white focus:px-4 focus:py-2">
        跳到主要內容
      </a>
      <StickerFilter />
      <Header />
      <Hero />
      <main id="main">
        {features.map((f, i) => <FeatureIntro key={f.id} feature={f} flip={i % 2 === 1} />)}
        <ProduceMap />
        <BottomPair />
        <MoreLinks />
      </main>
      <Footer />
    </div>
  )
}
