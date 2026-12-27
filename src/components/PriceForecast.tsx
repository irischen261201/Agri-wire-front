import { dataEnd, upcoming, type ForecastWeek } from '../data/quote'
import { outlook, trendOf } from '../data/outlook'
import { PlainList } from './Parts'
import { SignalTag } from './Signal'
import ForecastChart from './ForecastChart'

const day = (iso: string) => iso.slice(5).replace('-', '/').replace(/^0/, '')
const weekStart = (iso: string) => {
  const d = new Date(`${iso}T00:00:00`)
  d.setDate(d.getDate() - 6)
  return `${d.getMonth() + 1}/${String(d.getDate()).padStart(2, '0')}`
}

/** 價格預測只是參考，放在風險因素後面，不影響上面的賠賺試算。 */
export default function PriceForecast({ name, history, forecast, now, source = '' }: {
  name: string
  history: [string, number | null][]
  forecast: ForecastWeek[]
  now: Date
  /** 國產或進口，要特別說明時才填 */
  source?: string
}) {
  const weeks = upcoming(forecast, now)
  if (!weeks.length) return null

  // 從最後一筆行情畫到最後一個要顯示的週，中間不斷線
  const ahead = forecast.slice(0, forecast.indexOf(weeks[weeks.length - 1]) + 1)
  const [weekEnd, price] = history.filter((w) => w[1] !== null).at(-1)!
  const last = { weekEnd, price: price! }

  return (
    <details open className="mt-4 rounded-2xl border border-ink/10 bg-white">
      <summary className="cursor-pointer px-5 py-4 text-[16px] font-bold">
        未來 {weeks.length} 週價格趨勢與預測範圍<span className="ml-2 text-[13px] font-normal text-ink-soft">僅供參考</span>
        <span className="ml-2"><SignalTag trend={trendOf(weeks[weeks.length - 1].price / last.price - 1)} label={{ up: '推估往上', down: '推估往下', unknown: '推估差不多' }[trendOf(weeks[weeks.length - 1].price / last.price - 1)]} /></span>
      </summary>
      <div className="px-5 pb-5">
        <PlainList items={outlook(name, last, weeks)} />
        <ForecastChart name={name} history={history} forecast={ahead} now={now} />
        <table className="mt-4 w-full text-[15px]">
          <caption className="sr-only">{name}每週批發均價預測，單位元/公斤</caption>
          <thead>
            <tr className="text-left text-[13px] text-ink-soft">
              <th className="py-1 font-medium">哪一週</th>
              <th className="py-1 font-medium">參考價</th>
              <th className="py-1 font-medium">可能範圍（元/公斤）</th>
            </tr>
          </thead>
          <tbody>
            {weeks.map((w) => (
              <tr key={w.weekEnd} className="border-t border-ink/10">
                <td className="py-2.5 pr-2 whitespace-nowrap">{weekStart(w.weekEnd)}–{day(w.weekEnd)}</td>
                <td className="py-2.5 pr-3 text-[18px] font-bold">{Math.round(w.price)}</td>
                <td className="py-2.5">
                  {Math.round(w.low)}–{Math.round(w.high)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-3 text-[12px] leading-relaxed text-ink-soft">
          臺北一、二市場的每週批發均價{source}，不是你的進價。從 {dataEnd.replaceAll('-', '/')} 的最新行情出發，逐週靠向前兩年同一時期的價格。可能範圍依過去的誤差估計，10 次約有 8 次落在裡面。沒有考慮天氣、供苗和休市。
        </p>
      </div>
    </details>
  )
}
