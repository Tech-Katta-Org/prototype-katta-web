// Why this file: the repairs from the UI audit of 2 January 2027, one test or more for each, so that none comes back
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import './alias.mjs'
import './jsx.mjs'

const { EngineVerdict } = await import('../src/problem/EngineVerdict.jsx')

// Why one builder: every case needs the same frame of a result and differs only in its tests
const failed = (name, reason, more = {}) => ({ name, reason, passed: false, broke_at: 1, story: [], ...more })
const passing = (name) => ({ name, passed: true, reason: 'held', broke_at: null, story: [] })
const judged = (tests, more = {}) => ({ ending: 'judged', tests, speed: null, monthly_cost: null, ...more })
const verdict = (result, more = {}) => renderToStaticMarkup(createElement(EngineVerdict, { judging: { outcome: { result }, verdicts: 'x', ...more } }))
const inside = { stale: false, parts: ['App', 'Db'], at: 0, tests: [{ test: 'normal', passed: false, second: null, parts: [{ name: 'Db', box: 'Db', state: 'fine' }] }], open() {}, choose() {} }
inside.test = inside.tests[0]

// Why: at 1366 by 768 the test picker and four "Fine" parts stood above the mistake, which was below the edge
test('after a failure "To fix" comes first, and after a pass the parts stay under the headline', () => {
  const bad = verdict(judged([failed('normal', 'the status is 500, expected 200.')]), { inside })
  assert.ok(bad.indexOf('To fix') > 0 && bad.indexOf('To fix') < bad.indexOf('Parts show this test'))
  assert.ok(bad.indexOf('Parts show this test') < bad.indexOf('Look inside the parts'))
  const good = verdict(judged([passing('normal')]), { inside })
  assert.ok(good.indexOf('Look inside the parts') > 0 && good.indexOf('Look inside the parts') < good.indexOf('Passed</h3>'))
})
