import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { clampSplit, readLayout } from '../src/layout.js'
import { passedText, zoneNote } from '../src/problem/results.js'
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

// Why: only a passed zone loss on a drawing without zones is explained, and the choice for no zone says the same rule
test('a drawing without zones is told how its parts count', () => {
  const sent = (...parts) => JSON.stringify({ parts, arrows: [] })
  const test = { id: 'H-G13', status: 'pass' }
  assert.equal(zoneNote(test, sent({ id: 'a' })), 'No zones drawn: every part counts as spread over all zones.')
  assert.equal(zoneNote(test, sent({ id: 'a' }, { id: 'b', zone: 'zone-a' })), '')
  assert.equal(zoneNote({ ...test, status: 'fail' }, sent({ id: 'a' })), '')
  assert.equal(zoneNote({ id: 'H-G12', status: 'pass' }, sent({ id: 'a' })), '')
  // the problem's own row passes for the same reason
  assert.match(zoneNote({ id: 'H-S-us-02', title: 'A created link survives the loss of a zone', status: 'pass' }, sent({ id: 'a' })), /^No zones drawn/)
  assert.match(readFileSync(new URL('../src/canvas/Card.jsx', import.meta.url), 'utf8'), /<option value="">None \(spread over all zones\)<\/option>/)
})

// Why: with accounts switched off the hint to sign in would lead nowhere
test('a visitor hears of hidden tests only where signing in is possible', () => {
  assert.equal(passedText(false, false), 'Passed all visible tests.')
  assert.match(passedText(false, true), /Hidden tests come with sign-in\.$/)
  assert.equal(passedText(true, false), 'Passed all tests.')
})
