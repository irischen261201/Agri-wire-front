import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { outlook, trendOf } from '../src/data/outlook.ts'

const risk = JSON.parse(readFileSync(new URL('../src/data/risk.json', import.meta.url), 'utf8'))
const fruits = ['ORANGE', 'APPLE', 'CHERRY']

test('七項商品都有 1–12 週的漲跌範圍，而且由低到高', () => {
  assert.equal(Object.keys(risk.products).length, 7)
  for (const [id, p] of Object.entries<any>(risk.products)) {
    for (let h = 1; h <= 12; h++) {
      const r: number[] = p.ratios[h]
      assert.equal(r.length, 101, `${id} ${h}`)
      assert.ok(r.every((v, i) => v > 0 && (i === 0 || v >= r[i - 1])), `${id} ${h}`)
    }
  }
})

test('水果有進口或到貨量，蔬菜沒有；推播用的供苗檔只有蔬菜', () => {
  for (const [id, p] of Object.entries<any>(risk.products)) assert.equal(Boolean(p.supply), fruits.includes(id), id)
  const seed = JSON.parse(readFileSync(new URL('../supabase/functions/push/seedlings.json', import.meta.url), 'utf8'))
  assert.ok(fruits.every((id) => !(id in seed.products)))
})

test('價格預測的白話說明先講方向，數字放佐證', () => {
  const week = (price: number, high: number, error: number) => ({ weekEnd: '2027-01-03', price, low: 1, high, error, tests: 90 })
  const say = (price: number, high: number, error: number) => outlook('高麗菜', { weekEnd: '2026-11-29', price: 20 }, [week(price, high, error)])
  const find = (list: ReturnType<typeof say>, label: string) => list.find((x) => x.label === label)
  assert.match(find(say(14, 25, 38), '走勢')!.text, /便宜不少/)
  assert.match(find(say(18, 25, 38), '走勢')!.text, /便宜一些/)
  assert.match(find(say(20.5, 25, 38), '走勢')!.text, /差不多/)
  assert.match(find(say(26, 30, 38), '走勢')!.text, /貴不少/)
  assert.match(find(say(14, 25, 38), '要小心')!.text, /反過來變貴/)
  assert.equal(find(say(14, 20, 38), '要小心'), undefined)
  assert.match(find(say(14, 25, 38), '準不準')!.text, /不要直接拿來報價/)
  // 結論裡只能有週數和日期，價格和百分比都放佐證
  for (const p of say(14, 25, 38)) assert.doesNotMatch(p.text, /%|元/)
})

test('漲跌不到 5% 不亮紅綠燈', () => {
  assert.deepEqual([0.06, -0.06, 0.04, -0.04, 0].map(trendOf), ['up', 'down', 'unknown', 'unknown', 'unknown'])
})
