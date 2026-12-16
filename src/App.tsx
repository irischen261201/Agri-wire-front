import FarmStrip from './components/FarmStrip'
import Header from './components/Header'
import Hero from './components/Hero'
import ProduceMap from './components/ProduceMap'
import { Closing, Footer, News, Why } from './components/Sections'

export default function App() {
  return (
    <>
      <a href="#map" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded focus:bg-white focus:px-4 focus:py-2">
        跳到主要內容
      </a>
      <Header />
      <main>
        <Hero />
        <FarmStrip />
        <ProduceMap />
        <Why />
        <News />
        <Closing />
      </main>
      <Footer />
    </>
  )
}
