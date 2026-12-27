import assert from 'node:assert/strict'
import { test } from 'node:test'
import { planNotifications, widgetTimeline } from '../src/data/plan.ts'

const now = new Date('2026-12-26T18:10:00+08:00')
const reminder = { day: 27, lead: 2, hour: 19 }

test('今天的鐘點還沒到，就排在今天', () => {
  const [first] = planNotifications(reminder, [], [], [], now)
  assert.equal(first.id, 'quote-2026-12-27')
  assert.equal(first.at, Date.parse('2026-12-26T19:00:00+08:00'))
  assert.equal(first.title, '再 1 天就要報價')
})

test('今天的鐘點已過，排到明天，文字也跟著變', () => {
  const [first] = planNotifications({ ...reminder, hour: 8 }, [], [], [], now)
  assert.equal(first.at, Date.parse('2026-12-27T08:00:00+08:00'))
  assert.equal(first.title, '今天是你的報價日')
})

test('讀過或發過的不再排，每個月各一則', () => {
  const plan = planNotifications(reminder, ['CABBAGE'], ['seed-CABBAGE-2026-11-29'], ['quote-2026-12-27'], now)
  assert.ok(!plan.some((p) => p.id === 'quote-2026-12-27'))
  assert.equal(new Set(plan.map((p) => p.id)).size, plan.length)
  assert.equal(plan.filter((p) => p.id.startsWith('quote-')).length, 12)
  assert.equal(plan.filter((p) => p.id.startsWith('seed-')).length, 1)
})

test('關閉提醒就沒有排程', () => assert.deepEqual(planNotifications(null, ['CABBAGE'], [], [], now), []))

test('小工具：有消息時顯示，過了報價日回到安靜狀態', () => {
  const line = widgetTimeline(reminder, [], [], [], now)
  assert.deepEqual(line[0], { from: '2026-12-26', title: '再 1 天就要報價', body: '報價前，先看會不會賠。', count: 1 })
  assert.equal(line[1].title, '今天是你的報價日')
  assert.deepEqual(line[2], { from: '2026-12-28', title: '目前沒有新消息', body: '下次報價日 1 月 27 日', count: 0 })
})

test('小工具：讀過就安靜，沒設定時引導設定', () => {
  assert.equal(widgetTimeline(reminder, [], [], ['quote-2026-12-27'], now)[0].count, 0)
  assert.deepEqual(widgetTimeline(null, [], [], [], now), [{ from: '2026-12-26', title: '目前沒有新消息', body: '設定報價日，時間到會提醒你', count: 0 }])
})

test('沒核准的風險消息不推播，也不出現在小工具；報價日提醒照常', () => {
  const plan = planNotifications(reminder, ['CABBAGE'], [], [], now)
  assert.ok(plan.length > 0)
  assert.ok(plan.every((p) => p.id.startsWith('quote-')))
  assert.equal(widgetTimeline(null, ['CABBAGE'], [], [], now)[0].count, 0)
  assert.equal(widgetTimeline(null, ['CABBAGE'], ['seed-CABBAGE-2026-11-29'], [], now)[0].title, '高麗菜供苗偏少')
})
