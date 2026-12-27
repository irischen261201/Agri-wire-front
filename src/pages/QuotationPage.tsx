import { useEffect, useMemo, useState, type ReactNode } from 'react'
import AppHeader from '../components/AppHeader'
import SignaturePad from '../components/SignaturePad'
import { canSharePdf, copyText, savePdf, sharePdf } from '../data/deliver'
import { read, write } from '../data/notices'
import { badName, badPrice, buildPdf, emptyDraft, emptyItem, isoDate, pdfName, problems, QUOTATION_STORE, quotationText, UNITS, type Quotation, type QuotationDraft, type QuotationItem } from '../data/quotation'
import { readStamp, renderPages, toJpegPage } from '../data/quotationPage'
import { products } from '../data/quote'

const input = (bad = false) => `w-full min-w-0 rounded-xl border-2 bg-white px-3 py-2.5 text-[16px] outline-none focus:border-forest ${bad ? 'border-tomato' : 'border-ink/20'}`

function Labeled({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="flex min-w-0 flex-col gap-1">
      <span className="text-[14px] font-medium">{label}</span>
      {children}
    </label>
  )
}

export default function QuotationPage() {
  const [draft, setDraft] = useState<QuotationDraft>(() => ({ ...emptyDraft(), ...read<Partial<QuotationDraft>>(QUOTATION_STORE, {}) }))
  const [date, setDate] = useState(() => isoDate(new Date()))
  const [validUntil, setValidUntil] = useState(() => isoDate(new Date(), 3))
  const [signature, setSignature] = useState('')
  const [preview, setPreview] = useState<string[]>([])
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [shareable] = useState(canSharePdf)

  useEffect(() => write(QUOTATION_STORE, draft), [draft])

  const set = (next: Partial<QuotationDraft>) => {
    setMessage('')
    setDraft((d) => ({ ...d, ...next }))
  }
  const setItem = (index: number, next: Partial<QuotationItem>) => set({ items: draft.items.map((item, i) => (i === index ? { ...item, ...next } : item)) })

  const quotation: Quotation = useMemo(() => ({ company: draft.company, owner: draft.owner, customer: draft.customer, items: draft.items, date, validUntil }), [draft, date, validUntil])
  const missing = problems(quotation)
  const ready = !missing.length

  useEffect(() => {
    let current = true
    const timer = setTimeout(async () => {
      const pages = ready ? await renderPages(quotation, draft.stamp, signature) : []
      if (current) setPreview(pages.map((p) => p.toDataURL('image/jpeg', 0.8)))
    }, 400)
    return () => {
      current = false
      clearTimeout(timer)
    }
  }, [ready, quotation, draft.stamp, signature])

  const run = async (work: () => Promise<string | void>, failed: string) => {
    setBusy(true)
    setMessage('')
    try {
      setMessage((await work()) ?? '')
    } catch (error) {
      console.error(error)
      setMessage(failed)
    }
    setBusy(false)
  }
  const pdf = async () => buildPdf((await renderPages(quotation, draft.stamp, signature)).map(toJpegPage))
  const share = () => run(async () => sharePdf(await pdf(), pdfName(quotation)), '分享沒有成功，請改用「儲存 PDF」。')
  const save = () => run(async () => savePdf(await pdf(), pdfName(quotation)), `沒有存成功${shareable ? '，請改用「分享 PDF」' : '，請再試一次'}。`)
  const copy = () => run(async () => {
    await copyText(quotationText(quotation))
    return '已複製，到 LINE 貼上就能傳。文字版不含公司章和簽名。'
  }, '複製沒有成功，請長按下方的文字自己複製。')

  const pickStamp = (file?: File) => {
    if (!file) return
    void run(async () => {
      const stamp = await readStamp(file)
      if (!stamp) return '這張圖片打不開，請換 JPG 或 PNG。'
      set({ stamp })
    }, '這張圖片打不開，請換 JPG 或 PNG。')
  }

  const primary = 'rounded-full border-2 border-forest bg-forest px-5 py-3 text-[16px] font-bold text-white hover:bg-ink disabled:opacity-40'
  const secondary = 'rounded-full border-2 border-forest bg-white px-5 py-3 text-[16px] font-bold text-forest disabled:opacity-40'

  return (
    <div className="min-h-screen">
      <AppHeader page="quotation" />
      <main className="mx-auto max-w-[1040px] px-4 pt-6 pb-24">
        <h1 className="font-serif text-[28px] leading-tight font-bold sm:text-[34px]">做報價單</h1>
        <p className="mt-1 text-[14px] text-ink-soft">填好後可以產生 PDF，或複製文字貼到 LINE。資料只存在這台裝置，不會上傳。</p>

        <div className="mt-5 grid items-start gap-6 lg:grid-cols-2">
          <div className="flex min-w-0 flex-col gap-6">
            <section aria-label="基本資料" className="grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <Labeled label="公司或行口名稱"><input className={input()} value={draft.company} onChange={(e) => set({ company: e.target.value })} autoComplete="organization" /></Labeled>
              </div>
              <Labeled label="負責人名稱"><input className={input()} value={draft.owner} onChange={(e) => set({ owner: e.target.value })} autoComplete="name" /></Labeled>
              <Labeled label="客戶名稱（可不填）"><input className={input()} value={draft.customer} onChange={(e) => set({ customer: e.target.value })} /></Labeled>
              <Labeled label="報價日期"><input type="date" className={input()} value={date} onChange={(e) => setDate(e.target.value)} /></Labeled>
              <Labeled label="有效日期"><input type="date" className={input(!!validUntil && validUntil < date)} min={date} value={validUntil} onChange={(e) => setValidUntil(e.target.value)} /></Labeled>
            </section>

            <section aria-label="品項">
              <h2 className="text-[18px] font-bold">品項</h2>
              <datalist id="product-names">{products.map((p) => <option key={p.id} value={p.name} />)}</datalist>
              <ul className="mt-2 flex flex-col gap-3">
                {draft.items.map((item, i) => (
                  <li key={i} className="grid grid-cols-[minmax(0,1fr)_6.5rem_auto] gap-2 rounded-2xl border border-ink/10 bg-white p-3">
                    <input aria-label={`第 ${i + 1} 項品項`} placeholder="品項，例如高麗菜" list="product-names" className={`col-span-3 ${input(badName(item))}`} value={item.name} onChange={(e) => setItem(i, { name: e.target.value })} />
                    <span className="relative">
                      <input aria-label={`第 ${i + 1} 項價格`} placeholder="價格" inputMode="decimal" className={`${input(badPrice(item))} pr-9 text-[20px] font-bold`} value={item.price} onChange={(e) => setItem(i, { price: e.target.value })} />
                      <span className="pointer-events-none absolute inset-y-0 right-3 grid place-items-center text-[13px] text-ink-soft">元</span>
                    </span>
                    <select aria-label={`第 ${i + 1} 項單位`} className={input()} value={item.unit} onChange={(e) => setItem(i, { unit: e.target.value })}>
                      {UNITS.map((u) => <option key={u} value={u}>每{u}</option>)}
                    </select>
                    <button type="button" aria-label={`刪除第 ${i + 1} 項`} onClick={() => set({ items: draft.items.length > 1 ? draft.items.filter((_, n) => n !== i) : [emptyItem()] })} className="px-2 text-[14px] text-ink-soft underline">刪除</button>
                  </li>
                ))}
              </ul>
              <button type="button" onClick={() => set({ items: [...draft.items, emptyItem()] })} className="mt-3 w-full rounded-xl border-2 border-dashed border-forest/50 py-3 text-[16px] font-bold text-forest">＋ 加一項</button>
            </section>

            <section aria-label="公司章與簽名">
              <h2 className="text-[18px] font-bold">公司章或簽名</h2>
              <p className="text-[13px] text-ink-soft">擇一或兩個都放，也可以都不放。公司章會記住，簽名每次重簽。</p>
              <div className="mt-2 grid gap-3 sm:grid-cols-2">
                <div className="flex items-center gap-3 self-start rounded-xl border border-ink/10 bg-white p-3">
                  {draft.stamp && <img src={draft.stamp} alt="公司章" className="h-20 w-20 object-contain" />}
                  <label className="cursor-pointer py-2 text-[15px] font-bold text-forest underline">
                    {draft.stamp ? '換一張' : '上傳公司章圖片'}
                    <input type="file" accept="image/*" className="sr-only" onChange={(e) => { pickStamp(e.target.files?.[0]); e.target.value = '' }} />
                  </label>
                  {draft.stamp && <button type="button" onClick={() => set({ stamp: '' })} className="py-2 text-[14px] text-ink-soft underline">移除</button>}
                </div>
                <SignaturePad signed={!!signature} onChange={(s) => { setMessage(''); setSignature(s) }} />
              </div>
            </section>
          </div>

          <section aria-label="輸出" className="min-w-0 rounded-2xl bg-sky/30 p-5">
            <h2 className="font-serif text-[20px] font-bold">{ready ? '預覽與傳送' : '還差一點'}</h2>
            {!ready && <p className="mt-2 text-[15px]">請填：{missing.join('、')}。</p>}
            <div className="mt-3 flex flex-wrap gap-3">
              {shareable && <button type="button" disabled={!ready || busy} onClick={() => void share()} className={primary}>分享 PDF</button>}
              <button type="button" disabled={!ready || busy} onClick={() => void save()} className={shareable ? secondary : primary}>儲存 PDF</button>
              <button type="button" disabled={!ready || busy} onClick={() => void copy()} className={secondary}>複製 LINE 文字</button>
            </div>
            <p role="status" className="mt-2 min-h-5 text-[14px] break-all">{busy ? '處理中…' : message}</p>
            {ready && (
              <>
                {preview.map((src, i) => <img key={i} src={src} alt={`報價單預覽第 ${i + 1} 頁`} className="mt-3 w-full rounded border border-ink/15 bg-white" />)}
                <p className="mt-4 text-[14px] font-medium">LINE 文字</p>
                <pre className="mt-1 rounded-xl bg-white p-3 font-sans text-[14px] break-words whitespace-pre-wrap select-text">{quotationText(quotation)}</pre>
              </>
            )}
          </section>
        </div>
      </main>
    </div>
  )
}
