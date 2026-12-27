import { StrictMode, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'
import Assistant from './components/Assistant'
import { isNative, onNativeOpen } from './data/native'
import { slugList, type Slug } from './data/api'
import { finishGoogle } from './data/session'
import AdminPage from './pages/AdminPage'
import DashboardPage from './pages/DashboardPage'
import FaqPage from './pages/FaqPage'
import ProductPage from './pages/ProductPage'
import QuotationPage from './pages/QuotationPage'
import QuoteCheck from './pages/QuoteCheck'
import WorkbenchPage from './pages/WorkbenchPage'

/** 用 hash 分頁，靜態主機不需要另外設定轉址。後兩個給圖示長按選單使用。 */
const QUOTE_PAGES = ['#quote-check', '#notices', '#reminder']

/** 其他獨立的頁面；都不是就顯示首頁或報價檢查 */
function pageOf(hash: string) {
  if (hash === '#quotation') return <QuotationPage />
  if (hash === '#login' || hash === '#dashboard') return <DashboardPage page={hash === '#login' ? 'login' : 'dashboard'} />
  if (hash === '#workbench') return <WorkbenchPage />
  if (hash === '#admin') return <AdminPage />
  if (hash === '#faq') return <FaqPage />
  const slug = hash.startsWith('#product/') && hash.slice(9)
  if (slug && slugList.includes(slug as Slug)) return <ProductPage key={slug} slug={slug as Slug} />
  return null
}

function Root() {
  const [hash, setHash] = useState(location.hash)
  const page = pageOf(hash)
  const alone = page !== null
  const quote = QUOTE_PAGES.includes(hash)

  useEffect(() => {
    const onChange = () => setHash(location.hash)
    addEventListener('hashchange', onChange)
    return () => removeEventListener('hashchange', onChange)
  }, [])

  // 換頁後才有目標元素，所以要在畫面更新後再捲動
  useEffect(() => {
    const target = hash.length > 1 ? document.getElementById(hash.slice(1)) : null
    if (target) target.scrollIntoView()
    else if (quote || alone) scrollTo(0, 0)
  }, [quote, alone, hash])

  return (
    <>
      {page ?? (quote ? <QuoteCheck /> : <App />)}
      {/* 小圖示會擋住表單和圖表，只放在首頁和報價檢查 */}
      {!page && <Assistant asked={hash === '#notices'} />}
    </>
  )
}

if (isNative) {
  // App 直接開報價檢查；從小工具、圖示選單或通知進來時，再換到指定畫面
  if (!location.hash) history.replaceState(null, '', '#quote-check')
  onNativeOpen((hash) => { location.hash = hash })
}

if (!isNative && import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(() => {
    /* 不支援或被擋時，網頁照常使用 */
  })
}

// 從 Google 登入回來時，先換好登入憑證再顯示畫面，並把網址清乾淨
const back = isNative ? null : await finishGoogle(location.href)
if (back) history.replaceState(null, '', location.pathname + back)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Root />
  </StrictMode>,
)
