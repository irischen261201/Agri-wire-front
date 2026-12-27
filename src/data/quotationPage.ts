// 把報價單畫成 A4 頁面，預覽和 PDF 用同一張圖。
import { filledItems, showPrice, slash, type JpegPage, type Quotation } from './quotation'

const DPI = 200
const ROWS = 13
const INK = '#304538'
const SOFT = '#55665a'
const GREEN = '#46683c'

function loadImage(src: string) {
  return new Promise<HTMLImageElement | null>((resolve) => {
    if (!src) return resolve(null)
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => resolve(null)
    image.src = src
  })
}

/** 字型在網路上；離線或太慢時改用手機內建字型 */
async function loadFonts(sample: string) {
  const load = Promise.all(['400', '700'].map((w) => document.fonts.load(`${w} 20px "Noto Sans TC"`, sample))).catch(() => {})
  await Promise.race([load, new Promise((r) => setTimeout(r, 2500))])
}

function drawPage(q: Quotation, page: number, pages: number, stamp: HTMLImageElement | null, signature: HTMLImageElement | null) {
  const canvas = document.createElement('canvas')
  canvas.width = Math.round((210 / 25.4) * DPI)
  canvas.height = Math.round((297 / 25.4) * DPI)
  const c = canvas.getContext('2d')!
  // 以下座標都是公釐
  c.scale(DPI / 25.4, DPI / 25.4)
  c.fillStyle = '#fff'
  c.fillRect(0, 0, 210, 297)
  c.textBaseline = 'alphabetic'

  const fontOf = (size: number, bold: boolean) => `${bold ? 700 : 400} ${size}px "Noto Sans TC", "Noto Sans CJK TC", "PingFang TC", "Microsoft JhengHei", sans-serif`
  const measure = (value: string, size: number) => {
    c.font = fontOf(size, false)
    return c.measureText(value).width
  }
  const text = (value: string, x: number, y: number, size: number, options: { bold?: boolean; color?: string; align?: CanvasTextAlign; max?: number } = {}) => {
    const { bold = false, color = INK, align = 'left', max } = options
    c.font = fontOf(size, bold)
    if (max) {
      const width = c.measureText(value).width
      if (width > max) c.font = fontOf((size * max) / width, bold)
    }
    c.fillStyle = color
    c.textAlign = align
    c.fillText(value, x, y)
  }
  const line = (y: number, width: number, color: string) => {
    c.fillStyle = color
    c.fillRect(20, y, 170, width)
  }
  const place = (image: HTMLImageElement, x: number, y: number, w: number, h: number) => {
    const scale = Math.min(w / image.width, h / image.height)
    c.drawImage(image, x + (w - image.width * scale) / 2, y + (h - image.height * scale) / 2, image.width * scale, image.height * scale)
  }

  text(q.company.trim(), 20, 30, 9, { bold: true, color: GREEN, max: 115 })
  text('報價單', 190, 30, 11, { bold: true, align: 'right' })
  line(36, 0.8, GREEN)

  text(`負責人：${q.owner.trim()}`, 20, 47, 4.6, { max: 95 })
  if (q.customer.trim()) text(`客戶：${q.customer.trim()}`, 20, 56, 4.6, { max: 95 })
  text(`報價日期：${slash(q.date)}`, 190, 47, 4.6, { align: 'right' })
  text(`有效日期：${slash(q.validUntil)}`, 190, 56, 4.6, { align: 'right' })

  const top = 66
  c.fillStyle = '#e3ecd6'
  c.fillRect(20, top, 170, 11)
  text('項次', 30, top + 7.4, 4.6, { bold: true, align: 'center' })
  text('品項', 42, top + 7.4, 4.6, { bold: true })
  text('單位', 140, top + 7.4, 4.6, { bold: true, align: 'center' })
  text('單價（元）', 186, top + 7.4, 4.6, { bold: true, align: 'right' })
  filledItems(q).slice(page * ROWS, (page + 1) * ROWS).forEach((item, i) => {
    const y = top + 11 + i * 11
    text(String(page * ROWS + i + 1), 30, y + 7.4, 4.6, { align: 'center', color: SOFT })
    const name = item.name.trim()
    // 太長就分兩行，免得字縮到看不清楚
    if (measure(name, 5) > 84 * 1.3) {
      const chars = [...name]
      const half = Math.ceil(chars.length / 2)
      text(chars.slice(0, half).join(''), 42, y + 4.8, 3.8, { max: 84 })
      text(chars.slice(half).join(''), 42, y + 9.4, 3.8, { max: 84 })
    } else text(name, 42, y + 7.4, 5, { max: 84 })
    text(item.unit, 140, y + 7.4, 5, { align: 'center' })
    text(showPrice(item.price), 186, y + 7.4, 5.4, { align: 'right', bold: true, max: 34 })
    line(y + 11, 0.2, '#b9c4b4')
  })

  if (page === pages - 1) {
    text('公司章', 20, 230, 4.2, { color: SOFT })
    text('負責人簽名', 112, 230, 4.2, { color: SOFT })
    if (signature) place(signature, 112, 233, 78, 36)
    c.fillStyle = INK
    c.fillRect(112, 270, 78, 0.3)
    if (stamp) {
      // 白底的印章圖片疊上去也不會蓋住其他內容
      c.globalCompositeOperation = 'multiply'
      place(stamp, 20, 233, 78, 38)
      c.globalCompositeOperation = 'source-over'
    }
  }
  if (pages > 1) text(`第 ${page + 1} 頁，共 ${pages} 頁`, 105, 286, 3.6, { color: SOFT, align: 'center' })
  return canvas
}

export async function renderPages(q: Quotation, stampSrc: string, signatureSrc: string) {
  const [stamp, signature] = await Promise.all([
    loadImage(stampSrc),
    loadImage(signatureSrc),
    loadFonts(`報價單負責人客戶日期有效項次品項單位價元公司章簽名${q.company}${q.owner}${q.customer}${q.items.map((i) => i.name + i.unit).join('')}`),
  ])
  const pages = Math.max(1, Math.ceil(filledItems(q).length / ROWS))
  return Array.from({ length: pages }, (_, i) => drawPage(q, i, pages, stamp, signature))
}

export function toJpegPage(canvas: HTMLCanvasElement): JpegPage {
  const binary = atob(canvas.toDataURL('image/jpeg', 0.92).split(',')[1])
  return { jpeg: Uint8Array.from(binary, (ch) => ch.charCodeAt(0)), width: canvas.width, height: canvas.height }
}

/** 縮小公司章圖片，才存得進這台裝置 */
export async function readStamp(file: File) {
  const url = URL.createObjectURL(file)
  try {
    const image = await loadImage(url)
    if (!image) return null
    const scale = Math.min(1, 600 / Math.max(image.width, image.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(image.width * scale))
    canvas.height = Math.max(1, Math.round(image.height * scale))
    canvas.getContext('2d')!.drawImage(image, 0, 0, canvas.width, canvas.height)
    return canvas.toDataURL('image/png')
  } finally {
    URL.revokeObjectURL(url)
  }
}
