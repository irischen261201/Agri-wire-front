import { useState, type FormEvent } from 'react'
import ForecastChart from '../components/ForecastChart'
import { button, Card, field, Loading, NeedLogin, Page, Source } from '../components/Parts'
import { api, int, slash, slugList, slugs, useApi, type Reply, type Slug, type WeekPrice } from '../data/api'
import type { ForecastWeek } from '../data/quote'

function Watchlist() {
  const { reply, error, reload } = useApi<Slug[] | null>('/me/watchlist', true)
  const [edited, setEdited] = useState<Slug[] | null>(null)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const chosen = edited ?? reply?.data ?? []
  const save = async () => {
    setBusy(true)
    try {
      await api('/me/watchlist', { method: 'PUT', auth: true, body: { products: chosen } })
      setMessage('已儲存，儀表板會先顯示這些商品。')
    } catch (e) {
      setMessage((e as Error).message)
    }
    setBusy(false)
  }
  return (
    <Card>
      <h2 className="text-[20px] font-bold">關注商品</h2>
      {!reply ? <Loading error={error} retry={reload} /> : (
        <>
          <div className="mt-3 flex flex-wrap gap-2">
            {slugList.map((s) => {
              const on = chosen.includes(s)
              return (
                <label key={s} className={`flex cursor-pointer items-center gap-2 rounded-xl border-2 px-3 py-2 text-[16px] has-focus-visible:ring-2 has-focus-visible:ring-forest ${on ? 'border-forest bg-sprout/40 font-bold' : 'border-ink/15 bg-white'}`}>
                  <input type="checkbox" checked={on} onChange={() => { setMessage(''); setEdited(on ? chosen.filter((x) => x !== s) : [...chosen, s]) }} className="h-4 w-4 accent-forest" />
                  <img src={slugs[s].image} alt="" className="h-7 w-7 object-contain" />{slugs[s].name}
                </label>
              )
            })}
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-4">
            <button type="button" disabled={busy || !edited} onClick={() => void save()} className={`${button} bg-forest text-white`}>儲存</button>
            <p role="status" className="text-[15px]">{message}</p>
          </div>
        </>
      )}
    </Card>
  )
}

interface Snapshot { product: Slug; as_of: string; history: WeekPrice[]; weeks: ForecastWeek[] }
interface Answer { id: number; product: Slug; name: string; as_of: string; target: string; weeks: number; price: number; other: number; qty: number; actual: number | null; profit: number | null }

const FIRST = '2025-09-07'
const LAST = '2026-11-29'
const DAY = 86_400_000
/** 可以重演的週日，新的在前面 */
const sundays = (weeks: number) => {
  const out: string[] = []
  for (let t = Date.parse(LAST) - weeks * 7 * DAY; t >= Date.parse(FIRST); t -= 7 * DAY) out.push(new Date(t).toISOString().slice(0, 10))
  return out
}
const result = (a: Answer) => (a.profit === null ? '那一週沒有交易，算不出賺賠' : a.profit < 0 ? `賠 ${int(-a.profit)} 元` : `賺 ${int(a.profit)} 元`)

function Replay() {
  const [product, setProduct] = useState<Slug>('cabbage')
  const [weeks, setWeeks] = useState(4)
  const [asOf, setAsOf] = useState('2026-06-07')
  const [answer, setAnswer] = useState<Answer | null>(null)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const days = sundays(weeks)
  const date = days.includes(asOf) ? asOf : days[0]
  const then = useApi<Snapshot>(`/decision/replay?product=${product}&as_of=${date}&weeks=${weeks}`, true)
  const past = useApi<Answer[]>('/decision/replays', true)
  const change = (run: () => void) => { setAnswer(null); setMessage(''); run() }

  const lock = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    const value = (name: string) => Number(form.get(name))
    setBusy(true)
    setMessage('')
    try {
      const r: Reply<Answer> = await api('/decision/replay', { method: 'POST', auth: true, body: { product, as_of: date, weeks, price: value('price'), other: value('other'), qty: value('qty') } })
      setAnswer(r.data)
      past.reload()
    } catch (error) {
      setMessage((error as Error).message)
    }
    setBusy(false)
  }
  const small = 'flex min-w-0 flex-col gap-1 text-[14px] font-medium'

  return (
    <Card>
      <h2 className="text-[20px] font-bold">歷史重演</h2>
      <p className="mt-1 text-[15px]">回到過去某一週，只看當時的行情報一次價，鎖定後再看後來賺還是賠。</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <label className={small}>商品<select value={product} onChange={(e) => change(() => setProduct(e.target.value as Slug))} className={field}>{slugList.map((s) => <option key={s} value={s}>{slugs[s].name}</option>)}</select></label>
        <label className={small}>回到哪一週（週日）<select value={date} onChange={(e) => change(() => setAsOf(e.target.value))} className={field}>{days.map((d) => <option key={d} value={d}>{slash(d)}</option>)}</select></label>
        <label className={small}>幾週後交貨<select value={weeks} onChange={(e) => change(() => setWeeks(+e.target.value))} className={field}>{[2, 4, 6, 8].map((w) => <option key={w} value={w}>{w} 週後</option>)}</select></label>
      </div>

      {!then.reply ? <Loading error={then.error} retry={then.reload} /> : (
        <>
          {then.reply.data.weeks.length ? (
            <ForecastChart key={`${product}${date}${weeks}`} name={slugs[product].name} history={then.reply.data.history.map((w) => [w.weekEnd, w.price])} forecast={then.reply.data.weeks} now={new Date(0)} />
          ) : <p className="mt-4 text-[15px]">那時的資料還不夠算預測範圍，只能看當週均價 {then.reply.data.history.at(-1)?.price} 元。</p>}
          <Source meta={{ ...then.reply.meta, note: '畫面只有當時已經知道的行情。範圍用當時以前的資料算出來。' }} />
          <form onSubmit={(e) => void lock(e)} className="mt-4 border-t border-ink/10 pt-4">
            <div className="grid gap-3 sm:grid-cols-3">
              <label className={small}>你會報多少（元/公斤）<input name="price" type="number" inputMode="decimal" min="0.1" step="0.1" required disabled={!!answer} className={field} /></label>
              <label className={small}>其他成本（元/公斤）<input name="other" type="number" inputMode="decimal" min="0" step="0.1" defaultValue="2" required disabled={!!answer} className={field} /></label>
              <label className={small}>數量（公斤）<input name="qty" type="number" inputMode="numeric" min="1" step="1" defaultValue="1000" required disabled={!!answer} className={field} /></label>
            </div>
            {!answer && <button type="submit" disabled={busy} className={`${button} mt-4 bg-forest text-white`}>鎖定報價，看結果</button>}
            <p role="alert" className="mt-2 text-[15px] font-medium text-[#a5452f] empty:hidden">{message}</p>
          </form>
        </>
      )}

      {answer && (
        <div role="status" className={`mt-2 rounded-2xl p-5 ${answer.profit !== null && answer.profit < 0 ? 'bg-tomato text-white' : 'bg-forest text-white'}`}>
          <p className="text-[26px] font-bold">{result(answer)}</p>
          {answer.actual !== null && <p className="mt-1 text-[16px]">到 {slash(answer.target)} 那一週，批發均價是 {answer.actual.toFixed(1)} 元。以這個價格進貨，扣掉其他成本 {answer.other} 元，你報 {answer.price} 元。</p>}
          <button type="button" onClick={() => setAnswer(null)} className="mt-3 rounded-full border-2 border-white px-4 py-1.5 text-[15px] font-bold">再報一次</button>
        </div>
      )}

      {!!past.reply?.data.length && (
        <>
          <h3 className="mt-6 text-[16px] font-bold">我最近的重演</h3>
          <ul className="mt-1 divide-y divide-ink/10">
            {past.reply.data.map((a) => <li key={a.id} className="flex flex-wrap justify-between gap-x-4 py-2 text-[15px]"><span>{a.name}，{slash(a.as_of)} 報 {a.price} 元，{a.weeks} 週後交貨 {int(a.qty)} 公斤</span><b className={a.profit !== null && a.profit < 0 ? 'text-[#a5452f]' : ''}>{result(a)}</b></li>)}
          </ul>
        </>
      )}
    </Card>
  )
}

function AdminLink() {
  const { reply } = useApi<{ admin: boolean }>('/me', true)
  return reply?.data.admin ? <a href="#admin" className="mt-4 inline-block py-2 text-[15px] text-forest underline">前往管理工作台</a> : null
}

export default function WorkbenchPage() {
  return (
    <NeedLogin page="workbench" title="登入後使用業者工作台">
      <Page page="workbench" title="業者工作台">
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <a href="#quote-check" className="rounded-2xl border-2 border-forest bg-white p-5 hover:bg-sprout/20"><b className="text-[18px]">報價檢查</b><span className="mt-1 block text-[15px] text-ink-soft">填報價和成本，看會不會賠</span></a>
          <a href="#quotation" className="rounded-2xl border-2 border-forest bg-white p-5 hover:bg-sprout/20"><b className="text-[18px]">做報價單</b><span className="mt-1 block text-[15px] text-ink-soft">存成 PDF，或複製文字貼到 LINE</span></a>
        </div>
        <div className="mt-4 flex flex-col gap-4"><Watchlist /><Replay /></div>
        <AdminLink />
      </Page>
    </NeedLogin>
  )
}
