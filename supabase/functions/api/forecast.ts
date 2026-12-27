// 價格預測：和 scripts/build_risk_data.py 的算法相同，這裡可以指定只用某一天以前的資料。
// 從最新週均價出發，12 週內逐週靠向前兩年同一週的平均；範圍是過去誤差的 10–90 百分位。
export const STEPS = 12
const YEAR = 52
const FIRST_TEST = 56
/** 至少要有這麼多次回測，才給範圍 */
const MIN_TESTS = 20

export interface Week {
  weekEnd: string
  /** 沒有交易的週是 null，不補值 */
  price: number | null
}
export interface Ahead {
  weekEnd: string
  price: number
  low: number
  high: number
  /** 回測平均誤差（%） */
  error: number
  tests: number
}

const DAY = 86_400_000
export const addDays = (iso: string, days: number) => new Date(Date.parse(iso) + days * DAY).toISOString().slice(0, 10)
const round1 = (n: number) => Math.round(n * 10) / 10

/** y 是對數週均價，空的週先沿用前一週，只為了對齊去年同一週 */
function predict(y: number[], end: number) {
  const starts = [1, 2].map((k) => end - YEAR * k).filter((s) => s >= 0)
  return Array.from({ length: STEPS }, (_, i) => {
    const weight = (i + 1) / STEPS
    return y[end - 1] * (1 - weight) + (starts.reduce((sum, s) => sum + y[s + i], 0) / starts.length) * weight
  })
}

/** 線性內插百分位，和 numpy.quantile 預設相同 */
function quantile(sorted: number[], q: number) {
  const at = (sorted.length - 1) * q
  const i = Math.floor(at)
  return sorted[i] + (sorted[Math.min(i + 1, sorted.length - 1)] - sorted[i]) * (at - i)
}

/** 傳入連續的週；最後一週要有價格。資料不夠時回傳空陣列。 */
export function forecast(weeks: Week[]): Ahead[] {
  if (weeks.length <= FIRST_TEST || weeks[0].price === null || weeks[weeks.length - 1].price === null) return []
  const y: number[] = []
  for (const w of weeks) y.push(w.price === null ? y[y.length - 1] : Math.log(w.price))
  const errors: number[][] = Array.from({ length: STEPS }, () => [])
  for (let t = FIRST_TEST; t < y.length; t++) {
    if (weeks[t - 1].price === null) continue
    const guess = predict(y, t)
    for (let h = 0; h < STEPS && t + h < y.length; h++) if (weeks[t + h].price !== null) errors[h].push(y[t + h] - guess[h])
  }
  const out: Ahead[] = []
  for (const [h, center] of predict(y, y.length).entries()) {
    const e = errors[h].sort((a, b) => a - b)
    if (e.length < MIN_TESTS) break
    out.push({
      weekEnd: addDays(weeks[weeks.length - 1].weekEnd, 7 * (h + 1)),
      price: round1(Math.exp(center)),
      low: round1(Math.exp(center + quantile(e, 0.1))),
      high: round1(Math.exp(center + quantile(e, 0.9))),
      error: Math.round((e.reduce((sum, v) => sum + Math.abs(Math.exp(-v) - 1), 0) / e.length) * 100),
      tests: e.length,
    })
  }
  return out
}
