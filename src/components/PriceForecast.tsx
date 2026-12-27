import { dataEnd, forecastWeeks, type Product } from '../data/quote'

const day = (iso: string) => iso.slice(5).replace('-', '/').replace(/^0/, '')
const weekStart = (iso: string) => {
  const d = new Date(`${iso}T00:00:00`)
  d.setDate(d.getDate() - 6)
  return `${d.getMonth() + 1}/${String(d.getDate()).padStart(2, '0')}`
}

/** 價格預測只是參考，預設收合，不影響上面的賠賺試算。 */
export default function PriceForecast({ product, now }: { product: Product; now: Date }) {
  const weeks = forecastWeeks(product.id, now)
  if (!weeks.length) return null

  const max = Math.max(...weeks.map((w) => w.high))
  const errors = weeks.map((w) => w.error)
  const [least, most] = [Math.min(...errors), Math.max(...errors)]

  return (
    <details className="mt-4 rounded-2xl border border-ink/10 bg-white">
      <summary className="cursor-pointer px-5 py-4 text-[16px] font-bold">
        未來 {weeks.length} 週價格預測<span className="ml-2 text-[13px] font-normal text-ink-soft">僅供參考</span>
      </summary>
      <div className="px-5 pb-5">
        <p className="rounded-lg bg-sun/35 px-3 py-2 text-[14px]">
          誤差很大：拿過去的資料測試，平均會差 {least === most ? least : `${least}% 到 ${most}`}%。請不要直接拿來報價。
        </p>
        <table className="mt-3 w-full text-[15px]">
          <caption className="sr-only">{product.name}每週批發均價預測，單位元/公斤</caption>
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
                <td className="w-1/2 py-2.5">
                  {Math.round(w.low)}–{Math.round(w.high)}
                  <span className="relative mt-1 block h-2 rounded-full bg-ink/8" aria-hidden="true">
                    <span className="absolute inset-y-0 rounded-full bg-field" style={{ left: `${(w.low / max) * 100}%`, right: `${100 - (w.high / max) * 100}%` }} />
                    <span className="absolute -inset-y-0.5 w-1 -translate-x-1/2 rounded bg-ink" style={{ left: `${(w.price / max) * 100}%` }} />
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-3 text-[12px] leading-relaxed text-ink-soft">
          臺北一、二市場的每週批發均價，不是你的進價。從 {dataEnd.replaceAll('-', '/')} 的最新行情出發，逐週靠向前兩年同一時期的價格。可能範圍依過去的誤差估計，10 次約有 8 次落在裡面。沒有考慮天氣、供苗和休市。
        </p>
      </div>
    </details>
  )
}
