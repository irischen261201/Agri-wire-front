// 透過 WebView 的除錯介面，像使用者一樣設定 27 日報價、提前 2 天、19 點推播，並開啟懸浮工具
import { close, run } from './webview.mjs'

const hash = await run('location.hash')
if (hash !== '#reminder') throw new Error(`agriwire://reminder 沒有打開設定畫面：${hash}`)

const status = await run(`(async () => {
  const wait = (ms) => new Promise((r) => setTimeout(r, ms))
  const pick = (label, value) => {
    const el = document.querySelector('select[aria-label="' + label + '"]')
    Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set.call(el, value)
    el.dispatchEvent(new Event('change', { bubbles: true }))
  }
  pick('每月報價日', '27'); pick('提前幾天', '2'); pick('幾點推播', '19')
  await wait(300)
  ;[...document.querySelectorAll('button')].find((b) => b.textContent === '開始提醒').click()
  await wait(3000)
  return document.querySelector('#reminder [role=status]').textContent
})()`)
console.log(status)
if (!status.startsWith('已開啟')) throw new Error('提醒沒有開成功')

const floating = await run(`(async () => {
  document.querySelector('#floating button').click()
  await new Promise((r) => setTimeout(r, 1500))
  return document.querySelector('#floating [role=status]').textContent
})()`)
console.log(floating)
if (!floating.startsWith('已開啟')) throw new Error('懸浮工具沒有開成功')
const widget = await run(`(async () => {
  const button = document.querySelector('#widget button')
  button?.click()
  await new Promise((r) => setTimeout(r, 1500))
  return button ? document.querySelector('#widget [role=status]').textContent : '沒有按鈕'
})()`)
console.log(widget)
if (!widget.startsWith('請在')) throw new Error('沒有叫出加入小工具的確認')
close()
