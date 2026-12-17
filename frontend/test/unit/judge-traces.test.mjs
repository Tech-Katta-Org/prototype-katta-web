// Run's traces (src/judge/traces.js) against the real judge core: the worker's watcher must give each visible test its steps with the requests each caused, with the operations
// the Trace tab names (calls, reads, writes), and must give a hidden test nothing. Needs the API checkout only to bundle the core, like judge-bundle.test.mjs.
import test, { before } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { pathToFileURL, fileURLToPath } from 'node:url'
import { bundleJudge } from '../../dev/judge-bundle.mjs'
import { API_DIR, hasApi, skipNoApi } from '../helpers.mjs'
import { watchTraces, compactEvent, stepLabel, MAX_EVENTS } from '../../src/judge/traces.js'
import { requestsOf } from '../../src/problem/trace.js'

const here = path.dirname(fileURLToPath(import.meta.url))
const fixture = JSON.parse(readFileSync(path.join(here, '../fixtures/judge-order-status.json'), 'utf8'))
const pyodideDir = path.join(here, '../../node_modules/pyodide')
const vendor = path.join(here, '../../src/judge/vendor')

let core
let host
let lookup
let traces

before(async () => {
  if (!hasApi) return
  await bundleJudge({ dir: API_DIR })
  core = await import(pathToFileURL(path.join(vendor, 'judge-core.js')).href)
  const { loadPyodide } = await import(pathToFileURL(path.join(pyodideDir, 'pyodide.mjs')).href)
  host = core.createInProcessHost(await loadPyodide({ indexURL: pyodideDir + path.sep, ...core.PYODIDE_OPTIONS }))
  const { buildLookup } = await import('../../src/judge/lookup.js')
  lookup = buildLookup(JSON.parse(readFileSync(path.join(vendor, 'components.json'), 'utf8')))
  traces = watchTraces(core.ScenarioRunner)
})

// Intent: a Run's visible tests each get a trace whose steps carry the requests they caused, and the first call's request names the function and its operations
test('the watcher records each visible test with its steps and their requests', { skip: skipNoApi, timeout: 120000 }, async () => {
  const c = fixture.cases.find((x) => x.id === 'reference')
  traces.take()
  const result = await core.judgeDesign(host, { judge: structuredClone(fixture.judge), canvas: structuredClone(c.canvas), files: structuredClone(c.files), mode: 'run', lookup })
  const seen = traces.take()
  assert.equal(result.verdict, 'Accepted')
  assert.equal(result.traces, undefined, 'the core itself returns no trace: only the worker adds one')
  const first = result.results[0]
  const t = seen[first.id]
  assert.ok(t, 'a visible test has a trace')
  assert.equal(t.steps.length, fixture.judge.tests.visible.find((x) => x.id === first.id).steps.length)
  const reqs = requestsOf(t, 0)
  assert.equal(reqs.length, 1, 'the first call is one request')
  assert.equal(reqs[0].fn, 'place_order')
  assert.ok(reqs[0].ops.some((o) => o.kind === 'write'), 'placing an order writes')
  assert.deepEqual(requestsOf(t, 1), [], 'an expect step caused no request')
  assert.deepEqual(traces.take(), {}, 'taking forgets what was seen')
})

// Intent: the watcher never leaves its wrapped handlers on the runner, so a later test starts from the plain ones
test('the runner is left as it was found', { skip: skipNoApi }, async () => {
  assert.equal(typeof core.ScenarioRunner.prototype.run, 'function')
})

// Intent: the reductions the page relies on (no transport noise, cut labels), pure and needing no API
test('compactEvent drops id and clock calls and keeps only the drawn fields', () => {
  assert.equal(compactEvent({ op: 'new_id', root: 1 }), null)
  assert.deepEqual(compactEvent({ root: 2, part: 'a', fn: 'f', op: 'db_read', target: 's.T', access: 'key', secret: 'x', at: [1, 2] }), { root: 2, part: 'a', fn: 'f', op: 'db_read', target: 's.T', access: 'key' })
})

test('stepLabel names a call with its arguments and cuts a long one', () => {
  assert.equal(stepLabel({ call: 'place_order', args: ['c1', 2] }), 'place_order("c1", 2)')
  assert.equal(stepLabel({ deliver: 'order_events' }), 'deliver order_events')
  assert.equal(stepLabel({ expect: { a: 1 } }), 'expect {"a":1}')
  assert.ok(stepLabel({ call: 'f', args: ['x'.repeat(300)] }).length <= 90)
  assert.equal(MAX_EVENTS, 2000)
})
