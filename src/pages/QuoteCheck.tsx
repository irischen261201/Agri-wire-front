import { useEffect, useState } from 'react'
import AppHeader from '../components/AppHeader'
import FloatingTool from '../components/FloatingTool'
import InstallApp from '../components/InstallApp'
import { PlainList } from '../components/Parts'
import PriceForecast from '../components/PriceForecast'
import { SignalIcon, SignalLight, signals, SignalTag } from '../components/Signal'
import WidgetCard from '../components/WidgetCard'
import { isNative } from '../data/native'
import { getReminder, QUOTE_STORE, read, saveReminder, write } from '../data/notices'
import { emptyDraft, QUOTATION_STORE, type QuotationDraft } from '../data/quotation'
import { disablePush, enablePush, refreshPush, type PushState } from '../data/push'
import { dataEnd, evaluate, factorsFor, openPeriods, products, reminderIcs, risk, weeksUntil, type ProductId } from '../data/quote'

type Fields = { price: string; cost: string; other: string; qty: string }
type Saved = Partial<Record<ProductId, Fields>>

const money = (n: number) => Math.round(Math.abs(n)).toLocaleString('zh-TW')
const gain = (n: number) => (n < 0 ? `賠 ${money(n)} 元` : `賺 ${money(n)} 元`)
const unit = (n: number) => n.toFixed(1).replace(/\.0$/, '')
const slash = (iso: string) => iso.replaceAll('-', '/')

const levels = {
  now: { title: '現在就會賠', box: 'bg-tomato text-white' },
  high: { title: '很容易賠', box: 'bg-tomato text-white' },
  mid: { title: '有可能賠', box: 'bg-sun text-ink' },
  low: { title: '大多撐得住', box: 'bg-forest text-white' },
}
const effects = { up: '進價可能漲', down: '進價可能跌', unknown: '漲跌趨勢不明' }

function Field({ label, unit: u, value, onChange, bad }: { label: string; unit: string; value: string; onChange: (v: string) => void; bad: boolean }) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-[14px] font-medium">{label}</span>
      <span className={`flex items-center rounded-xl border-2 bg-white focus-within:border-forest ${bad ? 'border-tomato' : 'border-ink/20'}`}>
        <input
          type="text"
          inputMode="decimal"
          value={value}
          aria-invalid={bad}
          onChange={(e) => onChange(e.target.value)}
          className="w-full min-w-0 rounded-xl bg-transparent px-3 py-2.5 text-[22px] font-bold outline-none"
        />
        <span className="shrink-0 pr-3 text-[12px] text-ink-soft">{u}</span>
      </span>
    </label>
  )
}

/** 進價範圍：過去十次有八次的落點，超過「開始賠」的部分塗紅。 */
function CostRange({ low, high, cost, breakEven }: { low: number; high: number; cost: number; breakEven: number }) {
  const min = Math.min(low, breakEven, cost) * 0.9
  const max = Math.max(high, breakEven, cost) * 1.05
  const at = (v: number) => Math.min(100, Math.max(0, ((v - min) / (max - min)) * 100))
  const safeEnd = Math.min(high, Math.max(low, breakEven))
  return (
    <figure>
      <figcaption className="text-[14px] font-medium">交貨時的進價，過去十次有八次落在這段</figcaption>
      <div className="relative mt-9 mb-7 h-5" role="img" aria-label={`進價範圍 ${unit(low)} 到 ${unit(high)} 元，超過 ${unit(breakEven)} 元開始賠`}>
        <div className="absolute inset-0 rounded-full bg-ink/8" />
        <div className="absolute inset-y-0 rounded-l-full bg-field" style={{ left: `${at(low)}%`, width: `${at(safeEnd) - at(low)}%` }} />
        <div className="absolute inset-y-0 rounded-r-full bg-tomato" style={{ left: `${at(safeEnd)}%`, width: `${at(high) - at(safeEnd)}%` }} />
        <div className="absolute -inset-y-2 w-0.5 bg-ink" style={{ left: `${at(breakEven)}%` }} />
        <span className="absolute -top-8 -translate-x-1/2 text-[13px] font-bold whitespace-nowrap" style={{ left: `${Math.min(84, Math.max(16, at(breakEven)))}%` }}>
          {unit(breakEven)} 元開始賠
        </span>
        <span className="absolute top-6 -translate-x-1/2 text-[13px] text-ink-soft" style={{ left: `${at(low)}%` }}>{unit(low)}</span>
        <span className="absolute top-6 -translate-x-1/2 text-[13px] text-ink-soft" style={{ left: `${at(high)}%` }}>{unit(high)}</span>
      </div>
    </figure>
  )
}

const pushText: Record<PushState, string> = {
  on: '已開啟。App 關著時，手機或電腦也會在你選的時間通知。',
  install: 'iPhone 要先把這頁加入主畫面，從主畫面打開後再按「開啟通知」。',
  denied: `還沒允許通知，所以只有打開 App 時才看得到提醒。按「開啟通知」，或到${isNative ? '手機的 App 設定' : '瀏覽器設定'}裡允許。`,
  unsupported: '這個瀏覽器不支援通知，打開 App 時才看得到提醒。',
  error: '通知沒有開成功，請檢查網路後再試一次。',
}

function Reminder() {
  const [setting, setSetting] = useState(getReminder)
  const [day, setDay] = useState(setting?.day ?? 25)
  const [lead, setLead] = useState(setting?.lead ?? 2)
  const [hour, setHour] = useState(setting?.hour ?? 8)
  const [push, setPush] = useState<PushState | null>(null)
  const [busy, setBusy] = useState(false)
  const on = setting?.day === day && setting.lead === lead && setting.hour === hour

  useEffect(() => {
    void refreshPush().then(setPush)
  }, [])

  const turnOn = async () => {
    setBusy(true)
    setPush(await enablePush())
    setBusy(false)
  }

  const save = (next: { day: number; lead: number; hour: number } | null) => {
    saveReminder(next)
    setSetting(next)
    setPush(null)
    if (next) void turnOn()
    else void disablePush()
  }
  const download = () => {
    const url = URL.createObjectURL(new Blob([reminderIcs(day, lead, hour, location.href, new Date())], { type: 'text/calendar' }))
    const a = document.createElement('a')
    a.href = url
    a.download = '報價前提醒.ics'
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  const select = 'rounded-lg border-2 border-ink/20 bg-white px-2 py-2 text-[16px] font-bold'

  return (
    <section id="reminder" className="scroll-mt-4 rounded-2xl bg-sky/30 p-5">
      <h2 className="font-serif text-[20px] font-bold">報價前提醒我</h2>
      <p className="mt-3 flex flex-wrap items-center gap-2 text-[15px]">
        我每月
        <select aria-label="每月報價日" className={select} value={day} onChange={(e) => setDay(+e.target.value)}>
          {Array.from({ length: 28 }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}
        </select>
        日報價，提前
        <select aria-label="提前幾天" className={select} value={lead} onChange={(e) => setLead(+e.target.value)}>
          {[1, 2, 3, 5, 7].map((n) => <option key={n} value={n}>{n}</option>)}
        </select>
        天，
        <select aria-label="幾點推播" className={select} value={hour} onChange={(e) => setHour(+e.target.value)}>
          {Array.from({ length: 24 }, (_, h) => <option key={h} value={h}>{h}:00</option>)}
        </select>
        推播
      </p>
      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
        <button type="button" onClick={() => save(on ? null : { day, lead, hour })} className={`rounded-full border-2 border-forest px-5 py-3 text-[16px] font-bold ${on ? 'bg-white text-forest' : 'bg-forest text-white hover:bg-ink'}`}>
          {on ? '關閉提醒' : setting ? '儲存新設定' : '開始提醒'}
        </button>
        {on && push && push !== 'on' && push !== 'unsupported' && (
          <button type="button" disabled={busy} onClick={() => void turnOn()} className="rounded-full bg-forest px-5 py-3 text-[16px] font-bold text-white hover:bg-ink">開啟通知</button>
        )}
        {/* App 內建的瀏覽器不能下載檔案 */}
        {!isNative && <button type="button" onClick={download} className="py-2 text-[14px] font-medium text-forest underline">也加到行事曆</button>}
      </div>
      <p role="status" className="mt-2 text-[13px] text-ink-soft">
        {!on && setting ? '設定改了，按「儲存新設定」才會生效。' : !on ? '有消息才會提醒，沒有消息時不會打擾你。' : busy ? '正在開啟通知…' : push ? pushText[push] : '已設定。'}
      </p>
    </section>
  )
}

export default function QuoteCheck() {
  const [now] = useState(() => new Date())
  const open = openPeriods(now)
  const [pid, setPid] = useState<ProductId>('CABBAGE')
  const [periodId, setPeriodId] = useState(() => (open.find((p) => weeksUntil(p, now) >= 4) ?? open[0])?.id)
  const [saved, setSaved] = useState<Saved>(() => read<Saved>(QUOTE_STORE, {}))

  useEffect(() => write(QUOTE_STORE, saved), [saved])

  const product = products.find((p) => p.id === pid)!
  const fields = saved[pid] ?? product.example
  const period = open.find((p) => p.id === periodId)
  const num = (v: string) => (v.trim() === '' ? NaN : Number(v.replaceAll(',', '')))
  const q = { price: num(fields.price), cost: num(fields.cost), other: num(fields.other), qty: num(fields.qty) }
  const bad = {
    price: !(Number.isFinite(q.price) && q.price > 0),
    cost: !(Number.isFinite(q.cost) && q.cost > 0),
    other: !(Number.isFinite(q.other) && q.other >= 0),
    qty: !(Number.isFinite(q.qty) && q.qty > 0),
  }
  const valid = !Object.values(bad).some(Boolean)
  const set = (k: keyof Fields) => (v: string) => setSaved((s) => ({ ...s, [pid]: { ...fields, [k]: v } }))

  /** 把這個報價帶進報價單；同一個品項和交貨期只更新價格 */
  const toQuotation = () => {
    const draft = { ...emptyDraft(), ...read<Partial<QuotationDraft>>(QUOTATION_STORE, {}) }
    const name = `${product.name}（${period!.label}交貨）`
    const others = draft.items.filter((i) => i.name !== name && (i.name.trim() || i.price.trim()))
    write(QUOTATION_STORE, { ...draft, items: [...others, { name, unit: '公斤', price: fields.price }] })
    location.hash = '#quotation'
  }

  const weeks = period ? weeksUntil(period, now) : 0
  const r = period && valid ? evaluate(q, risk[pid].ratios[weeks]) : null
  const age = Math.floor((now.getTime() - new Date(`${dataEnd}T00:00:00`).getTime()) / 86_400_000)
  const pick = (on: boolean) => `rounded-xl border-2 font-bold transition ${on ? 'border-forest bg-forest text-white' : 'border-ink/15 bg-white hover:border-field'}`

  return (
    <div className="min-h-screen">
      <AppHeader page="check" />

      <main className="mx-auto max-w-[1040px] px-4 pt-6 pb-16">
        <h1 className="font-serif text-[28px] leading-tight font-bold sm:text-[34px]">這個報價會不會賠？</h1>
        <p className="mt-1 text-[14px] text-ink-soft">行情資料到 {slash(dataEnd)}，距今 {age} 天。進貨成本請填你今天的價格。</p>

        <div className="mt-5 grid items-start gap-5 lg:grid-cols-2">
          <section aria-label="填報價" className="flex flex-col gap-4">
            <div className="grid grid-cols-4 gap-2" role="group" aria-label="選商品">
              {products.map((p) => (
                <button key={p.id} type="button" aria-pressed={p.id === pid} onClick={() => setPid(p.id)} className={`relative flex flex-col items-center px-1 py-2 text-[14px] ${pick(p.id === pid)}`}>
                  <span role="img" aria-label={`AI 判讀${signals[p.signal.trend].label}`} className={`absolute top-1 right-1 flex h-5 w-5 items-center justify-center rounded-full ring-2 ring-white ${signals[p.signal.trend].solid}`}><SignalIcon trend={p.signal.trend} className="h-3.5 w-3.5" /></span>
                  <img src={p.image} alt="" className="h-11 w-14 object-contain" />
                  {p.name}
                </button>
              ))}
            </div>

            <div>
              <p className="mb-1 text-[14px] font-medium">什麼時候交貨</p>
              <div className="grid grid-cols-4 gap-2" role="group" aria-label="交貨時間">
                {open.map((p) => (
                  <button key={p.id} type="button" aria-pressed={p.id === periodId} onClick={() => setPeriodId(p.id)} className={`px-1 py-2.5 text-[14px] ${pick(p.id === periodId)}`}>
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Field label="我要報的價" unit="元/公斤" value={fields.price} onChange={set('price')} bad={bad.price} />
              <Field label="今天進貨成本" unit="元/公斤" value={fields.cost} onChange={set('cost')} bad={bad.cost} />
              <Field label="運費等其他成本" unit="元/公斤" value={fields.other} onChange={set('other')} bad={bad.other} />
              <Field label="數量" unit="公斤" value={fields.qty} onChange={set('qty')} bad={bad.qty} />
            </div>
            {!saved[pid] && <p className="rounded-lg bg-sun/35 px-3 py-2 text-[13px]">目前是範例數字，不是建議報價，請改成你自己的。</p>}
          </section>

          <section aria-label="試算結果" aria-live="polite" className="overflow-hidden rounded-2xl border border-ink/10 bg-white">
            {!period ? (
              <p className="p-5 text-[16px]">這份資料涵蓋的交貨期都過了，要先更新資料才能試算。</p>
            ) : !r ? (
              <p className="p-5 text-[16px]">請把紅框的欄位填成大於 0 的數字，其他成本可以填 0。</p>
            ) : (
              <>
                <div className={`px-5 py-4 ${levels[r.level].box}`}>
                  <p className="font-serif text-[32px] leading-tight font-bold">{levels[r.level].title}</p>
                  <p className="mt-1 text-[16px]">
                    {r.level === 'now'
                      ? `你的成本已經比報價高，每公斤賠 ${unit(q.cost - r.breakEven)} 元。`
                      : r.lossShare === 0
                        ? '照過去的漲跌幅，沒有出現過會賠的情況。'
                        : `照過去的漲跌幅，10 次${r.times === 0 ? '不到 1 次' : `約有 ${r.times} 次`}會賠。`}
                  </p>
                </div>
                <div className="flex flex-col gap-4 p-5">
                  <CostRange low={r.low} high={r.high} cost={q.cost} breakEven={r.breakEven} />
                  <dl className="grid grid-cols-3 divide-x divide-ink/10 text-center">
                    {[
                      ['進價偏低時', r.best],
                      ['進價不變', r.now],
                      ['進價偏高時', r.worst],
                    ].map(([label, v]) => (
                      <div key={label as string} className="px-1">
                        <dt className="text-[13px] text-ink-soft">{label}</dt>
                        <dd className={`text-[15px] font-bold whitespace-nowrap sm:text-[17px] ${(v as number) < 0 ? 'text-[#a5452f]' : 'text-forest'}`}>{gain(v as number)}</dd>
                      </div>
                    ))}
                  </dl>
                  <p className="text-[12px] leading-relaxed text-ink-soft">
                    假設你的進價和臺北一、二市場同比例漲跌。這是過去的情況，不是對未來的保證，也不是建議報價。
                    {product.series && `${product.series}只有三個冬天的資料可比，請保守看。`}
                  </p>
                  {/* 範例數字不能帶進報價單 */}
                  {saved[pid] && (
                    <button type="button" onClick={toQuotation} className="self-start rounded-full border-2 border-forest bg-white px-5 py-2.5 text-[15px] font-bold text-forest hover:bg-forest hover:text-white">
                      用這個價格做報價單
                    </button>
                  )}
                </div>
              </>
            )}
          </section>
        </div>

        {period && (
          <section className="mt-10">
            <h2 className="font-serif text-[22px] font-bold">{product.name}交貨前要注意什麼</h2>
            <div className="mt-3 rounded-2xl border-2 border-field bg-white p-5">
              <p className="mb-2 text-[13px] font-bold text-forest">AI 判讀</p>
              <SignalLight {...product.signal} />
              <p className="mt-2 mb-4 border-b border-ink/10 pb-3 text-[13px] text-ink-soft">紅色上升線是行情偏漲，綠色下降線是偏跌，和股市一樣；灰色是看不出方向。行情漲，你的進價也會跟著變貴。</p>
              <PlainList items={product.aiReading} />
              <p className="mt-2 text-[12px] text-ink-soft">
                Claude 於 {slash(product.readingDate)} 依下列官方資料撰寫，尚未經人工審核。上面的賠賺試算不使用這段文字。
              </p>
            </div>
            <ul className="mt-4 divide-y divide-ink/10 rounded-2xl border border-ink/10 bg-white">
              {factorsFor(product, period, weeks).map((f) => (
                <li key={f.title} className="flex gap-3 p-4">
                  <img src={f.image} alt="" className="h-12 w-14 shrink-0 object-contain" />
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-2">
                      <b className="text-[16px]">{f.title}</b>
                      <SignalTag trend={f.effect} label={effects[f.effect]} />
                    </p>
                    <p className="mt-1 text-[16px]">{f.plain}</p>
                    <p className="mt-0.5 text-[14px] text-ink-soft">{f.fact}。{f.note}。</p>
                    <p className="mt-0.5 text-[12px] text-ink-soft">來源：{f.source}</p>
                  </div>
                </li>
              ))}
            </ul>
            <PriceForecast key={pid} name={product.name} history={risk[pid].history} forecast={risk[pid].forecast} now={now} source={product.series ? `（${product.series}）` : ''} />
          </section>
        )}

        <div className="mt-8 grid items-start gap-5 lg:grid-cols-2">
          <Reminder />
          <WidgetCard />
          <FloatingTool />
          <InstallApp />
        </div>
      </main>
    </div>
  )
}
