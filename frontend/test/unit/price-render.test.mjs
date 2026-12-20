// The Price estimate block on the result: one row per part, the three clouds, Azure "not read yet", rupees only with a rate, and the notice line. It is added
// below the rest, so a result without the judge file (a stored one) is drawn exactly as before. Loaded through Vite like the other render tests.
import test, { before, after } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import react from '@vitejs/plugin-react'
import { createServer } from 'vite'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

const fixture = JSON.parse(readFileSync(new URL('../fixtures/judge-order-status.json', import.meta.url), 'utf8'))
const comps = {
  client: { role: 'source', props: [] },
  server: { role: 'compute', props: [{ key: 'instances', default: 2 }, { key: 'autoscale', default: false }] },
  queue: { role: 'queue', props: [] },
}
const catalog = { byId: new Map(Object.keys(comps).map((id) => [id, { id, title: id.charAt(0).toUpperCase() + id.slice(1) }])), roleOf: (id) => (comps[id] ? comps[id].role : null), propsOf: (id) => (comps[id] ? comps[id].props : []), blockOf: (id) => id, blockTitle: (id) => id.charAt(0).toUpperCase() + id.slice(1) }
const doc = { nodes: [{ id: 'n1', component: 'client' }, { id: 'n2', component: 'server', props: { instances: 3 }, label: 'App server' }, { id: 'n3', component: 'queue', label: 'Jobs' }], groups: [], edges: [] }
const judge = { traffic: { peakRps: 100 }, functions: [{ name: 'f', workingSet: 10 }] }

let server
let PriceEstimate
let TestResult
before(async () => {
  server = await createServer({ configFile: false, plugins: [react()], server: { middlewareMode: true }, appType: 'custom', logLevel: 'silent', optimizeDeps: { noDiscovery: true, include: [] } })
  ;({ PriceEstimate } = await server.ssrLoadModule('/src/problem/PriceEstimate.jsx'))
  ;({ TestResult } = await server.ssrLoadModule('/src/problem/TestResult.jsx'))
})
after(async () => server && server.close())

test('the block lists each part with its sum, Azure as not read yet, and the notice line', () => {
  const h = renderToStaticMarkup(createElement(PriceEstimate, { judge, doc, catalog, roles: null }))
  assert.match(h, /Price estimate \(information only\)/)
  assert.match(h, /App server/)
  assert.match(h, /3 x \$0\.101 x 730 h = \$221\.19/)
  assert.match(h, /not priced yet/, 'a queue has no price')
  assert.match(h, /Total a month/)
  assert.match(h, /not read yet/)
  assert.match(h, /Estimate, Mumbai, on-demand list prices read on 2026-12-20\. Not part of the verdict\. No free tier, discounts or taxes\./)
  assert.match(h, /href="https:\/\/cloud\.google\.com\/products\/compute\/pricing\/general-purpose"/)
  assert.doesNotMatch(h, /₹/, 'no rate, no rupees')
  assert.ok(h.indexOf('App server') < h.indexOf('Jobs'), 'the part with a price comes before the one without')
})

test('a design of callers only shows no block', () => {
  const h = renderToStaticMarkup(createElement(PriceEstimate, { judge, doc: { nodes: [{ id: 'n1', component: 'client' }], groups: [], edges: [] }, catalog, roles: null }))
  assert.equal(h, '')
})

test('the price block is added to a design Run only when the page passes the judge file, and nothing above it changes', () => {
  const c = fixture.cases.find((x) => x.expected && x.expected.hld)
  const d = { nodes: c.canvas.nodes, groups: c.canvas.groups, edges: c.canvas.edges }
  const base = { run: { phase: 'done', result: c.expected }, doc: d, files: c.files, onSelect() {}, onOpenFile() {} }
  const without = renderToStaticMarkup(createElement(TestResult, { ...base, catalog }))
  const withIt = renderToStaticMarkup(createElement(TestResult, { ...base, catalog, judge }))
  assert.doesNotMatch(without, /Price estimate/)
  assert.match(withIt, /Price estimate \(information only\)/)
  // the whole of the old markup is still there, in order, with the block added after it
  const at = withIt.indexOf('<details class="price')
  assert.equal(withIt.slice(0, at), without.slice(0, at))
  // a code Run (not a design Run) gets no block
  const code = renderToStaticMarkup(createElement(TestResult, { ...base, run: { phase: 'done', result: fixture.cases[0].expected }, doc: { nodes: fixture.cases[0].canvas.nodes, groups: [], edges: [] }, files: fixture.cases[0].files, catalog, judge }))
  assert.doesNotMatch(code, /Price estimate/)
})
