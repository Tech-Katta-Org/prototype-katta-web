// canvas3d: the 3D canvas's pure rules (FRONTEND.md 5): the role-to-model table, labels, the run overlay, the camera maps and gestures, picking on the floor, undo and redo, and the Connect tool.
// No browser and no three.js: the engine is fed what these functions return, so a wrong model or a drifting camera fails here.
import test from 'node:test'
import assert from 'node:assert/strict'
import { buildCatalog } from '../../src/canvas/catalog.js'
import * as ops from '../../src/canvas/doc.js'
import * as sc from '../../src/canvas/scene3d.js'
import * as hist from '../../src/canvas/history.js'
import * as conn from '../../src/canvas/connect.js'
import { shortcutFor } from '../../src/problem/shortcuts.js'
import { thumbFor, THUMB_KINDS } from '../../src/world/thumbs.js'
import { KIND_PASTEL } from '../../src/world/palette.js'

// A catalog with one component of every role the table names, one service, and the settings that change a model.
const block = (id, role, props = []) => ({ id, title: id, category: 'x', provider: null, block: null, role, props })
const catalog = buildCatalog({
  categories: [{ id: 'x', title: 'X' }],
  providers: [{ id: 'aws', title: 'AWS' }],
  components: [
    block('client', 'source'), block('scheduler', 'source'), block('cdn', 'edge-cache'), block('load-balancer', 'proxy'), block('dns', 'proxy'),
    block('server', 'compute'), block('workflow', 'compute'), block('worker', 'compute'), block('function', 'compute'),
    block('cache', 'cache'), block('queue', 'queue'),
    block('sql-database', 'store', [{ key: 'replicas', default: 0 }]), block('object-storage', 'store'),
    block('event-stream', 'fanout', [{ key: 'partitions', default: 3 }]), block('pubsub', 'fanout'), block('data-pipeline', 'fanout'),
    block('notification', 'sink'),
    { id: 'aws.elasticache', title: 'Amazon ElastiCache', category: 'x', provider: 'aws', block: 'cache', props: [] },
  ],
})
const model = (component, props) => sc.modelOf({ component, props }, catalog)

// ---------- the table ----------

// why: this is the spec's table (5.2); a role drawn with the wrong model teaches the wrong picture
test('every role draws the model the spec table gives it', () => {
  const kinds = Object.fromEntries(['client', 'scheduler', 'cdn', 'load-balancer', 'dns', 'server', 'workflow', 'worker', 'function', 'cache', 'queue', 'object-storage', 'pubsub', 'data-pipeline', 'notification'].map((c) => [c, model(c).kind]))
  assert.deepEqual(kinds, {
    client: 'laptop', scheduler: 'server', cdn: 'globe', 'load-balancer': 'lb', dns: 'lb', server: 'server', workflow: 'server', worker: 'consumer', function: 'consumer',
    cache: 'cache', queue: 'queue', 'object-storage': 'db', pubsub: 'kafka', 'data-pipeline': 'small', notification: 'small',
  })
})

// why: a cloud service is drawn as its block (spec 5.2: AWS ElastiCache draws as a cache)
test('a cloud service draws as the block it fills', () => {
  assert.equal(model('aws.elasticache').kind, 'cache')
})

// why: "two discs when it has replicas"; and a retired or unknown component must still draw (a saved design outlives the catalog)
test('a database has two discs with replicas and one without; an unknown part is the small block', () => {
  assert.equal(model('sql-database').layers, 1)
  assert.equal(model('sql-database', { replicas: 2 }).layers, 2)
  assert.equal(model('retired-thing').kind, 'small')
})

// why: one log per partition, but a stream with 200 partitions must not become a wall; the default comes from the catalog when the part has no setting
test('an event stream has a log per partition, between 1 and 8', () => {
  assert.equal(model('event-stream').partitions, 3)
  assert.equal(model('event-stream', { partitions: 5 }).partitions, 5)
  assert.equal(model('event-stream', { partitions: 200 }).partitions, 8)
  assert.equal(model('event-stream', { partitions: 0 }).partitions, 3)
})

// why: the flat view and the thumbnails take their colour from the kind, so every kind the table can produce must have a pastel
test('every kind of the table has a pastel and a thumbnail slot', () => {
  for (const c of catalog.components) {
    const kind = model(c.id).kind
    assert.ok(KIND_PASTEL[kind], kind)
    assert.ok(kind in THUMB_KINDS, kind)
  }
})

// ---------- the scene ----------

const design = () => {
  let d = ops.emptyDoc()
  d = ops.addNode(d, 'client', [0, 0]).doc
  d = ops.addNode(d, 'server', [10, 0]).doc
  d = ops.addNode(d, 'server', [10, 6]).doc
  d = ops.connect(d, 'n1', 'n2').doc
  d = ops.connect(d, 'n1', 'n3').doc
  d = ops.addGroup(d, { kind: 'region', label: 'eu', pos: [10, 3], size: [20, 12] }).doc
  return d
}

// why: the engine's floor is the document's scaled by S3; positions, paths and group boxes must all use the same scale or arrows would miss their parts
test('toSystem scales parts, paths and boxes by the one constant', () => {
  const sys = sc.toSystem(design(), catalog)
  assert.equal(sys.parts.n2.x, 10 * sc.S3)
  assert.equal(sys.parts.n3.z, 6 * sc.S3)
  assert.deepEqual(sys.paths['n1>n2'], ['n1', 'n2'])
  assert.equal(sys.groups.g1.w, 20 * sc.S3)
  assert.equal(sys.groups.g1.label, 'region: eu')
})

// why: an edge to a part that is not there (a half-loaded document) must be skipped, not throw inside the draw loop
test('an edge with a missing end is not drawn', () => {
  const d = { ...design(), edges: [{ from: 'n1', to: 'ghost' }] }
  assert.deepEqual(sc.toSystem(d, catalog).paths, {})
})

// why: nested boxes are lifted a little each, so an inner zone is not hidden under its region
test('a nested group is drawn above its parent', () => {
  let d = ops.addGroup(ops.emptyDoc(), { kind: 'region', label: 'r', pos: [0, 0], size: [30, 20] }).doc
  d = ops.addGroup(d, { kind: 'zone', label: 'z', pos: [0, 0], size: [10, 10] }).doc
  d = ops.setGroupParent(d, 'g2', 'g1').doc
  const g = sc.toSystem(d, catalog).groups
  assert.equal(g.g1.depth, 0)
  assert.equal(g.g2.depth, 1)
})

// why: the spec says two copies of one service show as two models with one label "name x2"; a label the reader typed wins over the component's title
test('same-named parts share one label with a count', () => {
  let d = design()
  d = ops.setNodeLabel(d, 'n2', 'order_service').doc
  d = ops.setNodeLabel(d, 'n3', 'order_service').doc
  const labels = sc.toLabels(d, catalog, null)
  assert.equal(labels.n2[2], 'order_service ×2')
  assert.equal(labels.n3, undefined)
  assert.equal(labels.n1[2], 'client')
})

// why (K1): a Client whose role was chosen and that has no label shows the role's title in 3D labels and names, two Clients with two roles are two pills,
// and a label the reader typed still wins
test('a Client with a role is named after its role', () => {
  const roles = new Map([['customer_app', 'Customer app'], ['courier_app', 'Courier app']])
  let d = ops.addNode(ops.emptyDoc(), 'client', [0, 0]).doc
  d = ops.addNode(d, 'client', [0, 6]).doc
  d = ops.setNodeApp(d, 'n1', 'customer_app').doc
  d = ops.setNodeApp(d, 'n2', 'courier_app').doc
  const labels = sc.toLabels(d, catalog, null, null, roles)
  assert.equal(labels.n1[2], 'Customer app')
  assert.equal(labels.n2[2], 'Courier app')
  assert.equal(sc.toSystem(d, catalog, roles).parts.n1.name, 'Customer app')
  assert.equal(sc.titleOf(ops.setNodeLabel(d, 'n1', 'Phones').doc.nodes[0], catalog, roles), 'Phones')
  assert.equal(sc.toLabels(d, catalog, null).n1[2], 'client ×2', 'without the roles it is as before')
})

// why: the 3D pill carries the "Code left" tag (#143) as a fourth entry, only when true, and a merged "×2" pill shows it if any copy still has code to write
test('labels mark parts whose code is still to write', () => {
  let d = design()
  d = ops.setNodeLabel(d, 'n2', 'order_service').doc
  d = ops.setNodeLabel(d, 'n3', 'order_service').doc
  const labels = sc.toLabels(d, catalog, null, new Set(['n3']))
  assert.equal(labels.n2[3], true)
  assert.equal(labels.n1.length, 3)
  assert.equal(sc.toLabels(d, catalog, null).n2.length, 3)
})

// why: after a Run the part that failed is coral, a busy one amber, a healthy one green (spec 5.5); the arrow into it takes its colour
test('a run result colours parts and the arrows into them', () => {
  const run = { nodes: { n1: { status: 'ok', utilisation: 0.2 }, n2: { status: 'overloaded', utilisation: 1.4 }, n3: { status: 'hot', utilisation: 0.9 } } }
  const st = sc.toStates(design(), run)
  assert.deepEqual(st.parts, { n1: 'ok', n2: 'alert', n3: 'warn' })
  assert.equal(st.paths.n2, 'alert')
  const labels = sc.toLabels(design(), catalog, run)
  assert.deepEqual([labels.n2[0], labels.n2[1]], ['140%', 'alert'])
  assert.deepEqual(sc.toStates(design(), null), { parts: {}, paths: {} })
})

// why: an undo can remove the selected part; the settings panel must not go on editing something that is not there
test('a selection is valid only while the document holds it', () => {
  const d = design()
  assert.equal(sc.selectionExists(d, { type: 'node', id: 'n1' }), true)
  assert.equal(sc.selectionExists(d, { type: 'node', id: 'zzz' }), false)
  assert.equal(sc.selectionExists(d, { type: 'edge', from: 'n1', to: 'n2' }), true)
  assert.equal(sc.selectionExists(d, { type: 'edge', from: 'n2', to: 'n1' }), false)
  assert.equal(sc.selectionExists(d, null), true)
  assert.deepEqual(sc.toSelected({ type: 'edge', from: 'n1', to: 'n2' }), { parts: [], paths: ['n1>n2'], groups: [] })
})

// ---------- the camera ----------

// why: the document keeps one camera for both views; a round trip through the engine's camera must give the document back its own numbers, or every switch would drift the view
test('the camera maps to the engine and back without drift', () => {
  const view = { target: [12, 0, -8], dist: 40, yaw: 50, pitch: 40 }
  const cam = sc.cameraFromView(view)
  assert.deepEqual(sc.viewFromCamera(cam, view), view)
})

// why: a canvas saved by the 2D editor has pitch 90 (straight down); 3D must open it at its own angle, not look at the floor from above
test('a flat (2D) view opens in 3D at the default angle', () => {
  const cam = sc.cameraFromView({ target: [0, 0, 0], dist: 30, yaw: 0, pitch: 90 })
  assert.equal(cam.az, sc.DEFAULT_ANGLE.az)
  assert.equal(cam.el, sc.DEFAULT_ANGLE.el)
  assert.equal(sc.cameraFromView(undefined), null)
})

// why: the tilt may not reach the floor's edge or straight down, where orbiting flips
test('orbit tilts within limits and turns freely', () => {
  const cam = { t: [0, 0], dist: 20, az: 30, el: 30 }
  assert.equal(sc.orbitCamera(cam, 0, 10000).el, sc.EL_MAX)
  assert.equal(sc.orbitCamera(cam, 0, -10000).el, sc.EL_MIN)
  assert.ok(sc.orbitCamera(cam, 100, 0).az < 30)
})

// why: zoom must stay within the distances the server accepts (4 to 1000 document units)
test('zoom is clamped to what the document can store', () => {
  const cam = { t: [0, 0], dist: 20, az: 0, el: 40 }
  assert.ok(sc.zoomCamera(cam, 1e-6).dist >= 4 * sc.S3 - 1e-9)
  assert.ok(sc.zoomCamera(cam, 1e6).dist <= 1000 * sc.S3 + 1e-9)
})

// why: dragging the floor must make it follow the pointer: with the camera looking along -z (az 0), dragging right moves the target left, and dragging down moves it away from the camera
test('panning moves the target against the drag', () => {
  const cam = { t: [0, 0], dist: 20, az: 0, el: 90 }
  const out = sc.panCamera(cam, 100, 0, { w: 1000, h: 800 })
  assert.ok(out.t[0] < 0 && Math.abs(out.t[1]) < 1e-9)
  const down = sc.panCamera(cam, 0, 100, { w: 1000, h: 800 })
  assert.ok(down.t[1] < 0)
  // a farther camera covers more floor per pixel
  assert.ok(sc.unitsPerPixel({ ...cam, dist: 40 }, { w: 1000, h: 800 }) > sc.unitsPerPixel(cam, { w: 1000, h: 800 }))
})

// why: after an orbit the "up" of the screen is a different floor direction; the pan must follow the yaw or it would slide sideways
test('panning follows the yaw', () => {
  const cam = { t: [0, 0], dist: 20, az: 90, el: 90 }
  const down = sc.panCamera(cam, 0, 100, { w: 1000, h: 800 })
  assert.ok(down.t[0] < 0 && Math.abs(down.t[1]) < 1e-9)
})

// ---------- picking on the floor ----------

// why: a press on a box's header selects the box, but a press inside it below the header must stay the floor (so parts inside it can be picked and the floor can pan)
test('only a box\'s header band picks the box', () => {
  const d = design()
  assert.equal(sc.groupHeaderAt(d, 10, -2.5).id, 'g1')
  assert.equal(sc.groupHeaderAt(d, 10, 3), null)
  assert.equal(sc.groupHeaderAt(d, 40, -2.5), null)
})

// why: the 3D arrows are the engine's elbows (along x, then along z), so that is the shape a press must be tested against
test('an arrow is picked along its elbow, not its straight line', () => {
  const d = design() // n1 (0,0) -> n3 (10,6): the elbow runs along z=0 to x=10, then along x=10 to z=6
  assert.equal(sc.edgeAt(d, 5, 0.2).from, 'n1') // both arrows of n1 share the first stretch along z=0
  assert.equal(sc.edgeAt(d, 10, 4)?.to, 'n3')
  assert.equal(sc.edgeAt(d, 5, 4), null) // the straight line from n1 to n3 passes near here, the elbow does not
})

// why: a drop lands on the document's grid: the engine's floor point is divided by the scale and snapped to a whole unit like every edit
test('a floor point becomes a snapped document position', () => {
  assert.deepEqual(sc.toDocXZ(6.2, -3.1, ops.snap), [10, -5])
})

// ---------- undo and redo ----------

const withNode = (d, id) => ops.addNode(d, id, [0, 0]).doc

// why: the spec's undo (5.4): step back through edits, and forward again; a new edit ends the redo line like every editor
test('undo and redo walk the history; a new edit clears redo', () => {
  const a = ops.emptyDoc()
  const b = withNode(a, 'client')
  const c = withNode(b, 'server')
  let h = hist.record(hist.record(hist.emptyHistory(), a), b)
  const u1 = hist.undo(h, c)
  assert.equal(u1.doc.nodes, b.nodes)
  const u2 = hist.undo(u1.history, u1.doc)
  assert.equal(u2.doc.nodes, a.nodes)
  assert.equal(hist.undo(u2.history, u2.doc), null)
  const r1 = hist.redo(u2.history, u2.doc)
  assert.equal(r1.doc.nodes, b.nodes)
  h = hist.record(r1.history, r1.doc)
  assert.equal(h.future.length, 0)
  assert.equal(hist.redo(h, c), null)
})

// why: the spec caps the history at 100 steps; the oldest falls off so a long session stays small
test('the history keeps at most 100 steps', () => {
  let h = hist.emptyHistory()
  for (let i = 0; i < 150; i += 1) h = hist.record(h, { ...ops.emptyDoc(), i })
  assert.equal(h.past.length, hist.LIMIT)
  assert.equal(h.past[0].i, 50)
})

// why: moving the camera is not an edit; if it were, undo would first undo the panning and the reader would think it was broken
test('only a change to parts, arrows or boxes is an edit', () => {
  const a = withNode(ops.emptyDoc(), 'client')
  assert.equal(hist.isEdit(a, ops.setView(a, { target: [1, 0, 1], dist: 30, yaw: 0, pitch: 90 }).doc), false)
  assert.equal(hist.isEdit(a, withNode(a, 'server')), true)
})

// why: stepping back must never move the camera the reader is looking through
test('undo keeps the camera the reader has now', () => {
  const a = withNode(ops.emptyDoc(), 'client')
  const before = { ...a, view: { target: [0, 0, 0], dist: 30, yaw: 0, pitch: 90 } }
  const now = { ...withNode(a, 'server'), view: { target: [9, 0, 9], dist: 12, yaw: 5, pitch: 40 } }
  const r = hist.undo(hist.record(hist.emptyHistory(), before), now)
  assert.deepEqual(r.doc.view, now.view)
  assert.equal(r.doc.nodes, a.nodes)
  // and a document that had no camera comes back without one
  const bare = hist.undo(hist.record(hist.emptyHistory(), a), withNode(a, 'server'))
  assert.equal('view' in bare.doc, false)
})

// ---------- the keys ----------

// why: Z undoes, Shift + Z redoes (spec 5.4), Ctrl + Y is Windows' redo, and the older shortcuts must keep ignoring Shift
test('Ctrl/Cmd + Z, Shift + Z and Y map to undo and redo', () => {
  assert.equal(shortcutFor({ key: 'z', ctrlKey: true }), 'undo')
  assert.equal(shortcutFor({ key: 'Z', metaKey: true, shiftKey: true }), 'redo')
  assert.equal(shortcutFor({ key: 'y', ctrlKey: true }), 'redo')
  assert.equal(shortcutFor({ key: 'z', ctrlKey: true, altKey: true }), null)
  assert.equal(shortcutFor({ key: 's', ctrlKey: true, shiftKey: true }), null)
})

// ---------- the Connect tool ----------

// why: two presses make an arrow; the same part twice cancels (no arrow to itself); the tool starts idle
test('the connect tool: press a part, then another', () => {
  let r = conn.press(conn.idle(), 'a')
  assert.deepEqual(r, { state: { from: 'a' }, connect: null })
  r = conn.press(r.state, 'a')
  assert.deepEqual(r, { state: { from: null }, connect: null })
  r = conn.press(conn.press(conn.idle(), 'a').state, 'b')
  assert.deepEqual(r, { state: { from: null }, connect: ['a', 'b'] })
})

// ---------- thumbnails ----------

// why: the sidebar shows a flat swatch until a thumbnail has been rendered, so an unrendered kind must read as "not yet", not throw
test('a thumbnail that was never rendered is undefined', () => {
  assert.equal(thumbFor('server', 'light'), undefined)
  assert.equal(thumbFor('server', 'no-such-theme'), undefined)
})
