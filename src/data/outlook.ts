import type { ForecastWeek } from './quote'

/** 批發行情的方向；看不出來就是 unknown */
export type Trend = 'up' | 'down' | 'unknown'

/** 差不到 5% 就當成沒有方向 */
export const trendOf = (change: number): Trend => (Math.abs(change) < 0.05 ? 'unknown' : change > 0 ? 'up' : 'down')

/** 白話說明的一列：先講結論，fact 是佐證的數字 */
export interface Plain {
  label: string
  text: string
  fact?: string
}

const day = (iso: string) => `${+iso.slice(5, 7)} 月 ${+iso.slice(8)} 日`
const yuan = (n: number) => `${Math.round(n)} 元`

/**
 * 把價格預測翻成白話。文字由固定規則產生，不經 AI。
 * weeks 是畫面上要顯示的週，last 是最後一筆實際週均價。
 */
export function outlook(name: string, last: { weekEnd: string; price: number }, weeks: ForecastWeek[]): Plain[] {
  const end = weeks[weeks.length - 1]
  const change = end.price / last.price - 1
  const size = Math.abs(change)
  const up = change > 0
  const [month, date] = [+last.weekEnd.slice(5, 7), +last.weekEnd.slice(8)]
  const now = `${month} 月${date < 11 ? '初' : date < 21 ? '中' : '底'}`
  const flat = trendOf(change) === 'unknown'
  const peak = weeks.reduce((a, b) => (b.high > a.high ? b : a))
  const errors = weeks.map((w) => w.error)
  const [least, most] = [Math.min(...errors), Math.max(...errors)]

  const out: Plain[] = [
    {
      label: '走勢',
      text: flat ? `${name}接下來 ${weeks.length} 週的價格，可能和 ${now}差不多。` : `${name}接下來 ${weeks.length} 週，可能比 ${now}${size < 0.15 ? `${up ? '貴' : '便宜'}一些` : `${up ? '貴' : '便宜'}不少`}。`,
      fact: `${now}每公斤約 ${yuan(last.price)}，${day(end.weekEnd)}那週推估約 ${yuan(end.price)}。`,
    },
    {
      label: '為什麼',
      text: flat ? '前兩年同一時期的價格，和最近的價格差不多。' : `前兩年同一時期的價格比較${up ? '高' : '低'}，所以推估會慢慢往${up ? '上' : '下'}走。`,
    },
  ]
  if (peak.high > last.price * 1.05) {
    out.push({
      label: '要小心',
      text: `${!flat && !up ? '也可能反過來變貴' : up ? '也可能漲得更多' : '也可能突然變貴'}，報價要留空間。`,
      fact: `偏高的情況，${day(peak.weekEnd)}那週每公斤約 ${yuan(peak.high)}。`,
    })
  }
  out.push(
    {
      label: '準不準',
      text: most > 30 ? '常常差很多，只能看大方向，不要直接拿來報價。' : most > 15 ? '會有落差，可以參考，但不要直接拿來報價。' : '在七項商品裡算比較準，但還是會有落差。',
      fact: `拿過去的資料測試，平均差 ${least === most ? '' : `${least}% 到 `}${most}%。`,
    },
    { label: '沒算到', text: '天氣、菜苗或進口多寡，還有過年休市都沒有算在內，實際價格可能因此不同。' },
  )
  return out
}
