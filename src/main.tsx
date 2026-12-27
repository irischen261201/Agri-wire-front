import { StrictMode, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'
import Assistant from './components/Assistant'
import { isNative, onNativeOpen } from './data/native'
import AdminPage from './pages/AdminPage'
import QuotationPage from './pages/QuotationPage'
import QuoteCheck from './pages/QuoteCheck'

/** 用 hash 分頁，靜態主機不需要另外設定轉址。後兩個給圖示長按選單使用。 */
const QUOTE_PAGES = ['#quote-check', '#notices', '#reminder']

function Root() {
  const [hash, setHash] = useState(location.hash)
  const quotation = hash === '#quotation'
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
    else if (quote || quotation) scrollTo(0, 0)
  }, [quote, quotation, hash])

  return (
    <>
      {hash === '#admin' ? <AdminPage /> : quotation ? <QuotationPage /> : quote ? <QuoteCheck /> : <App />}
      {/* 填報價單時收起，免得擋住欄位 */}
      {!quotation && hash !== '#admin' && <Assistant asked={hash === '#notices'} />}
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

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Root />
  </StrictMode>,
)
