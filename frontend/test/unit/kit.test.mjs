// The problem kit (K1): the starting design is one Client per caller, set to its role, in a column on the left; it is laid only on a starting design, and the
// Solution tab treats it as the starting design. The judge file is the real order-status one (test/fixtures), so a change to its callers shows up here.
import test from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'
import * as d from '../../src/canvas/doc.js'
import { NODE_H, NODE_W, fitView } from '../../src/canvas/geometry.js'
import { buildCatalog } from '../../src/canvas/catalog.js'
import { emptyFiles } from '../../src/problem/files.js'
import { designDiffers } from '../../src/problem/solution.js'
import { KIT_COL, KIT_LANE, KIT_X, TRAFFIC_PROPS, callersOf, cardProps, isKit, kitDoc, kitNeeds, roleTitles, shouldSeed } from '../../src/problem/kit.js'
import { API_DIR, fixtureCatalog as cat, fixtureData, skipNoApi } from '../helpers.mjs'

const judge = JSON.parse(readFileSync(new URL('../fixtures/judge-order-status.json', import.meta.url), 'utf8')).judge

// The fixture catalog plus the three generic blocks of the baseline (D1). Why a local copy and not the real content: the layout and arrow rules are tested
// without the API checkout; the real catalog is used by the tests that need the server's validator and the judge core.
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

// Intent (D1): the baseline is clients -> load balancer -> server -> database, one column each to the right, every client wired to the load balancer, and no
// saved camera so each editor frames the whole baseline to the reader's screen
test('kitDoc wires the baseline left to right', () => {
  const kit = kitDoc(judge, chainCat)
  const [lb, server, db] = ['load-balancer', 'server', 'sql-database'].map((c) => kit.nodes.find((n) => n.component === c))
  assert.ok(lb && server && db, 'one of each generic block')
  assert.deepEqual([lb.pos[0], server.pos[0], db.pos[0]], [KIT_X + KIT_COL, KIT_X + 2 * KIT_COL, KIT_X + 3 * KIT_COL], 'readable columns, left to right')
  const arrows = kit.edges.map((e) => `${e.from}>${e.to}`).sort()
  const clients = kit.nodes.filter((n) => n.component === 'client')
  assert.deepEqual(arrows, [...clients.map((c) => `${c.id}>${lb.id}`), `${lb.id}>${server.id}`, `${server.id}>${db.id}`].sort())
  assert.equal(kit.view, undefined, 'no stored camera: the editors fit the view')
  // a block missing from the catalog is skipped and the chain joins up around it
  const noLb = kitDoc(judge, buildCatalog({ ...fixtureData, components: [...fixtureData.components, generic('server', 'Server', 'compute')] }))
  const srv = noLb.nodes.find((n) => n.component === 'server')
  assert.equal(noLb.edges.filter((e) => e.to === srv.id).length, clients.length, 'clients straight to the server')
  // the fixture catalog has only the client block: the kit is the clients alone, as before D1
  assert.equal(kitDoc(judge, cat).edges.length, 0)
})

// The fixture catalog plus every block the kit can lay (the chain and the background lane), for the lane's layout without the API checkout
const laneCat = buildCatalog({
  ...fixtureData,
  components: [
    ...fixtureData.components,
    generic('load-balancer', 'Load balancer', 'proxy'), generic('server', 'Server', 'compute'), generic('sql-database', 'SQL database', 'store'),
    generic('queue', 'Queue', 'queue'), generic('worker', 'Background worker', 'compute'), generic('external-service', 'External service', 'sink'),
  ],
})

// Intent: the lane's needs come from the judge file's profiles (and the judge core's defaults), so no problem is special-cased
test('kitNeeds reads what the functions and the queue handler reach', () => {
  assert.deepEqual(kitNeeds(judge), { server: { store: true, topic: true, sink: false }, handler: { store: true, topic: false, sink: true } })
  // no profile: a function with a hit ratio reads, the rest write; nothing publishes, so no handler
  assert.deepEqual(kitNeeds({ functions: [{ client: 'a', hitRatio: 0.9 }, { client: 'a' }] }), { server: { store: true, topic: false, sink: false }, handler: null })
  // a publish with no hldHandler gets the judge core's default handler (one write)
  assert.deepEqual(kitNeeds({ functions: [{ client: 'a', hld: { publish: 1 } }] }).handler, { store: true, topic: false, sink: false })
  assert.deepEqual(kitNeeds(null), { server: { store: false, topic: false, sink: false }, handler: null })
})

// Intent: a judge file that queues work gets Server -> Queue -> Background worker -> Database, the queue under the server and the worker under the database,
// and an outside service at the lane's end wired from whoever calls out; a handler that publishes gets an arrow back to the queue
test('kitDoc lays the background lane the judge file needs', () => {
  const kit = kitDoc(judge, laneCat)
  const of = (c) => kit.nodes.find((n) => n.component === c)
  const [server, db, queue, worker, ext] = ['server', 'sql-database', 'queue', 'worker', 'external-service'].map(of)
  assert.ok(queue && worker && ext)
  assert.deepEqual([queue.pos[0], queue.pos[2]], [server.pos[0], KIT_LANE], 'queue right below the server')
  assert.deepEqual([worker.pos[0], worker.pos[2]], [db.pos[0], KIT_LANE], 'worker right below the database')
  assert.deepEqual([ext.pos[0], ext.pos[2]], [db.pos[0] + KIT_COL, KIT_LANE], 'outside service at the lane end')
  const arrows = new Set(kit.edges.map((e) => `${e.from}>${e.to}`))
  for (const [a, b] of [[server, queue], [queue, worker], [worker, db], [worker, ext]]) assert.ok(arrows.has(`${a.id}>${b.id}`), `${a.component} -> ${b.component}`)
  assert.equal(arrows.has(`${worker.id}>${queue.id}`), false, 'this handler publishes nothing')
  const pub = kitDoc({ ...judge, hldHandler: { write: 1, publish: 1 } }, laneCat)
  const w2 = pub.nodes.find((n) => n.component === 'worker')
  const q2 = pub.nodes.find((n) => n.component === 'queue')
  assert.ok(pub.edges.some((e) => e.from === w2.id && e.to === q2.id), 'a publishing handler puts work back on the queue')
  // nothing queued: no lane; an outside call from the functions alone puts the outside service under the database, wired from the server
  const plain = kitDoc({ ...judge, functions: judge.functions.map((f) => ({ ...f, hld: { read: 1 } })) }, laneCat)
  assert.equal(plain.nodes.some((n) => ['queue', 'worker', 'external-service'].includes(n.component)), false)
  const out = kitDoc({ ...judge, functions: [{ ...judge.functions[0], hld: { read: 1, external: 1 } }] }, laneCat)
  const s3 = out.nodes.find((n) => n.component === 'server')
  const e3 = out.nodes.find((n) => n.component === 'external-service')
  assert.deepEqual([e3.pos[0], e3.pos[2]], [out.nodes.find((n) => n.component === 'sql-database').pos[0], KIT_LANE])
  assert.ok(out.edges.some((e) => e.from === s3.id && e.to === e3.id))
  // a catalog with a queue but no worker lays neither (a queue nothing reads is a Design Error of its own)
  const noWorker = buildCatalog({ ...fixtureData, components: [...fixtureData.components, generic('server', 'Server', 'compute'), generic('queue', 'Queue', 'queue')] })
  assert.equal(kitDoc(judge, noWorker).nodes.some((n) => n.component === 'queue'), false)
})

// Intent: on first open the whole baseline, lane included, is in view in a ~870 px canvas pane, on a laptop (scale 1) and on a wide screen (scale 1.6), since
// the page fits the views to it when it lays the kit (a cut-off database was the bug)
test('the fitted view shows every part of the baseline in an 870 px pane', () => {
  const kit = kitDoc(judge, laneCat)
  for (const scale of [1, 1.6]) {
    for (const size of [{ w: 870, h: 600 }, { w: 870, h: 420 }]) {
      const v = fitView(kit, size, scale)
      // pixels per unit as the 2D editor draws them (geometry.js pxPerUnit, 600 px at distance 1, times the page scale)
      const px = (600 * scale) / v.dist
      for (const n of kit.nodes) {
        const sx = [n.pos[0] - NODE_W / 2, n.pos[0] + NODE_W / 2].map((x) => (x - v.target[0]) * px + size.w / 2)
        const sy = [n.pos[2] - NODE_H / 2, n.pos[2] + NODE_H / 2].map((z) => (z - v.target[2]) * px + size.h / 2)
        assert.ok(sx[0] >= 0 && sx[1] <= size.w && sy[0] >= 0 && sy[1] <= size.h, `${n.component} in view at ${size.w}x${size.h}, scale ${scale}`)
      }
    }
  }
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
  // the baseline's arrows are part of the kit: removing one, adding one or labelling one is the reader's design
  const e0 = kit.edges[0]
  assert.equal(isKit(d.removeEdge(kit, e0.from, e0.to).doc, kit), false)
  assert.equal(isKit(d.connect(kit, 'n1', kit.nodes[kit.nodes.length - 1].id).doc, kit), false)
  assert.equal(isKit(d.setEdgeLabel(kit, e0.from, e0.to, 'https').doc, kit), false)
  assert.equal(isKit({ ...kit, edges: [...kit.edges].reverse() }, kit), true, 'arrow order is not a change')
})

// Intent: the kit is a canvas the server accepts as it is, so the reader's first edit never saves a canvas that is refused
test('the kit passes the real backend validator (needs API_DIR)', { skip: skipNoApi }, () => {
  const require = createRequire(path.join(API_DIR, 'backend/package.json'))
  const { validateCanvas } = require(path.join(API_DIR, 'backend/models/Canvas.js'))
  const { loadComponents } = require(path.join(API_DIR, 'backend/services/componentStore.js'))
  const loaded = loadComponents(path.join(API_DIR, 'content/components.json'))
  const real = buildCatalog(loaded.data)
  const saveable = d.toSaveable(kitDoc(judge, real), real)
  // the order-status judge hands status updates to a queue whose handler calls an outside service, so the background lane is laid too
  assert.equal(saveable.nodes.length, 8, 'two clients, a load balancer, a server, a database, a queue, a worker and an outside service')
  assert.equal(saveable.edges.length, 8)
  assert.equal(validateCanvas(saveable, loaded.lookup).error, undefined)
})

// Intent (D1): for every problem with a judge file, the untouched baseline's first Run is a real verdict, not a Design Error, through the judge core's own
// design-only path (judgeDesign with no code goes to the HLD judge). Why judgeDesign and not judgeHld: it is the door Run uses, so the test also proves a
// canvas with no code is judged on its design. Why no Python host: the design-only path returns before the host is touched.
test('the baseline passes the design-only wiring checks of every judged problem (needs API_DIR)', { skip: skipNoApi }, async () => {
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
    const canvas = d.toSaveable(kitDoc(j, real), real)
    const r = await judgeDesign(null, { judge: j, canvas, files: { language: 'python', files: {}, notes: {} }, mode: 'run', lookup: loaded.lookup })
    assert.equal(r.hld, true, `${f}: judged on the design alone`)
    if (r.verdict === 'Design Error') bad.push(`${f}: ${r.message}`)
  }
  // no problem's untouched baseline is a Design Error: the kit lays every part the judge file says its functions reach (a queue, a worker, an outside service)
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
