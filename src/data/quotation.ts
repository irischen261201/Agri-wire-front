// 報價單的內容、檢查與輸出格式（不含畫面）。

export interface QuotationItem {
  name: string
  unit: string
  price: string
}

export interface Quotation {
  company: string
  owner: string
  customer: string
  date: string
  validUntil: string
  items: QuotationItem[]
}

/** 存在這台裝置的部分；日期每次重新帶，簽名不存 */
export type QuotationDraft = Pick<Quotation, 'company' | 'owner' | 'customer' | 'items'> & { stamp: string }

export const QUOTATION_STORE = 'agri-wire-quotation'
export const UNITS = ['公斤', '台斤', '箱', '件', '籃', '袋', '把', '顆']
export const emptyItem = (): QuotationItem => ({ name: '', unit: '公斤', price: '' })
export const emptyDraft = (): QuotationDraft => ({ company: '', owner: '', customer: '', items: [emptyItem()], stamp: '' })

const pad = (n: number) => String(n).padStart(2, '0')
/** 使用者當地的日期，往後加幾天 */
export function isoDate(now: Date, plus = 0) {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + plus)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

const priceOf = (text: string) => (text.trim() === '' ? NaN : Number(text.replaceAll(',', '')))
export const showPrice = (text: string) => priceOf(text).toLocaleString('en-US', { maximumFractionDigits: 2 })
export const slash = (iso: string) => iso.replaceAll('-', '/')

const isBlank = (item: QuotationItem) => !item.name.trim() && !item.price.trim()
/** 整列空白的不輸出 */
export const filledItems = (q: Quotation) => q.items.filter((i) => !isBlank(i))
export const badName = (i: QuotationItem) => !isBlank(i) && !i.name.trim()
export const badPrice = (i: QuotationItem) => !isBlank(i) && !(Number.isFinite(priceOf(i.price)) && priceOf(i.price) > 0)

/** 還缺什麼；空陣列代表可以輸出 */
export function problems(q: Quotation) {
  const out: string[] = []
  if (!q.company.trim()) out.push('公司或行口名稱')
  if (!q.owner.trim()) out.push('負責人名稱')
  if (!q.date) out.push('報價日期')
  if (!q.validUntil) out.push('有效日期')
  else if (q.date && q.validUntil < q.date) out.push('有效日期（不能早於報價日期）')
  const items = filledItems(q)
  if (!items.length) out.push('至少一個品項')
  if (items.some(badName)) out.push('品項名稱')
  if (items.some(badPrice)) out.push('大於 0 的價格')
  return out
}

/** 貼到 LINE 的純文字 */
export function quotationText(q: Quotation) {
  return [
    '【報價單】',
    q.company.trim(),
    `負責人：${q.owner.trim()}`,
    ...(q.customer.trim() ? [`客戶：${q.customer.trim()}`] : []),
    `報價日期：${slash(q.date)}`,
    `有效日期：${slash(q.validUntil)}`,
    '',
    ...filledItems(q).map((i, n) => `${n + 1}. ${i.name.trim()}　${showPrice(i.price)} 元/${i.unit}`),
  ].join('\n')
}

export const pdfName = (q: Quotation) => `報價單_${(q.customer.trim() || q.company.trim()).replace(/[\\/:*?"<>|\s]+/g, '_')}_${q.date.replaceAll('-', '')}.pdf`

export interface JpegPage {
  jpeg: Uint8Array
  width: number
  height: number
}

/** 把畫好的頁面包成 A4 PDF。內容是圖片，所以不用內嵌整套中文字型。 */
export function buildPdf(pages: JpegPage[]): Uint8Array<ArrayBuffer> {
  const encoder = new TextEncoder()
  const parts: Uint8Array[] = []
  const offsets: number[] = []
  let length = 0
  const push = (data: string | Uint8Array) => {
    const bytes = typeof data === 'string' ? encoder.encode(data) : data
    parts.push(bytes)
    length += bytes.length
  }
  const object = (id: number, dict: string, stream?: Uint8Array) => {
    offsets[id] = length
    push(`${id} 0 obj\n${dict}\n`)
    if (stream) {
      push('stream\n')
      push(stream)
      push('\nendstream\n')
    }
    push('endobj\n')
  }

  const [w, h] = [595.28, 841.89]
  push('%PDF-1.4\n')
  push(new Uint8Array([0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a]))
  object(1, '<< /Type /Catalog /Pages 2 0 R >>')
  object(2, `<< /Type /Pages /Kids [${pages.map((_, i) => `${3 + i * 3} 0 R`).join(' ')}] /Count ${pages.length} >>`)
  pages.forEach((page, i) => {
    const id = 3 + i * 3
    const draw = encoder.encode(`q ${w} 0 0 ${h} 0 0 cm /Im0 Do Q`)
    object(id, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${w} ${h}] /Resources << /XObject << /Im0 ${id + 2} 0 R >> >> /Contents ${id + 1} 0 R >>`)
    object(id + 1, `<< /Length ${draw.length} >>`, draw)
    object(id + 2, `<< /Type /XObject /Subtype /Image /Width ${page.width} /Height ${page.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${page.jpeg.length} >>`, page.jpeg)
  })
  const start = length
  push(`xref\n0 ${offsets.length}\n0000000000 65535 f \n`)
  for (let id = 1; id < offsets.length; id++) push(`${String(offsets[id]).padStart(10, '0')} 00000 n \n`)
  push(`trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${start}\n%%EOF\n`)

  const out = new Uint8Array(length)
  let at = 0
  for (const part of parts) {
    out.set(part, at)
    at += part.length
  }
  return out
}
