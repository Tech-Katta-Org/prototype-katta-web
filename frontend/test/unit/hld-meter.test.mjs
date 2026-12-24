// The cost meter above the HLD canvas (22-HLD-JUDGE-PLAN.md section 10, H9b). Why these tests: the plan's one hard promise is that the meter and the judge agree, so
// the meter's total is checked against the real judge's base cost (runHld, the browser's Run) for each correct URL shortener drawing, through the page's own loader with
// the price table served as JSON; and the meter must always show the word "estimate", where its prices come from and the table's date, and say "at least" or
// "not priced" instead of hiding a gap. Needs the API checkout (the drawings, the table and the built judge); those cases skip without it, as the other HLD tests do.
import test, { before, after } from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import react from '@vitejs/plugin-react'
import { createServer } from 'vite'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import * as api from '../../src/api.js'
import { bundleJudge } from '../../dev/judge-bundle.mjs'
import { CLOUD_NAMES, lineText, loadHldMeter, meterView, money, partPrices, partText, saveCloud, savedCloud, sourceText, totalText } from '../../src/judge2/hld/meter.js'
import { API_DIR, hasApi, skipNoApi } from '../helpers.mjs'

// Why the API checkout's own problem files: the meter must agree with the judge on the very texts Run reads, not on a copy
const problemDir = path.join(API_DIR, 'content/problems2/url-shortener')
// Why a helper: each test reads several of the problem's files and needs them as plain text, the way the page fetches them
const text = (rel) => readFileSync(path.join(problemDir, rel), 'utf8')
let server
let CostMeterView
let judge
let served

// The table exactly as GET /v1/hld/prices sends it: the API's own loader on its own aws.yaml, through JSON (the route sends JSON.stringify of the built table).
// Why built here and not fetched: the unit tests run without a server; the API's own test already checks the route sends this very table.
const servedTable = (cloud = 'aws') => {
  const req = createRequire(import.meta.url)
  const YAML = req(path.join(API_DIR, 'backend/node_modules/yaml'))
  const { buildPriceTable, requiredPriceKinds } = req(path.join(API_DIR, 'backend/judge2/hld/price'))
  const { buildCapacity } = req(path.join(API_DIR, 'backend/judge2/hld/load'))
  const capacity = buildCapacity(YAML.parse(readFileSync(path.join(API_DIR, 'backend/judge2/hld/capacity.yaml'), 'utf8')))
  const table = buildPriceTable(YAML.parse(readFileSync(path.join(API_DIR, 'backend/judge2/hld/prices', `${cloud}.yaml`), 'utf8')), requiredPriceKinds(capacity))
  return JSON.parse(JSON.stringify(table))
}

before(async () => {
  server = await createServer({ configFile: false, plugins: [react()], server: { middlewareMode: true }, appType: 'custom', logLevel: 'silent', optimizeDeps: { noDiscovery: true, include: [] } })
  ;({ CostMeterView } = await server.ssrLoadModule('/src/judge2/hld/HldCostMeter.jsx'))
  if (!hasApi) return
  await bundleJudge({ dir: API_DIR })
  judge = await import(pathToFileURL(path.resolve('src/judge2/hld/vendor/hld-judge.js')).href)
  served = servedTable()
})
after(async () => {
  api.configure({ fetch: (...a) => globalThis.fetch(...a) })
  return server && server.close()
})

// Why a stub that counts: the page must fetch the table once, whatever the number of edits or loads, and from the public route
const fetches = []
const stubPrices = () => api.configure({
  fetch: async (url, init) => {
    fetches.push({ url, init })
    const cloud = new URL(url, 'http://x').searchParams.get('cloud')
    return { status: 200, statusText: 'OK', json: async () => (cloud ? servedTable(cloud) : served), headers: { get: () => null } }
  },
})

// Why read from the folder and not listed: a correct drawing added to the API later is checked here too, with no change to this file
const correct = () => (hasApi ? readdirSync(path.join(problemDir, 'hld/designs/correct')).sort() : [])

// Intent: the plan's check for H9b on the web side: the meter's total equals the judge's base cost for the same drawing, for every correct URL shortener drawing
test('the meter total equals runHld baseCost.total for each correct URL shortener drawing', { skip: skipNoApi }, async () => {
  stubPrices()
  const files = correct()
  assert.equal(files.length, 3, 'the URL shortener has three correct drawings')
  const meter = await loadHldMeter('url-shortener')
  for (const f of files) {
    const design = judge.parseYaml(text(`hld/designs/correct/${f}`), f)
    const result = await judge.runHld({ problemYaml: text('problem.yaml'), hldYaml: text('hld/hld.yaml'), visibleTestsYaml: text('hld/tests.visible.yaml'), design })
    assert.equal(result.verdict, 'design_accepted', f)
    const priced = meter.price(design)
    assert.ok(priced.total > 0, `${f} costs something`)
    assert.equal(priced.total, result.baseCost.total, f)
    assert.deepEqual(priced, result.baseCost, `${f}: the whole breakdown, not only the total`)
  }
  // a second load (another mount of the meter) reuses the first: one request to the public route for the whole page
  await loadHldMeter('url-shortener')
  assert.equal(fetches.length, 1)
  assert.equal(fetches[0].url, '/v1/hld/prices')
  assert.equal(fetches[0].init.method, 'GET')
})

// Intent: a drawing the judge cannot read has no base cost, so the meter says "no cost yet" instead of $0
test('a drawing the judge cannot read is not priced, and the meter says so', { skip: skipNoApi }, async () => {
  stubPrices()
  const meter = await loadHldMeter('url-shortener')
  const unreadable = { parts: 'not a list', arrows: [] }
  const result = await judge.runHld({ problemYaml: text('problem.yaml'), hldYaml: text('hld/hld.yaml'), visibleTestsYaml: text('hld/tests.visible.yaml'), design: unreadable })
  assert.equal(result.baseCost ?? null, null, 'the judge gives no base cost for it either')
  const priced = meter.price(unreadable)
  assert.equal(priced, null)
  const view = meterView({ phase: 'ready', meter }, priced)
  assert.equal(view.kind, 'none')
  assert.doesNotMatch(view.text, /\$/)
})

// Intent: the label, the source and the table's date are always on the meter, and a total with uncounted charges reads "at least"
test('the meter renders the estimate label, the cloud and region, the table date, and "at least" for a partial total', { skip: skipNoApi }, async () => {
  stubPrices()
  const meter = await loadHldMeter('url-shortener')
  const design = judge.parseYaml(text('hld/designs/correct/cdn-sql-cache.yaml'), 'cdn-sql-cache')
  const priced = meter.price(design)
  const view = meterView({ phase: 'ready', meter }, priced)
  const html = renderToStaticMarkup(createElement(CostMeterView, { view, nameOf: (id) => `Part ${id}`, table: served }))
  assert.match(html, />estimate</)
  assert.ok(html.includes(`AWS us-east-1, prices read ${served.readOn}`))
  assert.match(served.readOn, /^\d{4}-\d{2}-\d{2}$/)
  // the real table lists charges it cannot count (a load balancer's LCUs), so the total is a lower bound and says so
  assert.equal(priced.complete, false)
  assert.ok(html.includes(`at least ≈ ${money(priced.total)} / month`))
  // every part but the callers is in the breakdown with its own price and a link to the page it was read from
  const billed = priced.parts.filter((p) => p.status !== 'free')
  assert.equal((html.match(/data-testid="hld-meter-part"/g) || []).length, billed.length)
  for (const p of billed) assert.ok(html.includes(`Part ${p.id}`), p.id)
  assert.match(html, /href="https:\/\/aws\.amazon\.com\//)
})

// Intent: the switch prices the same drawing with the chosen cloud's own table, fetched once, and says whose prices they are
test('each cloud prices the drawing from its own table, and the switch is drawn in every state', { skip: skipNoApi }, async () => {
  stubPrices()
  const design = judge.parseYaml(text('hld/designs/correct/cdn-sql-cache.yaml'), 'cdn-sql-cache')
  const before = fetches.length
  const totals = new Set()
  for (const cloud of Object.keys(CLOUD_NAMES)) {
    const meter = await loadHldMeter('url-shortener', cloud)
    const priced = meter.price(design)
    assert.equal(meter.table.cloud, cloud)
    assert.ok(priced.total > 0, cloud)
    totals.add(priced.total)
    const html = renderToStaticMarkup(createElement(CostMeterView, { view: meterView({ phase: 'ready', meter }, priced), nameOf: (id) => id, table: meter.table, cloud, onCloud: () => {} }))
    assert.ok(html.includes(`${CLOUD_NAMES[cloud]} ${meter.table.region}, prices read`), cloud)
    assert.match(html, new RegExp(`<option value="${cloud}" selected=""`))
  }
  assert.equal(totals.size, 3)
  await loadHldMeter('url-shortener', 'gcp')
  assert.deepEqual(fetches.slice(before).map((f) => f.url), ['/v1/hld/prices?cloud=azure', '/v1/hld/prices?cloud=gcp'])
  for (const phase of ['loading', 'error']) {
    const html = renderToStaticMarkup(createElement(CostMeterView, { view: meterView({ phase }, undefined), nameOf: (id) => id, table: null, cloud: 'gcp', onCloud: () => {} }))
    assert.match(html, /data-testid="hld-meter-cloud"/, phase)
  }
})

// Intent: a browser without storage, or with a value from elsewhere, still prices with AWS
test('the chosen cloud is remembered, and anything else falls back to AWS', () => {
  const kept = new Map()
  const storage = { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, v) }
  assert.equal(savedCloud(storage), 'aws')
  saveCloud('azure', storage)
  assert.equal(savedCloud(storage), 'azure')
  saveCloud('__proto__', storage)
  assert.equal(savedCloud(storage), 'aws')
  const blocked = { getItem: () => { throw new Error('blocked') }, setItem: () => { throw new Error('blocked') } }
  assert.equal(savedCloud(blocked), 'aws')
  saveCloud('gcp', blocked)
  // the real case: reading `localStorage` itself throws
  const old = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, get: () => { throw new Error('blocked') } })
  try {
    assert.equal(savedCloud(), 'aws')
    saveCloud('gcp')
  } finally {
    if (old) Object.defineProperty(globalThis, 'localStorage', old)
    else delete globalThis.localStorage
  }
})

// Intent: the wording of each state without the judge: a complete total, a part with no price (never $0), a part with a partial price, each kind of bill line
test('the meter words: complete total, unpriced and partial parts, lines, loading and failure', () => {
  assert.equal(totalText({ complete: true, total: 1234.5 }), '≈ $1,234.50 / month')
  assert.equal(totalText({ complete: false, total: 3 }), 'at least ≈ $3.00 / month')
  assert.equal(sourceText({ cloud: 'aws', region: 'us-east-1', readOn: '2026-12-21' }), 'AWS us-east-1, prices read 2026-12-21')
  assert.equal(partText({ status: 'priced', usd: 32.85 }), '$32.85 / month')
  assert.equal(partText({ status: 'partial', usd: 16.43 }), 'at least $16.43 / month')
  assert.equal(partText({ status: 'unpriced', usd: null }), 'not priced')
  const row = { lines: [{ id: 'hours', unit: 'instance-hour' }, { id: 'lcu', unit: 'LCU-hour', why: 'no bytes given' }, { id: 'gb', unit: 'GB-month' }] }
  assert.equal(lineText({ id: 'hours', status: 'counted', usd: 0.0225, quantity: 1460, monthly: 32.85 }, row), '1,460 × instance-hour at $0.0225 = $32.85')
  assert.equal(lineText({ id: 'lcu', status: 'not_counted', usd: 0.008, quantity: null, monthly: null }, row), 'LCU-hour at $0.008: not counted (no bytes given)')
  assert.equal(lineText({ id: 'gb', status: 'not_read', usd: null, quantity: null, monthly: null }, row), 'GB-month: price not read yet')
  assert.equal(meterView({ phase: 'loading' }, undefined).kind, 'loading')
  assert.equal(meterView({ phase: 'error' }, undefined).kind, 'error')
  // a table with a part that has no price: the part says "not priced" in the breakdown and the headline says "at least"
  const table = { cloud: 'aws', region: 'us-east-1', readOn: '2026-12-21', kinds: { graph: { lines: [] } } }
  const priced = { complete: false, total: 0, parts: [{ id: 'g', status: 'unpriced', usd: null, priceKind: null, service: null, source: null, lines: [] }] }
  const view = meterView({ phase: 'ready', meter: { table } }, priced)
  const html = renderToStaticMarkup(createElement(CostMeterView, { view, nameOf: () => 'Graph store', table }))
  assert.match(html, /at least ≈ \$0\.00 \/ month/)
  assert.match(html, /Graph store/)
  assert.match(html, /not priced/)
  assert.match(html, />estimate</)
  assert.match(html, /prices read 2026-12-21/)
})

// Intent: the owner's brief asks for the price of each part on hover over the canvas; the hover line must say what the meter's breakdown says, for the same parts
test('partPrices gives each billed part its breakdown price and nothing while there is no priced view', () => {
  const table = { cloud: 'aws', region: 'us-east-1', readOn: '2026-12-21', kinds: {} }
  const priced = {
    complete: false,
    total: 12.5,
    parts: [
      { id: 'web', status: 'priced', usd: 12.5, priceKind: null, service: null, source: null, lines: [] },
      { id: 'g', status: 'unpriced', usd: null, priceKind: null, service: null, source: null, lines: [] },
      { id: 'phone', status: 'free', usd: 0, priceKind: null, service: null, source: null, lines: [] },
    ],
  }
  const prices = partPrices(meterView({ phase: 'ready', meter: { table } }, priced), (id) => `Part ${id}`)
  assert.deepEqual([...prices], [['web', 'Part web: $12.50 / month'], ['g', 'Part g: not priced']])
  assert.equal(partPrices(meterView({ phase: 'loading' }, undefined), String).size, 0)
  assert.equal(partPrices(meterView({ phase: 'ready', meter: { table } }, null), String).size, 0)
})

// Why: a charge with no single price (a text message) must not read "at $null"
test('a charge that is not counted and has no price says so without a number', () => {
  assert.equal(lineText({ id: 'sms', status: 'not_counted', usd: null }, { lines: [{ id: 'sms', unit: 'SMS', why: 'by country' }] }), 'SMS: not counted (by country)')
})
