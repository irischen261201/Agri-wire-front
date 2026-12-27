import { useEffect, useState } from 'react'
import { button, Card, Loading, NeedLogin, Page, Tabs } from '../components/Parts'
import { api, int, modeText, slash, useApi, type ApiError } from '../data/api'
import { PUSH_API, refreshApproved } from '../data/push'
import type { Typhoon } from './ProductPage'

const when = (iso: string) => new Date(iso).toLocaleString('zh-TW', { timeZone: 'Asia/Taipei', dateStyle: 'medium', timeStyle: 'short' })
const alertText = 'mb-3 text-[15px] font-medium text-[#a5452f] empty:hidden'

interface Item {
  id: string
  title: string
  body: string
  approved: boolean | null
  decidedAt: string | null
}

/** 推播核准：風險消息要先在這裡核准，使用者才會收到。 */
function PushTab() {
  const [items, setItems] = useState<Item[] | null>(null)
  const [error, setError] = useState<ApiError | null>(null)
  const [busy, setBusy] = useState(false)

  const call = async (body?: { id: string; approved: boolean }) => {
    setBusy(true)
    setError(null)
    try {
      // 推播後端回傳 { notices }，沒有包在 data 裡
      const reply = (await api('/admin', { base: PUSH_API, auth: true, method: body ? 'POST' : 'GET', body })) as unknown as { notices: Item[] }
      setItems(reply.notices)
      if (body) void refreshApproved()
    } catch (e) {
      setError(e as ApiError)
    }
    setBusy(false)
  }
  useEffect(() => void call(), [])

  if (!items) return <Loading error={error} retry={() => void call()} />
  return (
    <>
      <p className="mb-3 text-[14px] text-ink-soft">由官方資料產生的風險消息，核准後使用者才會收到。使用者自己設定的報價日提醒不用核准。</p>
      <p role="alert" className={alertText}>{error?.message}</p>
      {!items.length && <p className="text-[16px]">目前沒有需要核准的消息。</p>}
      <ul className="flex flex-col gap-4">
        {items.map((n) => (
          <li key={n.id} className="rounded-2xl border border-ink/10 bg-white p-5">
            <p className="text-[13px] font-bold text-ink-soft">{n.approved === null ? '待核准' : `${n.approved ? '已核准' : '已停發'}，${when(n.decidedAt!)}`}</p>
            <h2 className="mt-1 text-[18px] font-bold">{n.title}</h2>
            <p className="mt-1 text-[15px] leading-relaxed">{n.body}</p>
            <p className="mt-1 text-[13px] text-ink-soft">來源：農糧署供苗預警</p>
            <div className="mt-3 flex gap-3">
              {n.approved !== true && <button type="button" disabled={busy} onClick={() => void call({ id: n.id, approved: true })} className={`${button} bg-forest text-white`}>核准發送</button>}
              {n.approved !== false && <button type="button" disabled={busy} onClick={() => void call({ id: n.id, approved: false })} className={`${button} bg-white text-forest`}>{n.approved ? '停止發送' : '不發送'}</button>}
            </div>
          </li>
        ))}
      </ul>
    </>
  )
}

const reviewText = { PENDING_REVIEW: '待核准', APPROVED: '已核准', REJECTED: '不採用' }

function TyphoonTab() {
  const { reply, error, reload } = useApi<Typhoon[]>('/risk/typhoons')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  if (!reply) return <Loading error={error} retry={reload} />
  const review = async (id: string, status: Typhoon['review_status']) => {
    setBusy(true)
    setMessage('')
    try {
      await api(`/admin/typhoons/${id}/review`, { method: 'POST', auth: true, body: { status } })
      reload()
    } catch (e) {
      setMessage((e as Error).message)
    }
    setBusy(false)
  }
  const time = (label: string, iso: string | null) => iso && <li>{label}：{when(iso)}</li>
  return (
    <>
      <p className="mb-3 text-[14px] text-ink-soft">颱風警報時間是人工抄錄的。請打開氣象署的詳細頁核對時間，一致再核准。核准後才會出現在商品的「颱風影響」。</p>
      <p role="alert" className={alertText}>{message}</p>
      <ul className="grid gap-4 md:grid-cols-2">
        {reply.data.map((t) => (
          <li key={t.id} className="flex flex-col rounded-2xl border border-ink/10 bg-white p-5">
            <p className="text-[13px] font-bold text-ink-soft">{t.in_event_analysis ? reviewText[t.review_status] : '只發海上警報，不納入分析'}</p>
            <h2 className="mt-1 text-[18px] font-bold">{t.id.slice(0, 4)} 年 {t.name}<span className="ml-2 text-[14px] font-normal text-ink-soft">{t.name_en}</span></h2>
            <ul className="mt-1 text-[15px]">
              {time('發布海上警報', t.sea_warning_issued_at)}{time('發布陸上警報', t.land_warning_issued_at)}{time('解除陸上警報', t.land_warning_lifted_at)}{time('解除海上警報', t.sea_warning_lifted_at)}
            </ul>
            <p className="mt-1 text-[13px] text-ink-soft">抄錄：{t.transcribed_by}。<a href={t.detail_url} target="_blank" rel="noreferrer" className="text-forest underline">打開氣象署詳細頁</a></p>
            {t.in_event_analysis && (
              <div className="mt-3 flex flex-wrap gap-3">
                {t.review_status !== 'APPROVED' && <button type="button" disabled={busy} onClick={() => void review(t.id, 'APPROVED')} className={`${button} bg-forest text-white`}>核准</button>}
                {t.review_status !== 'REJECTED' && <button type="button" disabled={busy} onClick={() => void review(t.id, 'REJECTED')} className={`${button} bg-white text-forest`}>不採用</button>}
              </div>
            )}
          </li>
        ))}
      </ul>
    </>
  )
}

interface Status { table: string; source: string; data_mode: string; rows: number; latest: string | null; fetched_at: string | null; loaded_at: string | null; loaded_rows: number | null }
const tableNames: Record<string, string> = {
  products: '商品', markets: '市場', countries: '進口國家', product_code_maps: '代碼對照', weather_stations: '氣象測站', weather_station_products: '測站與商品對照',
  market_prices: '批發行情', market_closures: '休市日', seedling_reports: '供苗', typhoon_events: '颱風事件', typhoon_warning_snapshots: '颱風警報', weather_daily: '每日氣象', monthly_imports: '每月進口',
}

function StatusTab() {
  const { reply, error, reload } = useApi<Status[]>('/system/data-status', true)
  const [busy, setBusy] = useState('')
  const [message, setMessage] = useState('')
  if (!reply) return <Loading error={error} retry={reload} />
  const refill = async (table: string) => {
    setBusy(table)
    setMessage('')
    try {
      const r = await api<{ rows: number }>('/admin/reload', { method: 'POST', auth: true, body: { table } })
      setMessage(`${tableNames[table]}已重新載入 ${int(r.data.rows)} 筆。`)
      reload()
    } catch (e) {
      setMessage((e as Error).message)
    }
    setBusy('')
  }
  const th = 'py-2 pr-4 text-left text-[13px] font-medium whitespace-nowrap text-ink-soft'
  const td = 'border-t border-ink/10 py-2 pr-4 text-[15px] whitespace-nowrap'
  return (
    <Card>
      <p className="text-[15px]">MVP 的資料固定到 {slash(reply.meta.data_end!)}，不會自動更新。「重新載入」是從 ETL 的固定版本再讀一次，用在資料筆數不對的時候。</p>
      <p role="status" className="mt-2 min-h-6 text-[15px] font-medium">{message}</p>
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead><tr><th className={th}>資料</th><th className={th}>筆數</th><th className={th}>最新一筆</th><th className={th}>來源</th><th className={th}>取得方式</th><th className={th}>原始檔抓取時間</th><th className={th} /></tr></thead>
          <tbody>
            {reply.data.map((s) => (
              <tr key={s.table}>
                <td className={`${td} font-bold`}>{tableNames[s.table]}</td>
                <td className={td}>{int(s.rows)}{s.loaded_rows !== null && s.loaded_rows !== s.rows && <span className="ml-1 text-[#a5452f]">應為 {int(s.loaded_rows)}</span>}</td>
                <td className={td}>{s.latest ? slash(s.latest) : '不適用'}</td><td className={td}>{s.source}</td><td className={td}>{modeText[s.data_mode]}</td>
                <td className={td}>{s.fetched_at ? when(s.fetched_at) : '不適用'}</td>
                <td className={td}><button type="button" disabled={!!busy} onClick={() => void refill(s.table)} className="py-1 text-forest underline disabled:opacity-40">{busy === s.table ? '載入中…' : '重新載入'}</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  )
}

const tabs = [
  { id: 'push', label: '推播核准', view: PushTab },
  { id: 'typhoon', label: '颱風核准', view: TyphoonTab },
  { id: 'status', label: '資料狀態', view: StatusTab },
] as const

function Admin() {
  const [tab, setTab] = useState<(typeof tabs)[number]['id']>('push')
  const me = useApi<{ admin: boolean }>('/me', true)
  const View = tabs.find((t) => t.id === tab)!.view
  return (
    <Page page="admin" title="管理工作台">
      {!me.reply ? <Loading error={me.error} retry={me.reload} /> : !me.reply.data.admin ? <p className="mt-4 text-[16px]">這個帳號不是管理者，不能使用這一頁。</p> : (
        <>
          <Tabs label="管理項目" items={[...tabs]} value={tab} onChange={setTab} />
          <div className="mt-4"><View /></div>
        </>
      )}
    </Page>
  )
}

export default function AdminPage() {
  return <NeedLogin page="admin" title="登入後使用管理工作台"><Admin /></NeedLogin>
}
