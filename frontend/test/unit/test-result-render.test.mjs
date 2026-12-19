// The Test Result console renders every kind of verdict and shows what FRONTEND.md 7.2 lists. The component is JSX, so it is loaded through Vite's server-side loader and
// rendered to static HTML: no browser, and the real results of the calibration designs (test/fixtures) are what it draws.
import test, { before, after } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import react from '@vitejs/plugin-react'
import { createServer } from 'vite'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

const fixture = JSON.parse(readFileSync(new URL('../fixtures/judge-order-status.json', import.meta.url), 'utf8'))
const caseOf = (id) => fixture.cases.find((c) => c.id === id)

let server
let TestResult

// Why Vite's loader: Node cannot import .jsx, and the page's own build is what must be able to load this file
before(async () => {
  server = await createServer({ configFile: false, plugins: [react()], server: { middlewareMode: true }, appType: 'custom', logLevel: 'silent', optimizeDeps: { noDiscovery: true, include: [] } })
  ;({ TestResult } = await server.ssrLoadModule('/src/problem/TestResult.jsx'))
})
after(async () => server && server.close())

const html = (id, extra = {}) => {
  const c = caseOf(id)
  const doc = { nodes: c.canvas.nodes, groups: c.canvas.groups, edges: c.canvas.edges }
  return renderToStaticMarkup(createElement(TestResult, { run: { phase: 'done', result: c.expected }, doc, files: c.files, onSelect() {}, onOpenFile() {}, ...extra }))
}

// Intent: the verdict is in large type with its colour class, the stage row is there, and an accepted design shows its exact scale figures labelled as an estimate
test('an accepted design shows the verdict, the stages and the scale estimate', () => {
  const h = html('reference')
  assert.match(h, /tone-ok/)
  assert.match(h, />Accepted</)
  assert.match(h, /Compile <span[^>]*>✓/)
  assert.match(h, /Estimate: Submit also measures your code on hidden inputs/)
  assert.match(h, /19 %/, 'the exact busy figure of a part')
  assert.match(h, /holds 4\.94/)
})

// Intent: a failed visible test shows the case, Output against Expected, with the differing fields marked
test('a wrong answer shows the failed test with its call, output and expected', () => {
  const h = html('state-through-an-alias')
  assert.match(h, /tone-bad/)
  assert.match(h, /data-testid="failed-test"/)
  assert.match(h, /place_order\(&quot;c1&quot;/)
  const w = html('orders-in-a-python-dict')
  assert.match(w, /get_status raised UserError/)
  assert.doesNotMatch(w, /side-output/, 'an unexpected UserError is told in words, not as a diff')
})

// Intent: a runtime error lists its traceback with a link to the file and line (a button when the file is in the workspace)
test('a runtime error links its traceback to the file and line', () => {
  const h = html('state-through-an-alias')
  assert.match(h, /<button[^>]*class="loc"[^>]*>customer_service\.py:21<\/button>/)
})

// Intent: compile and wiring errors list every error with its file and line, and a wiring error names the two parts
test('compile and wiring errors are listed with links', () => {
  const c = html('state-on-an-imported-class')
  assert.match(c, /data-testid="error-list"/)
  assert.match(c, /customer_service\.py:20/)
  const w = html('missing-arrow')
  assert.match(w, /there is no arrow from the part running customer_service\.py/)
  assert.match(w, /customer_service\.py:12/)
  assert.match(w, /customer_service\.py:30/)
})

// Intent: a design judged without code (API JUDGE.md 5.7) is blue, not green (it is not Accepted), and lists the parts still to code, as links to the parts
test('Design Accepted is blue and lists the parts still to code', () => {
  const h = html('starting')
  assert.match(h, /tone-info/)
  assert.match(h, /Design judged without code/)
  assert.match(h, /data-testid="described"/)
  assert.match(h, />api1</)
})

// Intent (K3): with "Code each part" off the result does not hand a design-first reader a list of code to write
test('the parts still to code are hidden while Code each part is off', () => {
  assert.doesNotMatch(html('starting', { codeParts: false }), /data-testid="described"/)
  assert.match(html('starting', { codeParts: true }), /data-testid="described"/)
})

// Intent (K2, K4): a design error reads in the reader's names, the one part it names is a button that selects it, and the goal it breaks is said under the verdict
test('a design error uses canvas names, selects its part and names the goal', () => {
  const doc = { nodes: [{ id: 'n1', component: 'client', app: 'customer_app', pos: [0, 0, 0] }, { id: 'n2', component: 'server', pos: [8, 0, 0] }], groups: [], edges: [] }
  const result = {
    hld: true, verdict: 'Design Error', stage: 'design', passed: 0, total: 0, results: [], toCode: [{ part: 'n2', name: 'n2' }],
    message: 'get_status never reaches a server: draw an arrow from n1 (through the load balancer or gateway) to the server that handles it',
    errors: [
      { code: 'hld_no_server', part: 'n1', message: 'get_status never reaches a server: draw an arrow from n1 (through the load balancer or gateway) to the server that handles it' },
      { code: 'hld_no_client', message: 'track comes from courier_app, which is not on the canvas: add it' },
    ],
  }
  const roles = new Map([['customer_app', 'Customer app'], ['courier_app', 'Courier app']])
  const h = renderToStaticMarkup(createElement(TestResult, { run: { phase: 'done', result }, doc, files: { files: {} }, onSelect() {}, onOpenFile() {}, roles, codeParts: true }))
  assert.match(h, /data-testid="goal"[^>]*>Every function needs a path from its caller through a server to a store</)
  assert.match(h, /<button[^>]*data-testid="error-select"[^>]*>get_status never reaches a server: draw an arrow from Customer app \(through/)
  assert.match(h, /track comes from Courier app, which is not on the canvas/)
  assert.doesNotMatch(h, /\bn1\b|customer_app|courier_app/, 'no id is left in what the reader reads')
  assert.match(h, /data-testid="described"[\s\S]*>n2</, 'without a catalog a part with no label keeps its id')
})

// Intent: a scale failure is amber, and the hints are folded (a closed details) under it
test('a scale failure is amber and its hints are folded', () => {
  const h = html('one-database-no-replica')
  assert.match(h, /tone-warn/)
  assert.match(h, /<details class="hints"[^>]*><summary>Hints \(1\)/)
  assert.doesNotMatch(h, /<details class="hints"[^>]*open/)
})

// Intent: while Python loads the console shows the progress line the spec gives
test('the loading state shows the progress line', () => {
  const h = renderToStaticMarkup(createElement(TestResult, { run: { phase: 'loading', progress: 60 }, doc: { nodes: [] }, files: { files: {} }, onSelect() {}, onOpenFile() {} }))
  assert.match(h, /Loading Python… 60%/)
})

// Intent: a design-only result says no code was run and offers to write it; a result with code never carries the note
test('a design-only result says so and offers Write code', () => {
  const doc = { nodes: [], groups: [], edges: [] }
  const result = { verdict: 'Design Accepted', stage: 'scale', hld: true, toCode: [], passed: 0, total: 0, results: [], hints: [] }
  const draw = (extra) => renderToStaticMarkup(createElement(TestResult, { run: { phase: 'done', result }, doc, files: { files: {}, notes: {} }, onSelect() {}, onOpenFile() {}, ...extra }))
  const h = draw({ onCode() {} })
  assert.match(h, /No code was run/)
  assert.match(h, /<button[^>]*>Write code<\/button>/)
  assert.doesNotMatch(draw({}), /Write code/, 'no button without a part to open')
  assert.doesNotMatch(html('reference', { onCode() {} }), /design-only/)
})
