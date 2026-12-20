// Assisted editing (D2 drop on an arrow, D3 auto-wire, D5 one-click patterns): the rules in canvas/assist.js, on a plain wired design (wired-design.mjs) of the
// order-status judge file, so a change to the judge shows up here. The last test runs every pattern through the real judge core (needs API_DIR):
// help that turns a working design into a Design Error is the one thing these rules must never do.
import test from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'
import * as d from '../../src/canvas/doc.js'
import { buildCatalog } from '../../src/canvas/catalog.js'
import { addPart, applyPattern, autoWirePairs, copiesOf, edgeNear2d, insertMode, kindOf, patternsFor } from '../../src/canvas/assist.js'
import { wiredDoc } from '../wired-design.mjs'
import { API_DIR, fixtureData, skipNoApi } from '../helpers.mjs'

const judge = JSON.parse(readFileSync(new URL('../fixtures/judge-order-status.json', import.meta.url), 'utf8')).judge

// A catalog with one generic block per role these rules know. Why local: the rules are tested without the API checkout (the last test uses the real one).
const generic = (id, title, role, props = []) => ({ id, title, category: 'edge', provider: null, block: null, aliases: [], summary: 's', role, props })
const replicas = { key: 'replicas', title: 'Read replicas', kind: 'int', min: 0, max: 2, default: 0 }
const cat = buildCatalog({
  ...fixtureData,
  components: [
    generic('client', 'Client', 'source'),
    generic('load-balancer', 'Load balancer', 'proxy'),
    generic('server', 'Server', 'compute'),
    generic('function', 'Function', 'compute'),
    generic('worker', 'Background worker', 'compute'),
    generic('sql-database', 'SQL database', 'store', [replicas]),
    generic('key-value-store', 'Key-value store', 'store'),
    generic('cache', 'Cache', 'cache'),
    generic('queue', 'Queue', 'queue'),
    generic('external-service', 'Outside service', 'sink'),
  ],
})
const kit = wiredDoc(judge, cat)
const idOf = (doc, component) => doc.nodes.find((n) => n.component === component).id
const has = (doc, from, to) => doc.edges.some((e) => e.from === from && e.to === to)
const [LB, SRV, DB, Q, WK] = ['load-balancer', 'server', 'sql-database', 'queue', 'worker'].map((c) => idOf(kit, c))
const CLIENT = kit.nodes.find((n) => n.component === 'client').id

// Intent: each role maps to the one kind the rules use; a worker is apart from a server because it reads a queue
test('kindOf groups components by what they do', () => {
  assert.deepEqual(['client', 'load-balancer', 'server', 'function', 'worker', 'sql-database', 'cache', 'queue', 'external-service'].map((c) => kindOf(cat, c)), [
    'client', 'proxy', 'server', 'server', 'worker', 'store', 'cache', 'queue', 'external',
  ])
  assert.equal(kindOf(cat, 'nope'), null)
})

// Intent (D2): a part goes in the middle only where its role makes sense, and never where it would break what the judge needs (see assist.js top)
test('insertMode allows only sensible middles', () => {
  assert.equal(insertMode(kit, cat, 'load-balancer', { from: CLIENT, to: LB }), 'between', 'a gateway or balancer in front of a load balancer is sensible')
  assert.equal(insertMode(kit, cat, 'cache', { from: SRV, to: DB }), 'aside', 'a cache sits beside the database')
  assert.equal(insertMode(kit, cat, 'queue', { from: SRV, to: DB }), 'worker', 'a queue there comes with a worker')
  assert.equal(insertMode(kit, cat, 'queue', { from: SRV, to: Q }), null)
  assert.equal(insertMode(kit, cat, 'client', { from: LB, to: SRV }), null, 'never a client in the middle')
  assert.equal(insertMode(kit, cat, 'sql-database', { from: SRV, to: DB }), null, 'never a store in the middle')
  assert.equal(insertMode(kit, cat, 'cache', { from: LB, to: SRV }), null)
  // a load balancer between a client and a server is the textbook middle
  const direct = d.connect(d.addNode(d.addNode(d.emptyDoc(), 'client', [0, 0]).doc, 'server', [20, 0]).doc, 'n1', 'n2').doc
  assert.equal(insertMode(direct, cat, 'load-balancer', { from: 'n1', to: 'n2' }), 'between')
})

// Intent (D2): "between" replaces A -> B with A -> new -> B, keeps the arrow's label on the first half, and names what it did
test('dropping a load balancer on client -> server puts it in the middle', () => {
  let doc = d.connect(d.addNode(d.addNode(d.emptyDoc(), 'client', [0, 0]).doc, 'server', [20, 0]).doc, 'n1', 'n2').doc
  doc = d.setEdgeLabel(doc, 'n1', 'n2', 'orders').doc
  const r = addPart(doc, cat, 'load-balancer', { pos: [10, 0], edge: { from: 'n1', to: 'n2' } })
  assert.ok(!has(r.doc, 'n1', 'n2'), 'the old arrow goes')
  assert.ok(has(r.doc, 'n1', r.id) && has(r.doc, r.id, 'n2'))
  assert.equal(r.doc.edges.find((e) => e.to === r.id).label, 'orders')
  assert.match(r.note, /between Client and Server/)
  assert.equal(r.auto, undefined, 'an insert is one step, not auto-wiring')
})

// Intent (D2): a cache dropped on server -> database is wired cache-aside: the server keeps reaching the database (the judge needs it)
test('dropping a cache on server -> database adds it beside the database', () => {
  const r = addPart(kit, cat, 'cache', { pos: [15, -5], edge: { from: SRV, to: DB } })
  assert.ok(has(r.doc, SRV, DB) && has(r.doc, SRV, r.id))
  assert.equal(r.doc.nodes.length, kit.nodes.length + 1)
})

// Intent (D2): a drop where the part may not go in the middle is an ordinary add (and D3 wiring), never an insert
test('an arrow the part does not fit falls back to an ordinary add', () => {
  const r = addPart(kit, cat, 'sql-database', { pos: [5, 0], edge: { from: LB, to: SRV } })
  assert.ok(has(r.doc, LB, SRV), 'the arrow stays')
  assert.ok(has(r.doc, SRV, r.id), 'wired from the server instead (D3)')
  assert.equal(r.auto, true)
})

// Intent (D3): a second server sits behind the same load balancer and calls what the first calls; a third too, since the two are copies
test('a new server is wired like the server already there', () => {
  const r = addPart(kit, cat, 'server', { pos: [10, -10] })
  const want = kit.edges.filter((e) => e.from === SRV || e.to === SRV).map((e) => (e.from === SRV ? `${r.id}>${e.to}` : `${e.from}>${r.id}`)).sort()
  assert.deepEqual(r.doc.edges.filter((e) => e.from === r.id || e.to === r.id).map((e) => `${e.from}>${e.to}`).sort(), want)
  assert.match(r.note, /^Connected Load balancer → Server/)
  const third = addPart(r.doc, cat, 'server', { pos: [10, -20] })
  assert.ok(has(third.doc, LB, third.id))
  // a Function next to a Server is a new service, not a copy: no guess
  assert.deepEqual(autoWirePairs(d.addNode(kit, 'function', [0, 30]).doc, cat, d.nextId(kit, 'n')), [])
})

// Intent (D3): only an unambiguous choice wires; two servers that differ make it a guess, so nothing is drawn
test('auto-wire draws nothing when the choice is not clear', () => {
  let doc = d.addNode(kit, 'server', [10, -10]).doc
  const other = d.nextId(kit, 'n')
  doc = d.connect(doc, LB, other).doc
  assert.equal(copiesOf(doc, cat, 'server'), null, 'the two servers differ')
  const r = addPart(doc, cat, 'key-value-store', { pos: [30, -10] })
  assert.deepEqual(r.drawn, [])
  assert.equal(r.note, '')
  // a load balancer added off any arrow: nothing says where it goes
  assert.deepEqual(addPart(kit, cat, 'load-balancer', { pos: [0, -20] }).drawn, [])
})

// Intent (D3): a store is wired from the server(s), a cache from the server(s) that call a store, a worker from the one queue (like the worker there)
test('a new store, cache or worker is wired to its neighbour', () => {
  const store = addPart(kit, cat, 'key-value-store', { pos: [30, -10] })
  assert.deepEqual(store.drawn, [[SRV, store.id]])
  const cache = addPart(kit, cat, 'cache', { pos: [20, -10] })
  assert.deepEqual(cache.drawn, [[SRV, cache.id]])
  const worker = addPart(kit, cat, 'worker', { pos: [40, 8] })
  assert.ok(has(worker.doc, Q, worker.id) && has(worker.doc, worker.id, DB), 'like the worker already there')
  // with no worker yet: from the one queue to the one store
  let bare = d.connect(d.connect(d.addNode(d.addNode(d.addNode(d.emptyDoc(), 'server', [0, 0]).doc, 'queue', [0, 8]).doc, 'sql-database', [10, 0]).doc, 'n1', 'n2').doc, 'n1', 'n3').doc
  const w = addPart(bare, cat, 'worker', { pos: [10, 8] })
  assert.deepEqual(w.drawn, [['n2', w.id], [w.id, 'n3']])
  bare = d.addNode(bare, 'queue', [0, 16]).doc
  assert.deepEqual(addPart(bare, cat, 'worker', { pos: [10, 16] }).drawn, [], 'two queues: no guess')
})

// Intent: the reader's "Connect new parts for me" off means a plain add, on an arrow or not
test('wire off adds the part alone', () => {
  const r = addPart(kit, cat, 'cache', { pos: [15, -5], edge: { from: SRV, to: DB }, wire: false })
  assert.equal(r.doc.edges, kit.edges)
  assert.equal(r.doc.nodes.length, kit.nodes.length + 1)
})

// Intent: with no drop point the part goes to a free spot (never on top of another part), the + on a selected arrow inserts too
test('an add without a point finds a free spot', () => {
  const r = addPart(kit, cat, 'cache', { edge: { from: SRV, to: DB } })
  const n = r.doc.nodes.find((x) => x.id === r.id)
  assert.ok(kit.nodes.every((k) => Math.abs(k.pos[0] - n.pos[0]) >= 6 || Math.abs(k.pos[2] - n.pos[2]) >= 3), 'not on top of a part')
  assert.ok(has(r.doc, SRV, r.id))
})

// Intent (D2): the arrow under the pointer is found on its drawn 2D line, and nothing far from every arrow
test('edgeNear2d finds the arrow under a point', () => {
  const s = kit.nodes.find((n) => n.id === SRV)
  const b = kit.nodes.find((n) => n.id === DB)
  const e = edgeNear2d(kit, (s.pos[0] + b.pos[0]) / 2, (s.pos[2] + b.pos[2]) / 2 + 0.5)
  assert.deepEqual([e.from, e.to], [SRV, DB])
  assert.equal(edgeNear2d(kit, 500, 500), null)
})

// Intent (D5): the buttons the card offers fit the selection, at most three, and none that would do nothing
test('patternsFor offers the patterns that apply', () => {
  const ids = (sel) => patternsFor(kit, cat, sel).map((p) => p.id)
  assert.deepEqual(ids({ type: 'node', id: DB }), ['cache', 'copy'])
  assert.deepEqual(ids({ type: 'node', id: SRV }), ['copy'])
  assert.deepEqual(ids({ type: 'node', id: WK }), ['copy'])
  assert.deepEqual(ids({ type: 'node', id: LB }), [])
  assert.deepEqual(ids({ type: 'edge', from: SRV, to: DB }), ['cache', 'queue'])
  assert.deepEqual(ids({ type: 'edge', from: LB, to: SRV }), [])
  assert.deepEqual(ids(null), [])
})

// Intent (D5): Add a copy duplicates a server with its arrows; on a database with read replicas it adds one, up to the block's limit
test('Add a copy', () => {
  const r = applyPattern(kit, cat, { type: 'node', id: SRV }, 'copy')
  assert.ok(has(r.doc, LB, r.id) && has(r.doc, r.id, DB) && has(r.doc, r.id, Q))
  const rep = applyPattern(kit, cat, { type: 'node', id: DB }, 'copy')
  assert.equal(rep.doc.nodes.find((n) => n.id === DB).props.replicas, 1)
  assert.equal(rep.doc.nodes.length, kit.nodes.length, 'a replica, not a new part')
  const two = applyPattern(rep.doc, cat, { type: 'node', id: DB }, 'copy')
  assert.ok(applyPattern(two.doc, cat, { type: 'node', id: DB }, 'copy').error, 'the limit is said, not silently passed')
  // a store without replicas gets a second copy
  const kv = d.connect(d.addNode(kit, 'key-value-store', [30, -10]).doc, SRV, d.nextId(kit, 'n')).doc
  const c = applyPattern(kv, cat, { type: 'node', id: d.nextId(kit, 'n') }, 'copy')
  assert.ok(has(c.doc, SRV, c.id))
})

// why: the button on a database adds a replica and not a part (first-user test, pain 8), so it says so; a server and a store without replicas still get "a copy"
test('the copy button is named for what it does', () => {
  const label = (id) => patternsFor(kit, cat, { type: 'node', id }).find((p) => p.id === 'copy').label
  assert.equal(label(DB), 'Add a replica')
  assert.equal(label(SRV), 'Add a copy')
  const kv = d.connect(d.addNode(kit, 'key-value-store', [30, -10]).doc, SRV, d.nextId(kit, 'n')).doc
  assert.equal(patternsFor(kv, cat, { type: 'node', id: d.nextId(kit, 'n') }).find((p) => p.id === 'copy').label, 'Add a copy')
})

// why: a problem's caps clamp replicas and instances when it judges, so a button past the cap would only earn a note after Submit; at the cap it is disabled
// with the reason, and applyPattern refuses too so a stale card cannot get round it. Problems without caps behave as before.
test('Add a replica and Add a copy stop at the problem caps', () => {
  const copy = (doc, id, j) => patternsFor(doc, cat, { type: 'node', id }, j).find((p) => p.id === 'copy')
  // no caps (or none for these settings): never disabled
  assert.equal(copy(kit, DB, null).disabled, undefined)
  assert.equal(copy(kit, DB, { caps: { shards: 1 } }).disabled, undefined)
  // replicas: cap 1 allows the first replica, then blocks with the exact title
  const cap1 = { caps: { replicas: 1 } }
  assert.equal(copy(kit, DB, cap1).disabled, undefined)
  const one = applyPattern(kit, cat, { type: 'node', id: DB }, 'copy', null, cap1)
  assert.equal(one.doc.nodes.find((n) => n.id === DB).props.replicas, 1)
  const atCap = copy(one.doc, DB, cap1)
  assert.equal(atCap.disabled, true)
  assert.equal(atCap.title, 'This problem allows at most 1 replica')
  assert.equal(applyPattern(one.doc, cat, { type: 'node', id: DB }, 'copy', null, cap1).error, atCap.title)
  assert.equal(copy(kit, DB, { caps: { replicas: 0 } }).title, 'This problem allows at most 0 replicas')
  assert.equal(copy(kit, DB, { caps: { replicas: 2 } }).disabled, undefined)
  // copies: parts sharing the server's file count against caps.instances; a part with no file is not counted by the judge, so it is not capped
  const filed = { ...kit, nodes: kit.nodes.map((n) => (n.id === SRV ? { ...n, file: 'api.py' } : n)) }
  const inst = { caps: { instances: 2 } }
  assert.equal(copy(filed, SRV, inst).disabled, undefined)
  const two = applyPattern(filed, cat, { type: 'node', id: SRV }, 'copy', null, inst)
  assert.equal(two.doc.nodes.filter((n) => n.file === 'api.py').length, 2)
  assert.equal(copy(two.doc, SRV, inst).title, 'This problem allows at most 2 copies')
  assert.ok(applyPattern(two.doc, cat, { type: 'node', id: SRV }, 'copy', null, inst).error)
  assert.equal(copy(kit, SRV, { caps: { instances: 1 } }).disabled, undefined)
})

// Intent (D5): Add a cache on a database puts one beside it for every caller; Add a queue on server -> database adds a queue and a worker; each is one document
test('Add a cache and Add a queue', () => {
  const c = applyPattern(kit, cat, { type: 'node', id: DB }, 'cache')
  assert.ok(has(c.doc, SRV, c.id) && has(c.doc, WK, c.id), 'every caller of the database uses the cache')
  const q = applyPattern(kit, cat, { type: 'edge', from: SRV, to: DB }, 'queue')
  const w = q.doc.nodes.find((n) => n.component === 'worker' && n.id !== WK)
  assert.ok(has(q.doc, SRV, q.id) && has(q.doc, q.id, w.id) && has(q.doc, w.id, DB) && has(q.doc, SRV, DB))
  // the new worker reaches what the worker already there reaches (the judge plays every worker with one handler profile)
  for (const e of kit.edges.filter((x) => x.from === WK)) assert.ok(has(q.doc, w.id, e.to))
  assert.ok(applyPattern(kit, cat, { type: 'edge', from: LB, to: SRV }, 'queue').error, 'a pattern that does not fit is refused')
})

// Intent: assisted help must never turn a working baseline into a Design Error, on any judged problem, and must stay a canvas the server accepts
test('every assisted edit keeps the baseline judged without a Design Error (needs API_DIR)', { skip: skipNoApi }, async () => {
  const require = createRequire(path.join(API_DIR, 'backend/package.json'))
  const { loadComponents } = require(path.join(API_DIR, 'backend/services/componentStore.js'))
  const { judgeDesign } = require(path.join(API_DIR, 'backend/judge/core/index.js'))
  const { validateCanvas } = require(path.join(API_DIR, 'backend/models/Canvas.js'))
  const loaded = loadComponents(path.join(API_DIR, 'content/components.json'))
  const real = buildCatalog(loaded.data)
  const judges = path.join(API_DIR, 'content/judges')
  const slugs = readdirSync(path.join(API_DIR, 'content/problems')).filter((f) => f.endsWith('.json') && existsSync(path.join(judges, f)))
  const bad = []
  for (const f of slugs) {
    const j = JSON.parse(readFileSync(path.join(judges, f), 'utf8'))
    const base = wiredDoc(j, real)
    const of = (c) => (base.nodes.find((n) => n.component === c) || {}).id
    const [srv, db] = [of('server'), of('sql-database')]
    if (!srv || !db) continue
    const edits = {
      'copy server': applyPattern(base, real, { type: 'node', id: srv }, 'copy'),
      'copy database': applyPattern(base, real, { type: 'node', id: db }, 'copy'),
      'cache on database': applyPattern(base, real, { type: 'node', id: db }, 'cache'),
      'cache on arrow': applyPattern(base, real, { type: 'edge', from: srv, to: db }, 'cache'),
      'queue on arrow': applyPattern(base, real, { type: 'edge', from: srv, to: db }, 'queue'),
      'new server': addPart(base, real, 'server', { pos: [10, -12] }),
      'new cache': addPart(base, real, 'cache', { pos: [20, -12] }),
      'cache dropped on arrow': addPart(base, real, 'cache', { pos: [15, -6], edge: { from: srv, to: db } }),
    }
    for (const [name, r] of Object.entries(edits)) {
      if (r.error) {
        bad.push(`${f} ${name}: ${r.error}`)
        continue
      }
      const canvas = d.toSaveable(r.doc, real)
      const v = validateCanvas(canvas, loaded.lookup)
      if (v.error) bad.push(`${f} ${name}: refused (${v.error})`)
      const out = await judgeDesign(null, { judge: j, canvas, files: { language: 'python', files: {}, notes: {} }, mode: 'run', lookup: loaded.lookup })
      if (out.verdict === 'Design Error') bad.push(`${f} ${name}: ${out.message}`)
    }
  }
  assert.deepEqual(bad, [])
})
