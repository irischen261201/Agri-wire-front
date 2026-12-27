// 在 App 裡做一張報價單。save：存 PDF 並複製文字；share：叫出系統分享選單
import { close, run } from './webview.mjs'

const click = (text) => `[...document.querySelectorAll('button')].find((b) => b.textContent === '${text}').click()`
const status = () => run(`document.querySelector('section[aria-label=輸出] [role=status]').textContent`)
const wait = (ms) => new Promise((r) => setTimeout(r, ms))

if (process.argv[2] === 'save') {
  await run(`localStorage.setItem('agri-wire-quotation', JSON.stringify({ company: '測試行口', owner: '王大明', customer: '', stamp: '', items: [{ name: '高麗菜', unit: '公斤', price: '30' }] })); location.hash = '#quotation'`)
  await wait(5000)
  await run(click('複製 LINE 文字'))
  await wait(1500)
  const copied = await status()
  console.log(copied)
  if (!copied.startsWith('已複製')) throw new Error('文字沒有複製成功')
  await run(click('儲存 PDF'))
  await wait(6000)
  const saved = await status()
  console.log(saved)
  if (!saved.startsWith('已存到')) throw new Error('PDF 沒有存成功')
} else {
  // 分享選單關掉之前不會結束，所以只負責按下去
  await run(click('分享 PDF'))
}
close()
