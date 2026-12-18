import Header from './components/Header'
import Hero from './components/Hero'
import ProduceMap from './components/ProduceMap'
import { BackToTop, BottomPair, Footer, QuoteSteps, Reasons, Sidebar } from './components/Sections'

/**
 * 首頁版面（2026-12-18 改版）：滿版插畫＋直式標誌卡、橫向選單列，
 * 下方是「主欄＋右側欄」兩欄，最後是灰色頁尾。
 */
export default function App() {
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded focus:bg-white focus:px-4 focus:py-2">
        跳到主要內容
      </a>
      <Hero />
      <Header />
      <div className="mx-auto mt-6 grid max-w-[1120px] gap-10 px-4 sm:px-6 lg:grid-cols-[minmax(0,1fr)_260px] lg:gap-8">
        <main id="main" className="flex min-w-0 flex-col gap-14 rounded-[28px] bg-white/70 px-4 py-8 sm:px-8">
          <Reasons />
          <QuoteSteps />
          <ProduceMap />
          <BottomPair />
        </main>
        <Sidebar />
      </div>
      <div className="mx-auto mt-8 max-w-[1120px] px-4 sm:px-6">
        <BackToTop />
      </div>
      <Footer />
    </>
  )
}
