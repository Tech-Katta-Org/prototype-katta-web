// The Metrics and Trace views and the Problem / Generic groups render what FRONTEND.md 7.2 lists, as static HTML through Vite's loader (no browser). The results are small hand-built ones in
// the judge's shape (JUDGE.md 7.2, 8.9, 8.10), so each rule has its own case: lines for a Run, bands only for a Submit, a title only for a hidden test, groups, sub-tabs.
import test, { before, after } from 'node:test'
import assert from 'node:assert/strict'
import react from '@vitejs/plugin-react'
import { createServer } from 'vite'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describeEvent, requestsOf, traceTests } from '../../src/problem/trace.js'

let server
let M
let T
let R

before(async () => {
  server = await createServer({ configFile: false, plugins: [react()], server: { middlewareMode: true }, appType: 'custom', logLevel: 'silent', optimizeDeps: { noDiscovery: true, include: [] } })
  M = (await server.ssrLoadModule('/src/problem/Metrics.jsx')).Metrics
  T = (await server.ssrLoadModule('/src/problem/Trace.jsx')).Trace
  R = (await server.ssrLoadModule('/src/problem/TestResult.jsx')).TestResult
})
after(async () => server && server.close())

const run = (bands) => {
  const f = (a, b) => Array.from({ length: 60 }, (_, i) => (bands ? (i >= 20 && i < 40 ? b : 0) : i >= 20 && i < 40 ? a : 0.2))
  return {
    seconds: 60, bands, scenario: 'api dies', events: [{ at: 20, until: 40, label: 'one node of api is killed' }], traffic: Array(60).fill(1),
    parts: [{ part: 'api', name: 'api', busy: f(1.4, 2) }, { part: 'q', name: 'jobs', busy: f(0.3, 0), queue: f(40, 1) }],
    functions: [{ name: 'get', targetMs: 200, latency: bands ? f(0, 1) : f(500, 0).map((v, i) => (i === 25 ? null : v)), errorRate: f(0.3, 1) }],
  }
}
const withScale = (s, extra = {}) => ({
  verdict: 'Not Fault Tolerant', stage: 'scale', passed: 1, total: 1,
  results: [{ id: 'c1', title: 'Order is placed', group: 'problem', status: 'passed' }],
  scale: { estimate: !s.bands, bands: s.bands, series: { 'part-dies': s }, tests: [{ id: 'part-dies', title: 'A part dies', kind: 'chaos', hidden: false, group: 'generic', status: 'failed' }, { id: 'slow-store', title: 'Slow store', kind: 'chaos', hidden: true, group: 'generic', status: 'passed' }] },
  ...extra,
})
const roleOf = (id) => ({ api: 'compute', q: 'queue' })[id]
const html = (result) => renderToStaticMarkup(createElement(M, { result, roleOf }))

// Intent: a Run draws a line chart for each metric with the event band named, a legend chip per part and function in its pastel, the 100 % line, a table alternative, and says it is an estimate
test('a Run draws four line charts with the event band, chips and a table', () => {
  const h = html(withScale(run(false)))
  for (const id of ['busy', 'latency', 'queue', 'errors']) assert.match(h, new RegExp(`data-testid="chart-${id}"`))
  assert.match(h, /one node of api is killed/)
  assert.match(h, /class="mx-line"/)
  assert.match(h, /--c:var\(--sky\)/, 'a compute part wears the server pastel')
  assert.match(h, /--c:var\(--lemon\)/, 'a queue wears the queue pastel')
  assert.match(h, /aria-pressed="true"/)
  assert.match(h, /Table of values/)
  assert.match(h, /<caption class="sr-only">Busy by second<\/caption>/)
  assert.match(h, /Estimate: Submit also measures/)
  assert.match(h, /×/, 'a second with no latency is marked')
  assert.match(h, /get target 200 ms/)
  assert.match(h, /<optgroup label="Generic">/)
})

// Intent: a Submit's series is bands: bars with their words in the table, no line is drawn, and the page says the figures are not exact
test('a Submit shows banded bars and never a line', () => {
  const h = html(withScale(run(true), { scale: { ...withScale(run(true)).scale, bands: true } }))
  assert.doesNotMatch(h, /class="mx-line"/)
  assert.match(h, /class="mx-bar bar-bad"/)
  assert.match(h, /class="mx-bar bar-ok"/)
  assert.match(h, /over 100 %/)
  assert.match(h, /Submit shows bands only/)
  assert.doesNotMatch(h, /Estimate: Submit also/)
})

// Intent: a hidden chaos test is named with its status and has no chart, even when a stray series for it arrived
test('a hidden test is a title only', () => {
  const r = withScale(run(false))
  r.scale.series['slow-store'] = run(false)
  const h = html(r)
  assert.match(h, /Hidden test Slow store: <span class="ok-text">passed<\/span>/)
  assert.equal((h.match(/data-testid="chart-busy"/g) || []).length, 1)
  assert.doesNotMatch(h, /<option[^>]*>Slow store/)
  // a result with only hidden chaos tests has nothing to chart, and says so
  const only = html({ scale: { tests: [{ id: 'slow-store', title: 'Slow store', kind: 'chaos', hidden: true, status: 'passed' }], series: {} } })
  assert.match(only, /No metrics over time/)
  assert.match(only, /Hidden test Slow store/)
  assert.match(html({ verdict: 'Wrong Answer', results: [] }), /appear when the design reaches the scale stage/)
})

// Intent: the console groups tests as Problem and Generic when the result has generic ones, shows the sub-tabs only for views that have something, and keeps the old layout otherwise
test('Test Result groups the tests and offers the Metrics sub-tab', () => {
  const doc = { nodes: [{ id: 'api', component: 'server', file: 'api.py', label: 'API' }], groups: [], edges: [] }
  const render = (result, extra = {}) => renderToStaticMarkup(createElement(R, { run: { phase: 'done', result }, doc, files: { files: {} }, onSelect() {}, onOpenFile() {}, ...extra }))
  const h = render(withScale(run(false)))
  assert.match(h, /data-testid="group-problem"/)
  assert.match(h, /data-testid="group-generic"/)
  assert.match(h, /Problem tests/)
  assert.match(h, /Generic tests/)
  assert.match(h, /role="tab"[^>]*id="rsub-metrics"/)
  assert.doesNotMatch(h, /id="rsub-trace"/, 'no trace in this result')
  const plain = render({ verdict: 'Accepted', stage: 'scale', passed: 1, total: 1, results: [{ id: 'c1', title: 'Order is placed', status: 'passed' }], hints: [] })
  assert.doesNotMatch(plain, /data-testid="group-/)
  assert.doesNotMatch(plain, /role="tablist"/)
  // a Submit reads the same groups, and offers no Trace even when a trace is in the result
  const sub = render({ ...withScale(run(true)), traces: { c1: { steps: [], events: [], runs: [], dropped: 0 } } }, { submitted: true })
  assert.match(sub, /data-testid="group-generic"/)
  assert.doesNotMatch(sub, /id="rsub-trace"/)
  const ran = render({ ...withScale(run(false)), traces: { c1: { steps: [], events: [], runs: [], dropped: 0 } } })
  assert.match(ran, /id="rsub-trace"/)
})

const trace = {
  steps: [
    { label: 'place_order("c1")', roots: [0, 1] },
    { label: 'expect {"status":"placed"}', roots: [1, 1] },
    { label: 'get_status("o1")', roots: [1, 2] },
  ],
  runs: [{ root: 1, kind: 'call', part: 'customer_service', fn: 'place_order', ok: true }, { root: 2, kind: 'call', part: 'customer_service', fn: 'get_status', ok: true }],
  events: [
    { root: 1, part: 'customer_service', fn: 'place_order', op: 'db_read', target: 'orders_db.Orders', dbOp: 'find_one', access: 'index' },
    { root: 1, part: 'customer_service', fn: 'place_order', op: 'db_write', target: 'orders_db.Orders', dbOp: 'insert' },
    { root: 1, part: 'customer_service', fn: 'place_order', op: 'publish', target: 'order_events' },
    { root: 2, part: 'customer_service', fn: 'get_status', op: 'cache_get', target: 'status_cache', hit: false },
    { root: 2, part: 'customer_service', fn: 'get_status', op: 'db_read', target: 'orders_db.Orders', dbOp: 'get', access: 'key' },
    { root: 2, part: 'customer_service', fn: 'get_status', op: 'cache_set', target: 'status_cache' },
    { root: 2, part: 'customer_service', fn: 'get_status', op: 'external', target: 'pay.charge' },
  ],
  dropped: 0,
}

// Intent: each operation is told in words with a mark, a lookup says how it found the rows, and the route lists every part once
test('trace requests name every operation and the route', () => {
  const [first] = requestsOf(trace, 0)
  assert.deepEqual(first.path, ['customer_service', 'orders_db', 'order_events'])
  assert.deepEqual(first.ops.map((o) => o.text), ['reads orders_db.Orders by index (find_one)', 'writes orders_db.Orders (insert)', 'publishes to order_events'])
  const [second] = requestsOf(trace, 2)
  assert.deepEqual(second.ops.map((o) => o.kind), ['miss', 'read', 'cache-write', 'external'])
  assert.deepEqual(second.path, ['customer_service', 'status_cache', 'orders_db', 'pay'])
  assert.equal(describeEvent({ op: 'cache_get', target: 'c', hit: true }).text, 'cache hit in c')
  assert.equal(describeEvent({ op: 'db_read', target: 's.T', access: 'scan' }).text, 'reads s.T by scanning every row')
  assert.match(describeEvent({ op: 'something_new', target: 'x' }).text, /something_new x/, 'an op this build does not know is still shown')
  assert.deepEqual(requestsOf(trace, 1), [], 'a step that only checks has no request')
})

// Intent: only a visible judged test has a trace tab entry, and the failing one is the first picked
test('the Trace view lists steps with their requests and the path through named parts', () => {
  const result = { results: [{ id: 'c1', title: 'Order flow', status: 'failed', group: 'problem' }, { id: 'h1', title: 'Hidden', hidden: true, status: 'passed' }], traces: { c1: trace, h1: trace } }
  assert.deepEqual(traceTests(result).map((t) => t.id), ['c1'])
  const h = renderToStaticMarkup(createElement(T, { result, stems: new Map([['customer_service', 'Customer API'], ['orders_db', 'Orders DB']]) }))
  assert.match(h, /Step 1:/)
  assert.match(h, /place_order\(&quot;c1&quot;\)/)
  assert.match(h, /Customer API/)
  assert.match(h, /Orders DB/)
  assert.match(h, /cache miss in status_cache/)
  assert.match(h, /No requests: this step only checks/)
  assert.match(h, /Order flow \(failed\)/)
  assert.match(renderToStaticMarkup(createElement(T, { result: {}, stems: new Map() })), /appears here after a Run/)
})
