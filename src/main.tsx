import { StrictMode, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'
import Assistant from './components/Assistant'
import QuoteCheck from './pages/QuoteCheck'

/** 用 hash 分頁（#quote-check），靜態主機不需要另外設定轉址。 */
function Root() {
  const [hash, setHash] = useState(location.hash)
  const quote = hash === '#quote-check'

  useEffect(() => {
    const onChange = () => setHash(location.hash)
    addEventListener('hashchange', onChange)
    return () => removeEventListener('hashchange', onChange)
  }, [])

  // 換頁後才有目標元素，所以要在畫面更新後再捲動
  useEffect(() => {
    const target = !quote && hash.length > 1 ? document.getElementById(hash.slice(1)) : null
    if (target) target.scrollIntoView()
    else if (quote) scrollTo(0, 0)
  }, [quote, hash])

  return (
    <>
      {quote ? <QuoteCheck /> : <App />}
      <Assistant />
    </>
  )
}

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(() => {
    /* 不支援或被擋時，網頁照常使用 */
  })
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Root />
  </StrictMode>,
)
