import assert from 'node:assert/strict'
import { test } from 'node:test'
import { buildPdf, isoDate, pdfName, problems, quotationText, type Quotation } from '../src/data/quotation.ts'

const base: Quotation = {
  company: '大同行', owner: '王大明', customer: '', date: '2026-12-28', validUntil: '2026-12-31',
  items: [{ name: '高麗菜', unit: '公斤', price: '1,230.5' }, { name: '', unit: '公斤', price: '' }],
}

test('文字報價單：空白列不輸出，沒填客戶就不列', () => {
  assert.equal(quotationText(base), '【報價單】\n大同行\n負責人：王大明\n報價日期：2026/12/28\n有效日期：2026/12/31\n\n1. 高麗菜　1,230.5 元/公斤')
  assert.match(quotationText({ ...base, customer: '全鮮' }), /\n客戶：全鮮\n/)
})

test('缺資料、日期顛倒、價格不對都不能輸出', () => {
  assert.deepEqual(problems(base), [])
  assert.deepEqual(problems({ ...base, validUntil: '2026-12-27' }), ['有效日期（不能早於報價日期）'])
  assert.deepEqual(problems({ ...base, items: [{ name: '蔥', unit: '把', price: '0' }] }), ['大於 0 的價格'])
  assert.deepEqual(problems({ ...base, items: [{ name: '', unit: '把', price: '5' }] }), ['品項名稱'])
  assert.deepEqual(problems({ ...base, company: ' ', items: [] }), ['公司或行口名稱', '至少一個品項'])
})

test('有效日期會跨月跨年', () => {
  assert.equal(isoDate(new Date(2026, 11, 30, 23), 3), '2027-01-02')
})

test('檔名不含不能用的字元', () => {
  assert.equal(pdfName({ ...base, customer: 'A/B 店' }), '報價單_A_B_店_20261228.pdf')
})

test('PDF 的物件位置正確', () => {
  const page = { jpeg: new Uint8Array([0xff, 0xd8, 0xff, 0xd9]), width: 10, height: 20 }
  const text = Buffer.from(buildPdf([page, page])).toString('latin1')
  const start = Number(/startxref\n(\d+)/.exec(text)![1])
  assert.equal(text.slice(start, start + 4), 'xref')
  const offsets = [...text.matchAll(/^(\d{10}) 00000 n /gm)].map((m) => Number(m[1]))
  assert.equal(offsets.length, 8)
  offsets.forEach((at, i) => assert.ok(text.startsWith(`${i + 1} 0 obj`, at)))
})
