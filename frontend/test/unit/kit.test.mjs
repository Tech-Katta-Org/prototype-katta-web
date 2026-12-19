// The problem kit (K1): the starting design is one Client per caller, set to its role, in a column on the left; it is laid only on a starting design, and the
// Solution tab treats it as the starting design. The judge file is the real order-status one (test/fixtures), so a change to its callers shows up here.
import test from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'
import * as d from '../../src/canvas/doc.js'
import { buildCatalog } from '../../src/canvas/catalog.js'
import { emptyFiles } from '../../src/problem/files.js'
import { designDiffers } from '../../src/problem/solution.js'
import { KIT_X, TRAFFIC_PROPS, callersOf, cardProps, isKit, kitDoc, roleTitles, runReady, shouldSeed } from '../../src/problem/kit.js'
import { wiredDoc } from '../wired-design.mjs'
import { API_DIR, fixtureCatalog as cat, fixtureData, skipNoApi } from '../helpers.mjs'

const judge = JSON.parse(readFileSync(new URL('../fixtures/judge-order-status.json', import.meta.url), 'utf8')).judge

// The fixture catalog plus three generic blocks the kit must leave out. Why a local copy and not the real content: this runs without the API checkout; the real
// catalog is used by the tests that need the server's validator and the judge core.
const generic = (id, title, role) => ({ id, title, category: 'edge', provider: null, block: null, aliases: [], summary: 's', role, props: [] })
const chainCat = buildCatalog({
  ...fixtureData,
  components: [...fixtureData.components, generic('load-balancer', 'Load balancer', 'proxy'), generic('server', 'Server', 'compute'), generic('sql-database', 'SQL database', 'store')],
})

// Intent: one entry per distinct caller, in the order the functions first name them, titled from `clients`; a caller with no title keeps its id
test('callersOf lists each caller once with its title', () => {
  assert.deepEqual(callersOf(judge).map((c) => c.title).sort(), ['Courier app', 'Customer app'])
  assert.equal(new Set(callersOf(judge).map((c) => c.id)).size, callersOf(judge).length)
  assert.deepEqual(callersOf({ functions: [{ client: 'x_app' }, { client: 'x_app' }] }), [{ id: 'x_app', title: 'x_app' }])
  assert.deepEqual(callersOf(null), [])
  assert.equal(roleTitles(judge).get('customer_app'), 'Customer app')
})

// Intent: the kit's clients are Clients with roles and no labels (so the role's title shows and follows a change), in one column on the left
test('kitDoc places one Client per caller in a column on the left', () => {
  const kit = kitDoc(judge, chainCat)
  const clients = kit.nodes.filter((n) => n.component === 'client')
  assert.equal(clients.length, callersOf(judge).length)
  assert.deepEqual(clients.map((n) => n.app).sort(), ['courier_app', 'customer_app'])
  for (const n of clients) {
    assert.equal(n.label, undefined)
    assert.equal(n.pos[0], KIT_X)
  }
  assert.notEqual(clients[0].pos[2], clients[1].pos[2], 'one column, not one spot')
  // no judge, no callers or no client block: no kit, the canvas is as before
  assert.equal(kitDoc(null, chainCat).nodes.length, 0)
  assert.equal(kitDoc(judge, buildCatalog({ categories: [], providers: [], components: [] })).nodes.length, 0)
})

// Intent (owner, 2026-12-19): a problem never opens on a ready-made design. With every real block in the catalog the kit is still the callers alone, unwired
test('the kit holds no part of the answer', () => {
  const kit = kitDoc(judge, chainCat)
  assert.deepEqual([...new Set(kit.nodes.map((n) => n.component))], ['client'])
  assert.deepEqual(kit.edges, [])
  assert.equal(kit.view, undefined, 'no stored camera: the editors fit the view')
})

// Intent: the kit is laid only on a starting design; any part, arrow, group, file or note means the reader has started
test('shouldSeed only on a starting design', () => {
  const kit = kitDoc(judge, chainCat)
  assert.equal(shouldSeed(d.emptyDoc(), emptyFiles(), kit), true)
  assert.equal(shouldSeed(kit, emptyFiles(), kit), false, 'already laid')
  assert.equal(shouldSeed(d.addNode(d.emptyDoc(), 'cache', [0, 0]).doc, emptyFiles(), kit), false)
  assert.equal(shouldSeed(d.emptyDoc(), { files: { 'a.py': 'x' }, notes: {} }, kit), false)
  assert.equal(shouldSeed(d.emptyDoc(), { files: {}, notes: { n1: 'a note' } }, kit), false)
  assert.equal(shouldSeed(d.emptyDoc(), emptyFiles(), { nodes: [] }), false, 'no kit to lay')
})

// Intent: Copy to Canvas over the bare kit (moved or not) asks nothing, but over a kit with an arrow, a label or another part it asks, as over any design
test('the kit counts as the starting design for Copy to Canvas', () => {
  const kit = kitDoc(judge, chainCat)
  assert.equal(designDiffers(kit, emptyFiles(), kit), false)
  assert.equal(isKit(d.moveNode(kit, 'n1', [-30, 9]).doc, kit), true, 'moving the starting clients loses nothing')
  assert.equal(designDiffers(kit, emptyFiles()), true, 'without the kit to compare, parts are a design')
  assert.equal(designDiffers(d.setNodeLabel(kit, 'n1', 'Phones').doc, emptyFiles(), kit), true)
  assert.equal(designDiffers(d.addNode(kit, 'cache', [0, 0]).doc, emptyFiles(), kit), true)
  assert.equal(designDiffers(d.setNodeApp(kit, 'n1', null).doc, emptyFiles(), kit), true)
  assert.equal(designDiffers(kit, { files: {}, notes: { n1: 'mine' } }, kit), true)
  assert.equal(isKit(d.connect(kit, 'n1', 'n2').doc, kit), false, 'an arrow is the reader\'s design')
})

// Intent: the kit is a canvas the server accepts as it is, so the reader's first edit never saves a canvas that is refused
test('the kit passes the real backend validator (needs API_DIR)', { skip: skipNoApi }, () => {
  const require = createRequire(path.join(API_DIR, 'backend/package.json'))
  const { validateCanvas } = require(path.join(API_DIR, 'backend/models/Canvas.js'))
  const { loadComponents } = require(path.join(API_DIR, 'backend/services/componentStore.js'))
  const loaded = loadComponents(path.join(API_DIR, 'content/components.json'))
  const real = buildCatalog(loaded.data)
  const saveable = d.toSaveable(kitDoc(judge, real), real)
  assert.equal(saveable.nodes.length, 2, 'the two callers')
  assert.equal(validateCanvas(saveable, loaded.lookup).error, undefined)
})

// Intent: the plain wired design the other tests stand on (wired-design.mjs) is judged on its size, not refused as a Design Error, for every judged problem.
// Why judgeDesign and not judgeHld: it is the door Run uses. Why no Python host: the design-only path returns before the host is touched.
test('the wired test design passes the design-only wiring checks of every judged problem (needs API_DIR)', { skip: skipNoApi }, async () => {
  const require = createRequire(path.join(API_DIR, 'backend/package.json'))
  const { loadComponents } = require(path.join(API_DIR, 'backend/services/componentStore.js'))
  const { judgeDesign } = require(path.join(API_DIR, 'backend/judge/core/index.js'))
  const loaded = loadComponents(path.join(API_DIR, 'content/components.json'))
  const real = buildCatalog(loaded.data)
  const judges = path.join(API_DIR, 'content/judges')
  const slugs = readdirSync(path.join(API_DIR, 'content/problems')).filter((f) => f.endsWith('.json') && existsSync(path.join(judges, f)))
  assert.ok(slugs.length > 0, 'some problem has a judge file')
  const bad = []
  for (const f of slugs) {
    const j = JSON.parse(readFileSync(path.join(judges, f), 'utf8'))
    const canvas = d.toSaveable(wiredDoc(j, real), real)
    const r = await judgeDesign(null, { judge: j, canvas, files: { language: 'python', files: {}, notes: {} }, mode: 'run', lookup: loaded.lookup })
    assert.equal(r.hld, true, `${f}: judged on the design alone`)
    if (r.verdict === 'Design Error') bad.push(`${f}: ${r.message}`)
  }
  assert.deepEqual(bad, [])
})

// Intent (D4): on a judged page the Client card leaves out the two traffic settings the judge never reads; every other part, and a page with no judge file,
// keeps all its settings
test('cardProps hides a Client\'s traffic settings when the judge file sets the traffic', () => {
  assert.deepEqual(TRAFFIC_PROPS, ['rps', 'readRatio'])
  assert.deepEqual(cardProps(cat, 'client', judge).map((p) => p.key), [])
  assert.deepEqual(cardProps(cat, 'client', null).map((p) => p.key), ['rps', 'readRatio'])
  assert.deepEqual(cardProps(cat, 'client', { functions: [] }).map((p) => p.key), ['rps', 'readRatio'], 'no traffic in the judge file: the fields stay')
  assert.deepEqual(cardProps(cat, 'cache', judge).map((p) => p.key), ['autoscale', 'instances'])
})

// Intent: a Run pressed before the callers are laid would be dropped without an answer, so the buttons wait for them; a missing judge file or a canvas the reader emptied does not block
test('Run waits for the judge file and the callers, and for nothing else', () => {
  const empty = { nodes: [], groups: [], edges: [] }
  const kit = { nodes: [{ id: 'c1' }], groups: [], edges: [] }
  const base = { opened: true, judgeLoading: false, seeding: true, canvas: empty, files: { files: {}, notes: {} }, kit }
  assert.equal(runReady({ ...base, opened: false, canvas: kit }), false)
  assert.equal(runReady({ ...base, judgeLoading: true }), false)
  assert.equal(runReady(base), false)
  assert.equal(runReady({ ...base, canvas: kit }), true)
  assert.equal(runReady({ ...base, seeding: false }), true)
  assert.equal(runReady({ ...base, kit: { nodes: [], groups: [], edges: [] } }), true)
})
