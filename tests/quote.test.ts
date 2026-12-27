import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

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
