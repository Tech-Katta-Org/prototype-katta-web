// The what-if Run (K7): a copy of the public judge file with the peak scaled and, for a failed part, a chaos kill of that part. Why through the API checkout's
// own HLD judge: the controls promise the core's own rules, so the test judges the copy with the core and checks the added test runs and the traffic moved.
import test from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import * as d from '../../src/canvas/doc.js'
import { buildCatalog } from '../../src/canvas/catalog.js'
import { roleTitles } from '../../src/problem/kit.js'
import { wiredDoc } from '../wired-design.mjs'
import { partNames } from '../../src/problem/names.js'
import { WHAT_IF_TEST, failableParts, isWhatIf, whatIfJudge, whatIfLabel } from '../../src/problem/whatIf.js'
import { API_DIR, skipNoApi } from '../helpers.mjs'

// Intent: the label always says it is a what-if, with the traffic and the failed part in the reader's names
test('whatIfLabel names the traffic and the failed part', () => {
  assert.equal(whatIfLabel({ mult: 2, fail: 'n3' }, 'orders_db'), 'What-if: 2x peak, orders_db failed')
  assert.equal(whatIfLabel({ mult: 5 }), 'What-if: 5x peak')
})

// Intent: 1x with nothing failed is a normal Run, and the page's own file comes back unchanged (no copy, no label)
test('a 1x what-if with no failure is a normal Run and leaves the judge file alone', () => {
  const judge = { traffic: { peakRps: 100 }, tests: { visible: [] } }
  assert.equal(isWhatIf({ mult: 1, fail: null }), false)
  assert.equal(whatIfJudge(judge, { mult: 1, fail: null }), judge)
  const copy = whatIfJudge(judge, { mult: 2, fail: 'n1' }, 'App')
  assert.equal(copy.traffic.peakRps, 200)
  assert.equal(judge.traffic.peakRps, 100)
  assert.equal(judge.tests.visible.length, 0)
  assert.equal(copy.tests.visible.at(-1).events[0].target, 'n1')
})

// Intent: callers and outside services cannot be failed (the core never removes them), every other part can
test('failableParts leaves out callers and outside services', () => {
  const doc = { nodes: [{ id: 'c', component: 'client' }, { id: 'a', component: 'app' }, { id: 'x', component: 'ext' }] }
  const roles = { client: 'source', app: 'compute', ext: 'sink' }
  assert.deepEqual(failableParts(doc, (n) => roles[n.component], new Map([['a', 'App server']])), [{ id: 'a', name: 'App server' }])
})

// Intent: judged by the core, the copy's added kill test runs on the starting design, and a 5x what-if is judged against 5x the traffic (the load test's busy grows)
test('the core judges a what-if copy: the kill test runs and the traffic is scaled (needs API_DIR)', { skip: skipNoApi }, () => {
  const require = createRequire(path.join(API_DIR, 'backend/package.json'))
  const loaded = require(path.join(API_DIR, 'backend/services/componentStore.js')).loadComponents(path.join(API_DIR, 'content/components.json'))
  const { publicJudge } = require(path.join(API_DIR, 'backend/models/Judge.js'))
  const { judgeHld } = require(path.join(API_DIR, 'backend/judge/core/hld.js'))
  const catalog = buildCatalog(loaded.data)
  const judge = publicJudge(JSON.parse(readFileSync(path.join(API_DIR, 'content/judges/url-shortener.json'), 'utf8')))
  const doc = wiredDoc(judge, catalog)
  const canvas = d.toSaveable(doc, catalog)
  const parts = failableParts(doc, (n) => catalog.roleOf(n.component), partNames(doc, catalog, roleTitles(judge)))
  assert.ok(parts.length > 0)
  const judgeOf = (j) => judgeHld({ judge: j, canvas, lookup: loaded.lookup, mode: 'run', visible: j.tests.visible.filter((t) => Array.isArray(t.steps)) })
  const r = judgeOf(whatIfJudge(judge, { mult: 1, fail: parts[0].id }, parts[0].name))
  assert.ok(r.scale && r.scale.tests.some((t) => t.id === WHAT_IF_TEST), JSON.stringify(r.scale && r.scale.tests.map((t) => t.id)))
  const peak = (res) => res.scale.tests.find((t) => t.kind === 'load')
  const base = judgeOf(judge)
  const five = judgeOf(whatIfJudge(judge, { mult: 5, fail: null }))
  assert.ok(peak(base) && peak(five))
  assert.notDeepEqual(peak(five), peak(base))
})
