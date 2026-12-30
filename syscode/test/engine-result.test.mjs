// Why: the Result panel must show what the new judge engine really answers; the fixtures are three of its results for "hotel rooms", unchanged
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import './alias.mjs'
import './jsx.mjs'

const { causesOf, figuresOf, headOf, isEngineResult } = await import('../src/problem/engineResult.js')
const { ResultsPanel } = await import('../src/problem/ResultsPanel.jsx')
const real = JSON.parse(readFileSync(new URL('./fixtures/engine-results.json', import.meta.url)))

// the panel as a reader has it after a Submit
const draw = (result, over = {}) =>
  renderToStaticMarkup(createElement(ResultsPanel, { problem: null, judging: { phase: 'done', busy: false, kind: 'submit', verdicts: 1, outcome: { kind: 'submit', result }, ...over } }))
const ended = (ending, detail) => ({ ending, detail, tests: [], speed: null, monthly_cost: null })

// Why: today's judge keeps its own view, and a mix-up would break every problem on the site
test('only the new engine\'s results are taken for its own', () => {
  assert.ok(isEngineResult(real.pass))
  assert.ok(!isEngineResult({ verdict: 'design_accepted', verdictTitle: 'Accepted', tests: [] }))
  assert.ok(!isEngineResult(undefined))
})

// Why: nine failed tests with one mistake must read as one thing to fix
test('failed tests are grouped under the mistake that caused them', () => {
  const [cause, ...others] = causesOf(real.manyTests.tests)
  assert.equal(others.length, 0)
  assert.equal(cause.tests.length, real.manyTests.tests.filter((t) => !t.passed).length)
  assert.equal(cause.why, 'The free list is more than 5 seconds old or wrong')
  assert.equal(headOf(real.manyTests).line, `One problem caused all ${cause.tests.length} failed tests.`)
  assert.equal(cause.detail, 'A room booked before that is listed as free.')
  assert.equal(headOf(real.oneCause).line, 'One problem caused both failed tests.')
  const mixed = [{ name: 'a', passed: false, reason: 'one: x', story: [] }, { name: 'b', passed: false, reason: 'two', story: [] }]
  assert.deepEqual([causesOf(mixed).length, headOf({ ending: 'judged', tests: mixed }).line], [2, '2 problems to fix.'])
})

// Why: the engine's own marks and endless lists would hide the step that matters
test('a story is short, in order and without the engine\'s marks', () => {
  for (const { story } of [real.oneCause, real.manyTests].flatMap((r) => causesOf(r.tests))) {
    assert.ok(story.length > 1)
    for (const { at, words } of story) {
      assert.match(at, /^[\d.]+ s$/)
      assert.ok(words.length <= 161 && !/\bt\d+-/.test(words), words)
    }
    assert.match(story.at(-1).words, /^A customer notices/)
  }
})

test('the panel shows the count, the mistake, what happened, speed and cost', () => {
  const html = draw(real.oneCause)
  for (const text of ['18 of 20 tests passed', 'The same night of a room was sold twice', 'What happened', 'A customer notices', '$869 a month', ' ms']) assert.ok(html.includes(text), text)
  assert.ok(html.includes('Verdict: 18 of 20 tests passed'), 'a screen reader hears it')
  const good = draw(real.pass)
  assert.ok(good.includes('All 20 tests passed') && !good.includes('To fix'))
  assert.ok(draw(real.pass, { stale: true }).includes('Your design changed after this result.'))
})

// Why: a reader must not read our gap or our failure as a mistake of the design, nor a missing cost as free
test('a design that was not judged says so, without numbers', () => {
  const gap = draw(ended('not_supported', 'Cache.Engine: this setting is not supported yet'))
  assert.ok(gap.includes('Not judged') && gap.includes('Cache.Engine') && !gap.includes('Speed and cost'))
  assert.ok(!draw(ended('our_fault', 'the engine failed')).includes('the engine failed'))
  assert.ok(draw(ended('stopped', 'the run took longer than 120 seconds')).includes('120 seconds'))
  assert.deepEqual(figuresOf({ speed: null, monthly_cost: 0.2 }), [['This design on AWS at the stated load', 'under $1 a month']])
  const [slow, , ...kinds] = figuresOf({ speed: { median_seconds: 0.01, p95_seconds: 0.02, p99_seconds: 0.05 }, monthly_cost: 121, cost_parts: { servers: 21, 'databases, caches and search': 100 } })
  assert.match(slow[0], /99 of 100/)
  assert.equal(slow[1], '50 ms')
  assert.deepEqual(kinds, [['of it, databases, caches and search', '$100'], ['of it, servers', '$21']])
})

// Why: a design can pass with one machine, and the reader must still learn what that means
test('reliability, scalability and security stand beside the tests', async () => {
  const { isIdle, pillarsOf } = await import('../src/problem/engineResult.js')
  const mark = (name, about, reason = 'held') => ({ name, about, passed: true, reason, broke_at: null, story: [] })
  const tests = [mark('normal', 'works'), mark('a machine stops', 'reliability'), mark('message twice', 'reliability', 'nothing to test here: your design has no queue or topic')]
  const review = [{ about: 'reliability', good: true, text: 'App goes on' }, { about: 'reliability', good: false, text: 'Db is one machine' }, { about: 'security', good: true, text: 'every part' }]
  assert.deepEqual(pillarsOf({ tests }), [])
  const [first, second] = pillarsOf({ tests, review })
  assert.deepEqual([first.key, first.tests, first.findings[0].words, second.key], ['reliability', [1, 1], 'Db is one machine', 'security'])
  assert.deepEqual(tests.map(isIdle), [false, false, true])
  const page = draw({ ending: 'judged', tests, review, speed: null, monthly_cost: null })
  assert.match(page, /How good it is/)
  assert.match(page, /Not needed, as your design has no such part: message twice/)
})
test('a slow answer says where its time went, uncut', () => {
  const story = ['on average a request took 400 ms in App', `try this first: ${'more copies '.repeat(20)}`]
  const page = draw({ ending: 'judged', tests: [{ name: 'burst', about: 'scalability', passed: false, reason: 'too slow.', broke_at: 1, story }], speed: null, monthly_cost: null })
  assert.match(page, /Where the time went/)
  assert.doesNotMatch(page, /…/)
})

// Before: "port 5432 failed: Connectio…", and no way to read on
test('a long step can be read to its end', () => {
  const long = `App fails with an error: ${'connection refused by the server '.repeat(12)}at last`
  const [cause] = causesOf([{ name: 'a', passed: false, reason: 'It failed.', story: [`3.00 s: ${long}`, '4.00 s: short'] }])
  assert.ok(cause.story[0].words.length < 170 && cause.story[0].all.endsWith('at last'))
  assert.equal(cause.story[1].all, undefined)
})
