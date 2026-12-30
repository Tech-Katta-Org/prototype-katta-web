// Why: the meter is only worth showing if its number is the judge's own and its states never say something untrue
import './jsx.mjs'
import './alias.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { findApi } from '../dev/data.mjs'
import { createPricer } from '../src/cost/pricer.js'
import * as words from '../src/cost/words.js'
import { toDoc } from './design-doc.mjs'

// Why imported late: these reach renovate's files through the alias, which must be registered first
const { catalog } = await import('../src/canvas/catalog.js')
const { toDesign } = await import('../../frontend/src/judge2/hld/design.js')
const { costState, priceKey } = await import('../src/cost/useCost.js')
const { CostView } = await import('../src/cost/CostLine.jsx')
const judge = await import('../src/data/judge.js')
const { makeHandler } = await import('../src/judge/handle.js')
const { STATEMENTS } = await import('../src/data/statements.js')

const api = findApi()
const require = createRequire(join(api, 'backend/x.js'))
const direct = require('./judge2/hld/browser.js')
const { parseYaml } = require('./judge2/hld/load')
const { loadHldPrices } = require('./services/hldPriceStore.js')
const texts = async (slug) => (await import(`../src/data/judge/${slug}.js`)).default
const prices = async (cloud) => (await import(`../src/data/prices/${cloud}.js`)).default
const handle = makeHandler({ judge, texts, prices })

// Why: the page asks no API, so the built tables must be the ones GET /v1/hld/prices serves
const { CLOUDS } = await import('../src/flags.js')

test('each built price table is the one the API serves', async () => {
  const served = await loadHldPrices()
  for (const cloud of Object.keys(words.CLOUD_NAMES)) assert.deepEqual(await prices(cloud), JSON.parse(served.clouds[cloud].json), cloud)
})

// four that differ in the parts they are billed for
for (const slug of ['url-shortener', 'paste-bin', 'ticket-booking', 'restaurant-search']) {
  // Why against the API's judge too: "meter and verdict agree" is the promise, on every reference drawing we have
  test(`${slug}: the meter's AWS total is the judge's base cost`, async () => {
    const files = await texts(slug)
    const { default: description } = await STATEMENTS[slug]()
    const folder = join(api, 'content/problems2', slug, 'hld/designs/correct')
    const reference = readdirSync(folder)
    assert.ok(reference.length > 0)
    for (const file of reference) {
      const design = parseYaml(readFileSync(join(folder, file), 'utf8'), file)
      const key = priceKey(toDoc(design, catalog), description.endpoints)
      const cost = await handle({ slug, design: JSON.parse(key), mode: 'price', cloud: 'aws' })
      const sent = toDesign(toDoc(design, catalog), catalog, { endpoints: description.endpoints })
      const expected = await direct.runHld({ ...files, design: sent })
      assert.ok(expected.baseCost.total > 0, file)
      assert.equal(cost.total, expected.baseCost.total, file)
    }
  })
}

// Why: a cloud's price must come from its own table, and name it
test('another cloud prices the same drawing from its own table', async () => {
  const { default: description } = await STATEMENTS['url-shortener']()
  const folder = join(api, 'content/problems2/url-shortener/hld/designs/correct')
  const design = JSON.parse(priceKey(toDoc(parseYaml(readFileSync(join(folder, readdirSync(folder)[0]), 'utf8'), 'x'), catalog), description.endpoints))
  const [aws, gcp] = await Promise.all(['aws', 'gcp'].map((cloud) => handle({ slug: 'url-shortener', design, mode: 'price', cloud })))
  assert.match(aws.source, /^AWS us-east-1, prices read \d{4}-\d{2}-\d{2}$/)
  assert.match(gcp.source, /^Google Cloud /)
  assert.notEqual(aws.total, gcp.total)
  assert.ok(aws.parts.every((part) => part.lines.length > 0 || part.price === 'not priced'))
})

// Why: a move or a label is not a change of price, and a drawing of callers alone has none
test('only what is billed or routed asks for a new price', () => {
  const doc = { nodes: [{ id: 'c', component: 'client', pos: [0, 0, 0] }, { id: 's', component: 'server', pos: [4, 0, 0] }], edges: [], groups: [] }
  const moved = { ...doc, nodes: doc.nodes.map((n) => ({ ...n, pos: [9, 0, 9], label: 'New name' })) }
  assert.equal(priceKey(moved, []), priceKey(doc, []))
  assert.equal(priceKey({ ...doc, nodes: doc.nodes.slice(0, 1) }, []), '')
  assert.equal(priceKey(null, []), null)
})

// Why: an old cloud's number under a new cloud's name would be wrong
test('the line never shows one cloud under another, and never $0 for nothing', () => {
  const cost = { kind: 'priced' }
  assert.equal(costState({ key: 'k', cloud: 'aws', answer: { cloud: 'aws', cost } }), cost)
  assert.deepEqual(costState({ key: 'k', cloud: 'gcp', answer: { cloud: 'aws', cost } }), { kind: 'loading' })
  assert.deepEqual(costState({ key: '', cloud: 'aws', answer: { cloud: 'aws', cost } }), { kind: 'empty' })
  assert.deepEqual(costState({ key: 'k', cloud: 'aws', answer: null, failed: true }), { kind: 'error' })
  assert.deepEqual(words.costOf(null, {}), { kind: 'unread' })
})

// Why: the two sites must word one price the same way, and syscode cannot import renovate's file (it brings renovate's API client)
test('the words are renovate’s', async () => {
  const meter = await import('../../frontend/src/judge2/hld/meter.js')
  const table = await prices('aws')
  assert.deepEqual(words.CLOUD_NAMES, meter.CLOUD_NAMES)
  assert.equal(words.sourceText(table), meter.sourceText(table))
  for (const complete of [true, false]) assert.equal(words.totalText({ total: 1234.5, complete }), meter.totalText({ total: 1234.5, complete }))
  for (const status of ['priced', 'partial', 'free', 'unpriced']) assert.equal(words.partText({ status, usd: 3 }), meter.partText({ status, usd: 3 }))
  for (const row of Object.values(table.kinds)) {
    for (const def of row.lines) {
      for (const status of ['counted', 'not_counted', 'not_read']) {
        const line = { id: def.id, status, usd: def.usd ?? 0, quantity: 1234.56, monthly: 12 }
        assert.equal(words.lineText(line, row), meter.lineText(line, row))
      }
    }
  }
})

// Why: stale answers, failures and silence are the meter's whole traffic with its worker
test('the pricer keeps the newest question only and can try again after a failure', async () => {
  const made = []
  const spawn = () => {
    const worker = { sent: [], postMessage: (m) => worker.sent.push(m), terminate: () => (worker.ended = true) }
    made.push(worker)
    return worker
  }
  let late = null
  const timers = { setTimeout: (fn) => (late = fn), clearTimeout: () => {} }
  const pricer = createPricer({ spawn, timers })
  let first = 'waiting'
  pricer.ask({ slug: 'a' }).then(() => (first = 'answered'))
  const second = pricer.ask({ slug: 'a' })
  made[0].onmessage({ data: { ready: true } })
  made[0].onmessage({ data: { id: made[0].sent[0].id, answer: 'old' } })
  made[0].onmessage({ data: { id: made[0].sent[1].id, answer: 'new' } })
  assert.equal(await second, 'new')
  assert.equal(first, 'waiting')
  assert.equal(made[0].sent[1].mode, 'price')
  const failing = pricer.ask({ slug: 'a' })
  made[0].onmessage({ data: { id: made[0].sent[2].id, failed: 'missing' } })
  await assert.rejects(failing)
  assert.ok(made[0].ended)
  const silent = pricer.ask({ slug: 'a' })
  late()
  await assert.rejects(silent)
  assert.equal(made.length, 2)
  await assert.rejects(createPricer({ spawn: () => { throw new Error('no worker') }, timers }).ask({}))
})

// Why: each state has its own plain words, the switch between clouds is there only when there is more than one, and the word "estimate" goes with every number
test('the line says each state', () => {
  const draw = (cost) => renderToStaticMarkup(createElement(CostView, { cost, cloud: 'aws', onCloud() {}, doc: { nodes: [] }, words: {} }))
  for (const kind of ['loading', 'empty', 'unread', 'error']) {
    const html = draw({ kind })
    assert.equal(html.includes('<select aria-label="Prices of"'), CLOUDS.length > 1)
    assert.doesNotMatch(html, /\$/)
  }
  const html = draw({ kind: 'priced', text: '≈ $12.00 / month', parts: [] })
  assert.match(html, /<strong>≈ \$12\.00 \/ month<\/strong> <span>estimate<\/span>/)
  assert.match(html, /aria-expanded="false"/)
})
