import test from 'node:test'
import assert from 'node:assert/strict'
import { clampSplit, readLayout } from '../src/layout.js'
import { parseRich } from '../src/problem/rich.js'
import { quickCheck } from '../src/problem/statement.js'
import { fakeStorage, useStorage } from './fake-storage.mjs'

// Why: content text becomes elements, so what is not a mark must stay text
test('rich text reads code, bold and italic, and leaves the rest', () => {
  assert.deepEqual(parseRich('a **b `c`** and *d*'), ['a ', { t: 'strong', x: ['b ', { t: 'code', x: 'c' }] }, ' and ', { t: 'em', x: ['d'] }])
  assert.deepEqual(parseRich('`a**b**` 2 * 3 * 4 <b>x</b>'), [{ t: 'code', x: 'a**b**' }, ' 2 * 3 * 4 <b>x</b>'])
  assert.deepEqual(parseRich(undefined), [])
})

// Why: a question with two near answers would be unfair
test('the quick check needs two endpoints and a top one 1.5 times the next', () => {
  const ep = (share) => ({ title: share, share })
  assert.equal(quickCheck([ep('100 %')]), null)
  assert.equal(quickCheck([ep('59 %'), ep('40 %')]), null)
  assert.equal(quickCheck([ep('20 %'), ep('60 %'), ep('20 %')]).answer, 1)
})

// Why: no size may leave a panel out of reach, whatever storage says
test('panel sizes are clamped, and the statement keeps 400 px', () => {
  assert.equal(clampSplit('x', 5), 24)
  assert.equal(clampSplit('x', 99), 60)
  assert.equal(clampSplit('x', 24, 1000), 40)
  assert.equal(clampSplit('x', 24, 500), 60)
  assert.equal(clampSplit('y', NaN), 68)
  useStorage(() => fakeStorage({ 'syscode.v1.layout': '{"x":"a","y":900}' }))
  assert.deepEqual(readLayout(), { x: 30, y: 82 })
})
