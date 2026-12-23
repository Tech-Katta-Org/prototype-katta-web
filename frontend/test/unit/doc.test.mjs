import test from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import path from 'node:path'
import * as d from '../../src/canvas/doc.js'
import { buildCatalog } from '../../src/canvas/catalog.js'
import { API_DIR, fixtureCatalog as cat, skipNoApi } from '../helpers.mjs'

// a small design built only through the operations, so the tests read like what the editor does
const sample = () => {
  let doc = d.emptyDoc()
  doc = d.addNode(doc, 'client', [0, 0]).doc
  doc = d.addNode(doc, 'aws.elasticache', [10.4, 3.6]).doc
  return doc
}

test('addNode snaps to whole units, keeps y at 0 and makes unique ids', () => {
  const r = d.addNode(d.emptyDoc(), 'client', [3.6, -2.4])
  assert.deepEqual(r.doc.nodes[0].pos, [4, 0, -2])
  assert.equal(r.id, 'n1')
  assert.equal(d.addNode(r.doc, 'client', [0, 0]).id, 'n2')
})

// Intent: the sidebar's + button has no drop point, so every press must land on a free cell: parts added one after another never stack, the first goes where the
// camera looks, and a full ring of parts pushes the next one outward instead of onto a neighbour. (A browser pass found no way to add a part from the keyboard.)
test('freeSpot gives each part added without a pointer its own cell, nearest the camera first', () => {
  let doc = d.emptyDoc()
  assert.deepEqual(d.freeSpot(doc, [0, 0]), [0, 0], 'an empty canvas starts at the camera')
  const seen = new Set()
  for (let i = 0; i < 30; i += 1) {
    const [x, z] = d.freeSpot(doc, [0, 0])
    const clash = doc.nodes.some((n) => Math.abs(n.pos[0] - x) < 6 && Math.abs(n.pos[2] - z) < 3)
    assert.equal(clash, false, `part ${i} at ${x},${z} overlaps another`)
    seen.add(`${x},${z}`)
    doc = d.addNode(doc, 'client', [x, z]).doc
  }
  assert.equal(seen.size, 30)
  // the same canvas and camera always give the same answer
  assert.deepEqual(d.freeSpot(doc, [0, 0]), d.freeSpot(doc, [0, 0]))
  // away from the origin it follows the camera
  assert.deepEqual(d.freeSpot(d.emptyDoc(), [40, 25]), [40, 25])
})

// Why (first-user test): a part added from the list landed on an arrow and read as wired into it
test('freeSpot keeps a new part off the arrows, straight or bent', () => {
  const nodes = [{ id: 'n1', component: 'client', pos: [-16, 0, 0] }, { id: 'n2', component: 'client', pos: [16, 0, 10] }]
  const doc = { ...d.emptyDoc(), nodes, edges: [{ from: 'n1', to: 'n2' }] }
  // (0, 5) is on the straight line, (0, 0) on the bent one; neither is on a part
  for (const around of [[0, 5], [0, 0]]) assert.notDeepEqual(d.freeSpot(doc, around), around)
  assert.deepEqual(d.freeSpot({ ...doc, edges: [] }, [0, 5]), [0, 5])
})

test('freeSpot falls back to the camera when no cell is free, so a packed canvas still answers', () => {
  let doc = d.emptyDoc()
  const nodes = []
  for (let i = -9; i <= 9; i += 1) for (let j = -9; j <= 9; j += 1) nodes.push({ id: `n${nodes.length + 1}`, component: 'client', pos: [i * 8, 0, j * 5] })
  doc = { ...doc, nodes }
  assert.deepEqual(d.freeSpot(doc, [0, 0]), [0, 0])
})

test('ids are shared by nodes and groups and never reused while taken', () => {
  let doc = { ...d.emptyDoc(), groups: [{ id: 'n1', kind: 'group', pos: [0, 0, 0], size: [5, 5] }] }
  assert.equal(d.nextId(doc, 'n'), 'n2')
  doc = d.addNode(doc, 'client', [0, 0]).doc
  assert.equal(doc.nodes[0].id, 'n2')
  assert.ok(d.ID_REGEX.test(d.nextId(doc, 'g')))
})

test('positions are clamped to the range the server accepts', () => {
  const r = d.addNode(d.emptyDoc(), 'client', [99999, -99999])
  assert.deepEqual(r.doc.nodes[0].pos, [10000, 0, -10000])
})

test('limits: 200 parts, 50 groups, 400 arrows refuse with a message and return the same doc', () => {
  let doc = d.emptyDoc()
  for (let i = 0; i < 200; i += 1) doc = d.addNode(doc, 'client', [i, 0]).doc
  const over = d.addNode(doc, 'client', [0, 0])
  assert.match(over.error, /at most 200/)
  assert.equal(over.doc, doc)
  let g = d.emptyDoc()
  for (let i = 0; i < 50; i += 1) g = d.addGroup(g, {}).doc
  assert.match(d.addGroup(g, {}).error, /at most 50/)
  // 400 arrows: 21 parts give 21*20 = 420 ordered pairs
  let e = d.emptyDoc()
  for (let i = 0; i < 21; i += 1) e = d.addNode(e, 'client', [i, 0]).doc
  let n = 0
  for (const a of e.nodes) for (const b of e.nodes) {
    if (a === b) continue
    const r = d.connect(e, a.id, b.id)
    if (!r.error) { e = r.doc; n += 1 }
  }
  assert.equal(n, 400)
  assert.equal(e.edges.length, 400)
})

test('connect refuses a self-loop, a duplicate and a missing end, but allows the reverse arrow', () => {
  const doc = sample()
  assert.match(d.connect(doc, 'n1', 'n1').error, /itself/)
  assert.match(d.connect(doc, 'n1', 'zz').error, /Both ends/)
  const one = d.connect(doc, 'n1', 'n2')
  assert.equal(one.doc.edges.length, 1)
  assert.match(d.connect(one.doc, 'n1', 'n2').error, /already/)
  assert.equal(d.connect(one.doc, 'n2', 'n1').doc.edges.length, 2)
})

test('moveNode snaps and leaves other arrays untouched (camera moves do not look like design changes)', () => {
  const doc = sample()
  const moved = d.moveNode(doc, 'n1', [5.5, 7.2]).doc
  assert.deepEqual(moved.nodes[0].pos, [6, 0, 7])
  assert.equal(moved.groups, doc.groups)
  assert.equal(moved.edges, doc.edges)
  assert.equal(d.setView(doc, { target: [1, 0, 1], dist: 20, yaw: 0, pitch: 90 }).doc.nodes, doc.nodes)
})

test('deleting a node drops its arrows (both directions)', () => {
  let doc = sample()
  doc = d.connect(doc, 'n1', 'n2').doc
  doc = d.connect(doc, 'n2', 'n1').doc
  doc = d.addNode(doc, 'client', [0, 5]).doc
  doc = d.connect(doc, 'n3', 'n2').doc
  const out = d.removeNode(doc, 'n1').doc
  assert.deepEqual(out.edges, [{ from: 'n3', to: 'n2' }])
  assert.equal(out.nodes.length, 2)
})

test('deleting a group clears the parent of its children and keeps them', () => {
  let doc = sample()
  const g = d.addGroup(doc, { kind: 'region', label: 'R', pos: [0, 0], size: [30, 20] })
  doc = d.setNodeParent(g.doc, 'n1', g.id).doc
  const inner = d.addGroup(doc, { kind: 'zone', size: [10, 10] })
  doc = d.setGroupParent(inner.doc, inner.id, g.id).doc
  const out = d.removeGroup(doc, g.id).doc
  assert.equal(out.nodes.length, 2)
  assert.equal(out.groups.length, 1)
  assert.equal(out.nodes[0].parent, undefined)
  assert.equal(out.groups[0].parent, undefined)
})

test('moving a group carries its nodes and sub-groups', () => {
  let doc = sample()
  const g = d.addGroup(doc, { size: [30, 20], pos: [0, 0] })
  const h = d.addGroup(g.doc, { size: [5, 5], pos: [1, 1] })
  doc = d.setGroupParent(h.doc, h.id, g.id).doc
  doc = d.setNodeParent(doc, 'n1', h.id).doc
  const moved = d.moveGroup(doc, g.id, [10, 4]).doc
  assert.deepEqual(moved.groups.find((x) => x.id === g.id).pos, [10, 0, 4])
  assert.deepEqual(moved.groups.find((x) => x.id === h.id).pos, [11, 0, 5])
  assert.deepEqual(moved.nodes[0].pos, [10, 0, 4])
  // a node outside the group stays
  assert.deepEqual(moved.nodes[1].pos, doc.nodes[1].pos)
})

test('group parents: no loops, no self, at most 4 deep', () => {
  let doc = d.emptyDoc()
  const ids = []
  for (let i = 0; i < 5; i += 1) {
    const r = d.addGroup(doc, {})
    doc = r.doc
    ids.push(r.id)
  }
  for (let i = 1; i < 4; i += 1) doc = d.setGroupParent(doc, ids[i], ids[i - 1]).doc
  // g1 > g2 > g3 > g4 is four deep, so a fifth level is refused
  assert.match(d.setGroupParent(doc, ids[4], ids[3]).error, /at most 4/)
  assert.match(d.setGroupParent(doc, ids[0], ids[3]).error, /inside itself/)
  assert.match(d.setGroupParent(doc, ids[0], ids[0]).error, /inside itself/)
  // a subtree counts as a whole: g2 > g3 > g4 under the top-level g5 is exactly four deep, so it is allowed...
  const moved = d.setGroupParent(doc, ids[1], ids[4])
  assert.equal(moved.error, undefined)
  // ...and one level more is not
  assert.match(d.setGroupParent(d.addGroup(moved.doc, {}).doc, 'g6', ids[3]).error, /at most 4/)
})

test('settings: stored only when different from the default, coerced and clamped', () => {
  const def = cat.propsOf('client')[0] // rps, int, 1..1000000, default 1000
  let doc = sample()
  doc = d.setNodeProp(doc, 'n1', def, 5000).doc
  assert.deepEqual(doc.nodes[0].props, { rps: 5000 })
  doc = d.setNodeProp(doc, 'n1', def, 1000).doc
  assert.equal(doc.nodes[0].props, undefined)
  assert.deepEqual(d.setNodeProp(doc, 'n1', def, 12.7).doc.nodes[0].props, { rps: 13 })
  assert.deepEqual(d.setNodeProp(doc, 'n1', def, 99999999).doc.nodes[0].props, { rps: 1000000 })
  assert.equal(d.setNodeProp(doc, 'n1', def, 'abc').doc, doc)
  const ratio = cat.propsOf('client')[1]
  assert.deepEqual(d.setNodeProp(doc, 'n1', ratio, 0.123456).doc.nodes[0].props, { readRatio: 0.12 })
  const flag = cat.propsOf('aws.elasticache')[0]
  assert.deepEqual(d.setNodeProp(doc, 'n2', flag, true).doc.nodes[1].props, { autoscale: true })
})

test('a service uses its block settings', () => {
  assert.deepEqual(cat.propsOf('aws.elasticache').map((p) => p.key), ['autoscale', 'instances'])
  assert.deepEqual(cat.propsOf('nope'), [])
})

test('labels are cut to length and empty means none', () => {
  let doc = sample()
  doc = d.setNodeLabel(doc, 'n1', 'x'.repeat(100)).doc
  assert.equal(doc.nodes[0].label.length, 60)
  doc = d.setNodeLabel(doc, 'n1', '').doc
  assert.equal('label' in doc.nodes[0], false)
  doc = d.connect(doc, 'n1', 'n2').doc
  doc = d.setEdgeLabel(doc, 'n1', 'n2', 'y'.repeat(100)).doc
  assert.equal(doc.edges[0].label.length, 40)
})

test('group edits: kind, size, label', () => {
  const g = d.addGroup(d.emptyDoc(), { kind: 'bogus', size: [0, 99999], label: 'L' })
  assert.equal(g.doc.groups[0].kind, 'group')
  assert.deepEqual(g.doc.groups[0].size, [1, 10000])
  assert.equal(d.setGroupKind(g.doc, g.id, 'subnet').doc.groups[0].kind, 'subnet')
  assert.equal(d.setGroupKind(g.doc, g.id, 'nope').doc, g.doc)
  assert.deepEqual(d.setGroupSize(g.doc, g.id, [7.4, 8]).doc.groups[0].size, [7, 8])
})

test('toSaveable: exact format 1, key order, no extra fields, dangling references dropped', () => {
  const doc = {
    v: 1,
    extra: 1,
    nodes: [
      { id: 'n1', component: 'client', pos: [1.4, 9, 2.6], label: 'Web', parent: 'gone', props: { rps: 1000, readRatio: 0.5, bogus: 3 }, junk: true },
      { id: 'n2', component: 'unknown-component', pos: [0, 0, 0] },
      { id: 'bad id', component: 'client', pos: [0, 0, 0] },
      { id: 'n1', component: 'client', pos: [0, 0, 0] },
    ],
    groups: [{ id: 'g1', kind: 'zone', pos: [0, 0, 0], size: [5, 5], parent: 'g1' }],
    edges: [{ from: 'n1', to: 'n1' }, { from: 'n1', to: 'n2' }, { from: 'n1', to: 'n9' }],
    view: { target: [1.234, 0, 5.678], dist: 12.3456, yaw: 0, pitch: 90 },
  }
  const out = d.toSaveable(doc, cat)
  assert.deepEqual(Object.keys(out), ['v', 'nodes', 'groups', 'edges', 'view'])
  assert.deepEqual(out.nodes, [{ id: 'n1', component: 'client', pos: [1, 9, 3], label: 'Web', props: { readRatio: 0.5 } }])
  assert.deepEqual(out.groups, [{ id: 'g1', kind: 'zone', pos: [0, 0, 0], size: [5, 5] }])
  assert.deepEqual(out.edges, [])
  assert.deepEqual(out.view, { target: [1.23, 0, 5.68], dist: 12.35, yaw: 0, pitch: 90 })
})

// A catalog with the two blocks that may have a Serves list and two that may not, plus a cloud service that fills a server (the real list has the same shapes)
const servesCat = buildCatalog({
  categories: [{ id: 'x', title: 'X' }],
  providers: [{ id: 'aws', title: 'AWS' }],
  components: [
    { id: 'client', title: 'Client', category: 'x', provider: null, block: null, role: 'source', props: [] },
    { id: 'server', title: 'Server', category: 'x', provider: null, block: null, role: 'compute', props: [] },
    { id: 'function', title: 'Function', category: 'x', provider: null, block: null, role: 'compute', props: [] },
    { id: 'worker', title: 'Worker', category: 'x', provider: null, block: null, role: 'compute', props: [] },
    { id: 'sql-database', title: 'SQL database', category: 'x', provider: null, block: null, role: 'store', props: [] },
    { id: 'aws.ec2', title: 'EC2', category: 'x', provider: 'aws', block: 'server', props: undefined },
  ],
})
const servesDoc = () => ({
  v: 1,
  nodes: ['server', 'function', 'worker', 'sql-database', 'client', 'aws.ec2'].map((component, i) => ({ id: `n${i + 1}`, component, pos: [i, 0, 0] })),
  groups: [],
  edges: [],
})

// Intent: a Serves list is set on one node and read back unchanged, the other nodes stay the very same objects, and null puts the part back on the starting list (no key)
test('setNodeServes sets, replaces and clears the list of one part', () => {
  const doc = servesDoc()
  const a = d.setNodeServes(doc, 'n1', ['GET /a', 'POST /b']).doc
  assert.deepEqual(a.nodes[0].serves, ['GET /a', 'POST /b'])
  assert.equal(a.nodes[1], doc.nodes[1], 'a part that was not edited is the same object')
  assert.notEqual(a.nodes, doc.nodes, 'the history sees an edit')
  assert.equal(doc.nodes[0].serves, undefined, 'the old document is not touched')
  const input = ['GET /a']
  assert.notEqual(d.setNodeServes(doc, 'n1', input).doc.nodes[0].serves, input, 'the node holds its own copy of the list')
  assert.deepEqual(d.setNodeServes(a, 'n1', ['GET /a']).doc.nodes[0].serves, ['GET /a'])
  const cleared = d.setNodeServes(a, 'n1', null).doc.nodes[0]
  assert.equal(Object.hasOwn(cleared, 'serves'), false, 'cleared means the key is gone, not null')
})

// Intent: "serves nothing" is an answer of its own, so an empty list is stored, and a list that is not a list of text is refused with a sentence and the same document
test('setNodeServes keeps an empty list and refuses a bad one', () => {
  const doc = servesDoc()
  assert.deepEqual(d.setNodeServes(doc, 'n1', []).doc.nodes[0].serves, [])
  for (const bad of ['GET /a', undefined, {}, [1], ['GET /a', null]]) {
    const r = d.setNodeServes(doc, 'n1', bad)
    assert.equal(r.doc, doc, JSON.stringify(bad))
    assert.match(r.error, /list of endpoints/)
  }
  assert.equal(d.setNodeServes(doc, 'nope', ['GET /a']).doc.nodes.some((n) => n.serves), false, 'an unknown id changes nothing')
})

// Intent: the saved form keeps a list only on a server or function (the server refuses it elsewhere), including a cloud service that fills one
test('toSaveable keeps serves on a server or function and drops it everywhere else', () => {
  let doc = servesDoc()
  for (const n of doc.nodes) doc = d.setNodeServes(doc, n.id, ['GET /a']).doc
  const out = d.toSaveable(doc, servesCat)
  assert.deepEqual(out.nodes.map((n) => [n.component, n.serves]), [['server', ['GET /a']], ['function', ['GET /a']], ['worker', undefined], ['sql-database', undefined], ['client', undefined], ['aws.ec2', ['GET /a']]])
  assert.deepEqual(Object.keys(out.nodes[0]), ['id', 'component', 'pos', 'serves'], 'last, in the server\'s key order')
})

// Intent: a stale or hand-edited list loses only its bad entries: wrong shape, too long, repeated, and past the 32 the server accepts; an empty list stays empty
test('toSaveable cleans a Serves list: valid keys only, distinct, at most 32, empty kept', () => {
  const doc = servesDoc()
  const save = (serves) => d.toSaveable({ ...doc, nodes: [{ ...doc.nodes[0], serves }] }, servesCat).nodes[0].serves
  assert.deepEqual(save(['GET /a', 'GET /a', 'get /b', 'GET a', 'TRACE /x', 'POST /ok_1/{id}-x.y', 5, null, '', 'DELETE /']), ['GET /a', 'POST /ok_1/{id}-x.y', 'DELETE /'])
  assert.deepEqual(save([]), [], 'an empty list is kept: it means "serves nothing", not "unset"')
  assert.equal(save(undefined), undefined)
  assert.equal(save('GET /a'), undefined, 'not a list: dropped')
  const many = Array.from({ length: 40 }, (_, i) => `GET /r${i}`)
  assert.deepEqual(save(many), many.slice(0, d.SERVES_MAX))
  assert.equal(d.SERVES_MAX, 32)
  const long = `GET /${'a'.repeat(d.SERVES_KEY_MAX)}`
  assert.deepEqual(save([long, `GET /${'a'.repeat(d.SERVES_KEY_MAX - 5)}`]), [`GET /${'a'.repeat(d.SERVES_KEY_MAX - 5)}`], 'a key over 120 characters is dropped')
  // saving what came back changes nothing, as for every other field
  const once = d.toSaveable({ ...doc, nodes: [{ ...doc.nodes[0], serves: ['GET /a', 'GET /a'] }] }, servesCat)
  assert.equal(JSON.stringify(d.toSaveable(once, servesCat)), JSON.stringify(once))
})

test('toSaveable output is stable: saving what came back changes nothing', () => {
  const doc = d.setNodeProp(sample(), 'n1', cat.propsOf('client')[0], 4000).doc
  const once = d.toSaveable(doc, cat)
  assert.equal(JSON.stringify(d.toSaveable(once, cat)), JSON.stringify(once))
  assert.equal(d.fingerprint(doc, cat), JSON.stringify(once))
})

test('normalise turns anything unreadable into an empty canvas', () => {
  for (const bad of [null, 5, 'x', { v: 2 }, []]) assert.deepEqual(d.normalise(bad), d.emptyDoc())
  assert.deepEqual(d.normalise({ v: 1, nodes: 'no' }).nodes, [])
})

test('toSaveable passes the real backend validator and is its canonical text (needs API_DIR)', { skip: skipNoApi }, async () => {
  const require = createRequire(path.join(API_DIR, 'backend/package.json'))
  const { validateCanvas } = require(path.join(API_DIR, 'backend/models/Canvas.js'))
  const { loadComponents } = require(path.join(API_DIR, 'backend/services/componentStore.js'))
  const loaded = loadComponents(path.join(API_DIR, 'content/components.json'))
  const real = buildCatalog(loaded.data)

  // every component placed once, each with every setting moved off its default, so props pruning is exercised for all kinds
  let doc = d.emptyDoc()
  const usable = real.components.filter((c) => !c.retired).slice(0, 190)
  usable.forEach((c, i) => {
    doc = d.addNode(doc, c.id, [(i % 20) * 7 - 70, Math.floor(i / 20) * 4]).doc
    for (const def of real.propsOf(c.id)) {
      const off = def.kind === 'bool' ? !def.default : def.kind === 'int' ? Math.min(def.max, def.default + 1) : Math.min(def.max, def.default + 0.123)
      doc = d.setNodeProp(doc, `n${i + 1}`, def, off).doc
    }
  })
  // a Serves list on every part: the saved form keeps it on servers and functions only, and the server's validator must accept exactly that (and the canonical text below must match)
  for (const n of doc.nodes) doc = d.setNodeServes(doc, n.id, ['GET /a', 'POST /items/{id}']).doc
  const r1 = d.addGroup(doc, { kind: 'region', label: 'Mumbai', pos: [0, 0], size: [200, 100] })
  const r2 = d.addGroup(r1.doc, { kind: 'zone', size: [50, 40], pos: [-10, 4] })
  doc = d.setGroupParent(r2.doc, r2.id, r1.id).doc
  doc = d.setNodeParent(doc, 'n3', r2.id).doc
  doc = d.connect(doc, 'n1', 'n2').doc
  doc = d.connect(doc, 'n2', 'n1').doc
  doc = d.setEdgeLabel(doc, 'n1', 'n2', 'reads').doc
  doc = d.setView(doc, { target: [1.234, 0, -5.678], dist: 41.987, yaw: 12.3456, pitch: 33 }).doc

  const saveable = d.toSaveable(doc, real)
  const res = validateCanvas(saveable, loaded.lookup)
  assert.equal(res.error, undefined)
  // the server's canonical text equals ours, so a saved canvas is never "changed" by coming back
  assert.equal(JSON.stringify(res.doc), JSON.stringify(saveable))
  assert.ok(d.saveableBytes(saveable) <= d.LIMITS.bytes)

  // junk the editor can never produce but a stale draft might still hold is cleaned into something the server accepts
  const messy = { v: 1, nodes: [...doc.nodes, { id: 'zz', component: 'client', pos: [1e9, 1, -1e9], props: { rps: 'x' } }], groups: doc.groups, edges: [...doc.edges, { from: 'zz', to: 'zz' }, { from: 'n1', to: 'n2' }] }
  assert.equal(validateCanvas(d.toSaveable(messy, real), loaded.lookup).error, undefined)
})
