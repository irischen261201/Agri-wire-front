import { Card, Loading, NeedLogin, Page, Source } from '../components/Parts'
import { SignalTag } from '../components/Signal'
import { signalOf } from '../data/quote'
import { modeText, slash, slugs, useApi, type FeedCard, type ProductSummary, type Slug } from '../data/api'

/** 近 13 週的小走勢線，只看形狀；數字寫在旁邊 */
function Spark({ values }: { values: (number | null)[] }) {
  const known = values.filter((v) => v !== null)
  const [min, max] = [Math.min(...known), Math.max(...known)]
  const at = (v: number, i: number) => `${((i / (values.length - 1)) * 96 + 2).toFixed(1)} ${(30 - ((v - min) / (max - min || 1)) * 26).toFixed(1)}`
  let path = ''
  values.forEach((v, i) => { if (v !== null) path += `${i && values[i - 1] !== null ? 'L' : 'M'}${at(v, i)}` })
  return <svg width="100" height="34" aria-hidden="true"><path d={path} className="fill-none stroke-forest" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" /></svg>
}

function ProductCard({ p }: { p: ProductSummary }) {
  const c = p.change_pct
  return (
    <a href={`#product/${p.slug}`} className="flex flex-col gap-2 rounded-2xl border border-ink/10 bg-white p-4 hover:border-forest">
      <span className="flex items-center gap-3">
        <img src={slugs[p.slug].image} alt="" className="h-11 w-11 object-contain" />
        <span className="flex-1 text-[18px] font-bold">{p.name}{p.series === 'import' && <span className="ml-1.5 text-[13px] font-normal text-ink-soft">進口</span>}</span>
        <Spark values={p.recent} />
      </span>
      <span className="flex items-baseline justify-between gap-2">
        <span><b className="text-[24px]">{p.price.toFixed(1)}</b><span className="ml-1 text-[13px] text-ink-soft">元/公斤</span></span>
        <span className={`text-[14px] font-bold ${c === null || Math.abs(c) < 5 ? 'text-ink-soft' : c > 0 ? 'text-[#c62f2f]' : 'text-[#1f7a3d]'}`}>
          {c === null ? '4 週前沒有交易' : c === 0 ? '和 4 週前一樣' : `比 4 週前${c > 0 ? `漲 ${c}` : `跌 ${-c}`}%`}
        </span>
      </span>
      <span className="flex items-center gap-2 border-t border-ink/10 pt-2 text-[13px] text-ink-soft">AI 判讀<SignalTag trend={signalOf(p.slug).trend} /></span>
    </a>
  )
}

function Dashboard() {
  const list = useApi<ProductSummary[]>('/products')
  const watch = useApi<Slug[] | null>('/me/watchlist', true)
  const feed = useApi<FeedCard[]>('/intelligence/feed')
  const mine = watch.reply?.data
  const all = list.reply?.data ?? []
  const followed = mine ? all.filter((p) => mine.includes(p.slug)) : all
  const others = mine ? all.filter((p) => !mine.includes(p.slug)) : []
  const news = feed.reply?.data.filter((n) => !mine?.length || n.product === null || mine.includes(n.product))

  return (
    <Page page="dashboard" title="商品儀表板" intro={list.reply && `資料固定到 ${slash(list.reply.meta.data_end!)}，不是今天的行情。`}>
      {!list.reply ? <Loading error={list.error} retry={list.reload} /> : (
        <>
          <div className="mt-5 flex items-baseline justify-between">
            <h2 className="text-[20px] font-bold">{mine ? '我關注的商品' : '全部商品'}</h2>
            <a href="#workbench" className="py-2 text-[14px] text-forest underline">選擇關注商品</a>
          </div>
          {mine && !followed.length && <p className="mt-2 text-[15px]">還沒有關注商品，先從下面的商品看起，或到工作台勾選。</p>}
          <div className="mt-2 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{followed.map((p) => <ProductCard key={p.slug} p={p} />)}</div>
          {!!others.length && (
            <>
              <h2 className="mt-8 text-[20px] font-bold">其他商品</h2>
              <div className="mt-2 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{others.map((p) => <ProductCard key={p.slug} p={p} />)}</div>
            </>
          )}
          <Source meta={{ ...list.reply.meta, note: '臺北一、二市場最近一週的加權批發均價。蘋果和櫻桃看進口貨，其他看國產貨。AI 判讀的紅色上升線是偏漲，綠色下降線是偏跌，尚未經人工審核。' }} />
        </>
      )}

      <h2 className="mt-8 text-[20px] font-bold">最新情報</h2>
      {!news ? <Loading error={feed.error} retry={feed.reload} /> : (
        <div className="mt-2 grid gap-3 md:grid-cols-2">
          {news.map((n) => (
            <Card key={n.id}>
              <p className="text-[13px] font-bold text-forest">{n.category}</p>
              <h3 className="mt-1 text-[17px] font-bold">{n.product ? <a href={`#product/${n.product}`} className="hover:underline">{n.title}</a> : n.title}</h3>
              <p className="mt-1 text-[15px]">{n.body}</p>
              <p className="mt-2 text-[12px] text-ink-soft">來源：{n.source}（{modeText[n.data_mode]}），觀測到 {slash(n.observed)}</p>
            </Card>
          ))}
        </div>
      )}
    </Page>
  )
}

export default function DashboardPage({ page }: { page: 'dashboard' | 'login' }) {
  return <NeedLogin page={page} title={page === 'login' ? '登入平台' : '商品儀表板'}><Dashboard /></NeedLogin>
}
