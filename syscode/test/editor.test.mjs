import test from 'node:test'
import assert from 'node:assert/strict'
import { register } from 'node:module'
import { addNode, connect, toSaveable } from '../../frontend/src/canvas/doc.js'

// the sources import renovate through the alias Vite resolves, so Node is told the same
register(`data:text/javascript,export const resolve=(s,c,n)=>n(s.startsWith('@renovate/')?new URL(s.slice(10),'${new URL('../../frontend/src/', import.meta.url)}').href:s,c)`)
const { createEditor, partRef, SAVE_AFTER_MS } = await import('../src/canvas/editor.js')
const { moveTo, remove, addAt, clearDrawing, duplicate } = await import('../src/canvas/actions.js')
const { beginPress } = await import('../src/canvas/press.js')
const { boxAt, addZone, setZone, copyToZone, moveZone, settleZones, resizeZone, zoneHit, arrowAt } = await import('../src/canvas/zones.js')
const { catalog } = await import('../src/canvas/catalog.js')
const { startingDoc, opened } = await import('../src/canvas/start.js')

const callers = [{ id: 'app', name: 'App' }]
const fresh = { doc: null, version: 0, updatedAt: null }

// Why hand-run timers: the 600 ms wait is checked without waiting
function setup({ workspace = fresh, save } = {}) {
  const saves = []
  let due = null
  const timers = { setTimeout: (fn, ms) => ((due = { fn, ms }), 1), clearTimeout: () => (due = null) }
  const editor = createEditor({
    workspace,
    catalog,
    callers,
    timers,
    save: save ?? (async (canvas, version) => (saves.push({ canvas, version }), { version: version + 1 })),
  })
  const run = async () => {
    const next = due
    due = null
    await next?.fn()
  }
  return { editor, saves, run, due: () => due }
}
const add = (editor) => editor.commit((doc) => addNode(doc, 'server', [10, 0]))

// Why: the decided start, and a mere visit must leave storage alone
test('an untouched problem starts with one client per caller and writes nothing', async () => {
  const { editor, saves, due } = setup()
  assert.deepEqual(editor.getState().doc.nodes.map((n) => [n.component, n.app]), [['client', 'app']])
  editor.select('n1')
  await editor.flush()
  assert.deepEqual([saves.length, due(), editor.getState().status], [0, null, 'saved'])
})

// Why at once for a new part and later for a move: parts are what closing a tab must not lose, and a drag is a stream of edits
test('new parts are saved at once, a move 600 ms after the last, with the version', async () => {
  const { editor, saves, run, due } = setup()
  add(editor)
  add(editor)
  assert.equal(editor.getState().status, 'unsaved')
  assert.equal(due().ms, 0)
  await run()
  assert.deepEqual([saves.length, saves[0].version, saves[0].canvas.nodes.length, editor.getState().status], [1, 0, 3, 'saved'])
  moveTo(editor, 'n1', 9, 9, 'drag:1')
  assert.equal(due().ms, SAVE_AFTER_MS)
  await run()
  assert.equal(saves[1].version, 1)
})

test('undo and redo step through edits; one drag is one step; a refused edit is none', () => {
  const { editor } = setup()
  editor.commit((doc) => connect(doc, 'n1', 'n1'))
  assert.equal(editor.getState().canUndo, false)
  const at = () => editor.getState().doc.nodes[0].pos
  moveTo(editor, 'n1', 3, 0, 'drag:1')
  moveTo(editor, 'n1', 6, 0, 'drag:1')
  editor.seal()
  moveTo(editor, 'n1', 9, 0, 'drag:2')
  editor.undo()
  assert.deepEqual(at(), [6, 0, 0])
  editor.undo()
  assert.deepEqual([at(), editor.getState().canUndo], [[0, 0, 0], false])
  editor.redo()
  assert.deepEqual(at(), [6, 0, 0])
  remove(editor, { kind: 'part', id: 'n1' })
  assert.deepEqual([editor.getState().doc.nodes.length, editor.getState().canRedo], [0, false])
})

test('a part takes the innermost box it is dropped in', () => {
  const groups = [{ id: 'g1', pos: [0, 0, 0], size: [40, 40] }, { id: 'g2', pos: [5, 0, 5], size: [10, 10] }]
  assert.equal(boxAt(groups, [5, 0, 5]).id, 'g2')
  assert.equal(boxAt(groups, [-10, 0, 0]).id, 'g1')
  const { editor } = setup({ workspace: { doc: { v: 1, nodes: [{ id: 'n1', component: 'server', pos: [50, 0, 0] }], groups, edges: [] }, version: 1 } })
  moveTo(editor, 'n1', 6, 6)
  assert.equal(editor.getState().doc.nodes[0].parent, 'g2')
  moveTo(editor, 'n1', 50, 0)
  assert.equal(editor.getState().doc.nodes[0].parent, undefined)
})

// Why both answers: each must end saved, with the right drawing
test('an old version is a conflict: load theirs, or keep mine', async () => {
  const theirs = { doc: { v: 1, nodes: [], groups: [], edges: [] }, version: 5 }
  const versions = []
  const save = async (canvas, version) => {
    versions.push(version)
    if (version < 5) throw Object.assign(new Error('old'), { status: 409, body: theirs })
    return { version: version + 1 }
  }
  const a = setup({ save })
  add(a.editor)
  await a.run()
  assert.equal(a.editor.getState().status, 'conflict')
  a.editor.takeTheirs()
  assert.deepEqual([a.editor.getState().status, a.editor.getState().doc.nodes.length, a.editor.getState().canUndo], ['saved', 0, false])
  const b = setup({ save })
  add(b.editor)
  await b.run()
  await b.editor.keepMine()
  assert.deepEqual([b.editor.getState().status, versions.at(-1), b.editor.getState().doc.nodes.length], ['saved', 5, 2])
})

test('a failed save says not saved and is tried again with the next edit', async () => {
  let fail = true
  const { editor, run, due } = setup({
    save: async (canvas, version) => {
      if (fail) throw Object.assign(new Error('full'), { status: 507 })
      return { version: version + 1 }
    },
  })
  add(editor)
  await run()
  assert.deepEqual([editor.getState().status, due()], ['unsaved', null])
  fail = false
  add(editor)
  await run()
  assert.equal(editor.getState().status, 'saved')
})

test('a broken or unknown saved drawing gives the starting one', () => {
  for (const bad of [null, 'x', {}, { v: 2, nodes: [], groups: [], edges: [] }, { v: 1, nodes: {} }]) assert.deepEqual(opened(bad, callers, catalog), startingDoc(callers))
  const odd = opened({ v: 1, nodes: [{ id: 'n1', component: 'gone', pos: 'x' }, null], groups: [], edges: [{}] }, callers, catalog)
  assert.deepEqual(odd, { v: 1, nodes: [], groups: [], edges: [] })
  assert.deepEqual(toSaveable(startingDoc(callers), catalog), startingDoc(callers))
})

const { toDesign, defaultServes } = await import('../../frontend/src/judge2/hld/design.js')
const { limitsFor, sizeCapFor } = await import('../../frontend/src/problem/caps.js')
const { setNodeProp, setNodeServes } = await import('../../frontend/src/canvas/doc.js')
const endpoints = [{ key: 'read', calledById: ['app'] }, { key: 'write', calledById: ['app'] }]
const partOf = (editor, id) => editor.getState().doc.nodes.find((n) => n.id === id)
const judged = (editor) => toDesign(editor.getState().doc, catalog, { endpoints })

// Why: the card's stepper range and the saved size come from the problem's cap and the part's own rule
test('a problem cap lowers a size, and a size set to its default is not stored', () => {
  assert.equal(sizeCapFor({ sizeCaps: { copies: 3 } }, 'server', 'instances'), 3)
  const def = catalog.propsOf('server').find((p) => p.key === 'instances')
  assert.equal(limitsFor(def, null).max, def.max)
  const { editor } = setup()
  add(editor)
  editor.commit((doc) => setNodeProp(doc, 'n2', def, 3), 'size')
  assert.equal(judged(editor).parts[1].sizes.copies, 3)
  editor.commit((doc) => setNodeProp(doc, 'n2', def, def.default), 'size')
  assert.equal(partOf(editor, 'n2').props, undefined)
})

// Why: what is inside a zone on screen is what the judge must read
test('dragging a part into and out of a zone changes its zone, and moving a zone takes its parts', () => {
  const { editor } = setup()
  const zone = addZone(editor, [40, 0])
  const id = addAt(editor, 'server', { pos: [20, 0] })
  assert.equal(partOf(editor, id).parent, undefined)
  moveTo(editor, id, 40, 0, 'a')
  assert.equal(judged(editor).parts[1].zone, 'zone-1')
  moveZone(editor, zone, 60, 0, 'b')
  settleZones(editor, 'b')
  assert.deepEqual([partOf(editor, id).pos[0], partOf(editor, id).parent], [60, zone])
  moveTo(editor, id, 20, 0, 'c')
  assert.equal(partOf(editor, id).parent, undefined)
  // the opposite corner stays where it was
  resizeZone(editor, zone, 1, 1, 80, 20, 'd')
  const g = editor.getState().doc.groups[0]
  assert.deepEqual([g.pos[0] - g.size[0] / 2, g.pos[2] - g.size[1] / 2], [53, -6])
  assert.deepEqual(zoneHit(editor.getState().doc, [80, 20], zone), { id: zone, at: 'corner', sx: 1, sz: 1 })
  remove(editor, { kind: 'zone', id: zone })
  assert.equal(editor.getState().doc.nodes.length, 2)
})

test('choosing a zone moves the part into it, and no zone moves it out of every box', () => {
  const { editor } = setup()
  const id = addAt(editor, 'server', { pos: [20, 0] })
  setZone(editor, id, 'new')
  const zone = editor.getState().doc.groups[0]
  assert.equal(partOf(editor, id).parent, zone.id)
  setZone(editor, id, '')
  const node = partOf(editor, id)
  assert.equal(node.parent, undefined)
  assert.equal(boxAt(editor.getState().doc.groups, node.pos), undefined)
  setZone(editor, id, zone.id)
  assert.equal(boxAt(editor.getState().doc.groups, partOf(editor, id).pos).id, zone.id)
})

// Why one step: the reader pressed one button
test('a copy in a second zone has the same arrows and one undo takes all of it back', () => {
  const { editor } = setup()
  const server = addAt(editor, 'server', { pos: [20, 0] })
  const db = addAt(editor, 'sql-database', { pos: [30, 0] })
  editor.startConnect(server)
  editor.connectPress(db)
  const before = editor.getState().doc
  copyToZone(editor, server)
  const { doc, selected } = editor.getState()
  const copy = doc.nodes.find((n) => n.id === selected.id)
  assert.equal(copy.component, 'server')
  assert.notEqual(copy.parent, partOf(editor, server).parent)
  assert.equal(doc.groups.length, 2)
  assert.ok(doc.edges.some((e) => e.from === copy.id && e.to === db))
  editor.undo()
  assert.deepEqual(editor.getState().doc, before)
})

test('serves starts from the arrows, and an own list wins', () => {
  const { editor } = setup()
  const a = addAt(editor, 'server', { pos: [20, 0] })
  addAt(editor, 'server', { pos: [30, 0] })
  editor.startConnect('n1')
  editor.connectPress(a)
  assert.deepEqual(defaultServes(editor.getState().doc, catalog, endpoints).get(a), ['read', 'write'])
  editor.commit((doc) => setNodeServes(doc, a, ['write']))
  assert.deepEqual(judged(editor).parts.find((p) => p.id === a).serves, ['write'])
})

test('a refused arrow says why, and a second press on the same part gives the arrow up', () => {
  const { editor } = setup()
  const id = addAt(editor, 'server', { pos: [20, 0] })
  for (let i = 0; i < 2; i++) {
    editor.startConnect('n1')
    editor.connectPress(id)
  }
  assert.equal(editor.getState().note, 'That arrow already exists.')
  assert.deepEqual(arrowAt(editor.getState().doc, [10, 0]), ['n1', id])
  editor.startConnect()
  editor.connectPress(id)
  editor.connectPress(id)
  assert.equal(editor.getState().connecting, null)
})

test('clearing the drawing is one undo step', () => {
  const { editor } = setup()
  addAt(editor, 'server', { pos: [20, 0] })
  const before = editor.getState().doc
  clearDrawing(editor, callers)
  assert.equal(editor.getState().doc.nodes.length, 1)
  editor.undo()
  assert.deepEqual(editor.getState().doc, before)
})

// Why: ids are used again, so the next part added would inherit the half-made arrow
test('deleting the part an arrow starts from gives the arrow up', () => {
  const { editor } = setup()
  const id = addAt(editor, 'server', { pos: [20, 0] })
  editor.startConnect(id)
  editor.commit((doc) => ({ doc: { ...doc, nodes: doc.nodes.filter((n) => n.id !== id) } }))
  assert.equal(editor.getState().connecting, null)
})

// Why: the judge reads the zone from the parent, so a part drawn inside a box must belong to it
test('a zone that grows for a new part takes in the parts it now covers', () => {
  const { editor } = setup()
  const server = addAt(editor, 'server', { pos: [20, 0] })
  setZone(editor, server, 'new')
  const zone = editor.getState().doc.groups[0].id
  addAt(editor, 'sql-database', { pos: [20, 5] })
  const cache = addAt(editor, 'cache', { pos: [40, 0] })
  setZone(editor, cache, zone)
  const { doc } = editor.getState()
  for (const n of doc.nodes) if (n.component !== 'client') assert.equal(n.parent, boxAt(doc.groups, n.pos)?.id, n.component)
})

const zonesOf = (editor) => editor.getState().doc.groups
// Why: two zones asked for must give two, however many parts are copied
test('copying a second part to a second zone reuses the two zones', () => {
  const { editor } = setup()
  const lb = addAt(editor, 'load-balancer', { pos: [20, 0] })
  copyToZone(editor, lb)
  editor.select(null)
  const server = addAt(editor, 'server', { pos: [20, 20] })
  copyToZone(editor, server)
  assert.equal(zonesOf(editor).length, 2)
  for (const zone of zonesOf(editor)) {
    assert.deepEqual(editor.getState().doc.nodes.filter((n) => n.parent === zone.id).map((n) => n.component).sort(), ['load-balancer', 'server'])
  }
  editor.undo()
  assert.deepEqual([zonesOf(editor).length, partOf(editor, server).parent], [2, undefined])
})

// Why: a zone that grows over a part changes what the judge reads, without the reader doing anything to that part
test('a full zone grows away from the parts beside it', () => {
  const { editor } = setup()
  const server = addAt(editor, 'server', { pos: [20, 0] })
  setZone(editor, server, 'new')
  editor.select(null)
  const db = addAt(editor, 'sql-database', { pos: [20, 5] })
  const cache = addAt(editor, 'cache', { pos: [40, 0] })
  setZone(editor, cache, zonesOf(editor)[0].id)
  assert.equal(partOf(editor, cache).parent, zonesOf(editor)[0].id)
  assert.equal(partOf(editor, db).parent, undefined)
  assert.ok(zonesOf(editor)[0].pos.every(Number.isInteger))
})

// Why: no arrow is drawn for the reader, and the line about the new part offers to take it back
test('a new part says it is not connected, and one undo takes it back', () => {
  const { editor } = setup()
  addAt(editor, 'server', { pos: [20, 0] })
  const db = addAt(editor, 'sql-database', { pos: [30, 0] })
  assert.match(editor.getState().drew, /Nothing is connected/)
  assert.deepEqual(editor.getState().doc.edges, [])
  editor.undo()
  assert.deepEqual([editor.getState().drew, Boolean(partOf(editor, db))], ['', false])
})

// Why: the problem's part limit holds for every press, and never locks a drawing already over it
test('a press past the part limit adds nothing and says why', () => {
  const nodes = [{ id: 'n1', component: 'client', app: 'app', pos: [0, 0, 0] }, { id: 'n2', component: 'server', pos: [20, 0, 0] }]
  const full = createEditor({ workspace: fresh, catalog, callers, maxParts: 1, timers: { setTimeout() {}, clearTimeout() {} }, save: async () => ({ version: 1 }) })
  const id = addAt(full, 'server', { pos: [20, 0] })
  for (const press of [() => addAt(full, 'cache', { pos: [30, 0] }), () => duplicate(full, id), () => copyToZone(full, id)]) {
    press()
    assert.deepEqual([full.getState().doc.nodes.length, full.getState().doc.groups.length], [2, 0])
    assert.equal(full.getState().note, 'This problem allows at most 1 parts. Remove one to add another.')
  }
  full.copyIn({ v: 1, nodes: [...nodes, { id: 'n3', component: 'cache', pos: [30, 0, 0] }], groups: [], edges: [] })
  assert.equal(full.getState().doc.nodes.length, 3)
  moveTo(full, 'n2', 50, 0)
  assert.equal(partOf(full, 'n2').pos[0], 50)
  full.commit((doc) => connect(doc, 'n2', 'n3'))
  remove(full, { kind: 'part', id: 'n3' })
  assert.equal(full.getState().doc.nodes.length, 2)
})

// Why: a part left highlighted read as the start of the next arrow, so only the start may be highlighted
test('while Connect is on, only the part the arrow starts from is selected', () => {
  const doc = { v: 1, nodes: ['load-balancer', 'server', 'sql-database'].map((component, i) => ({ id: `n${i + 1}`, component, pos: [i * 4, 0, 0], props: {} })), edges: [], groups: [] }
  const editor = createEditor({ workspace: { doc, version: 1 }, catalog, callers: [], save: async () => ({ version: 2 }), timers: { setTimeout: () => 0, clearTimeout: () => {} } })
  const picked = () => editor.getState().selected?.id ?? null
  editor.select(partRef('n3'))
  editor.startConnect(null, true)
  assert.equal(picked(), null)
  editor.connectPress('n1')
  assert.equal(picked(), 'n1')
  // the same part again gives the start up
  editor.connectPress('n1')
  assert.deepEqual([picked(), editor.getState().connecting.from], [null, null])
  editor.connectPress('n1')
  editor.connectPress('n2')
  assert.equal(picked(), null)
  // the C key and "Connect from here" start from a part, which is then the one selected
  editor.startConnect('n2')
  assert.equal(picked(), 'n2')
})

// Why: three people in a row pressed Connect before each arrow, which switched it off, and wondered where every second arrow was
test('Connect pressed before each arrow draws each of them, and pressed twice it ends', () => {
  const doc = { v: 1, nodes: ['load-balancer', 'server', 'sql-database'].map((component, i) => ({ id: `n${i + 1}`, component, pos: [i * 4, 0, 0], props: {} })), edges: [], groups: [] }
  const editor = createEditor({ workspace: { doc, version: 1 }, catalog, callers: [], save: async () => ({ version: 2 }), timers: { setTimeout: () => 0, clearTimeout: () => {} } })
  for (const [from, to] of [['n1', 'n2'], ['n2', 'n3']]) {
    editor.toggleConnect()
    editor.connectPress(from)
    editor.connectPress(to)
  }
  assert.deepEqual(editor.getState().doc.edges.map((e) => `${e.from} ${e.to}`), ['n1 n2', 'n2 n3'])
  editor.toggleConnect()
  assert.ok(editor.getState().connecting)
  editor.toggleConnect()
  assert.equal(editor.getState().connecting, null)
})

// Why: in 3D a click just beside a part, or on its name, ended Connect without a word, and the next clicks drew no arrow
test('a click beside a part leaves Connect on, and one after "Connect from here" still gives it up', () => {
  const doc = { v: 1, nodes: ['load-balancer', 'server'].map((component, i) => ({ id: `n${i + 1}`, component, pos: [i * 4, 0, 0], props: {} })), edges: [], groups: [] }
  const editor = createEditor({ workspace: { doc, version: 1 }, catalog, callers: [], save: async () => ({ version: 2 }), timers: { setTimeout: () => 0, clearTimeout: () => {} } })
  const click = (id) => beginPress(editor, { id, point: [50, 50] }).end(id, false)
  editor.toggleConnect()
  for (const id of [null, 'n1', null, 'n2', null]) click(id)
  assert.deepEqual(editor.getState().doc.edges.map((e) => `${e.from} ${e.to}`), ['n1 n2'])
  assert.ok(editor.getState().connecting)
  editor.stopConnect()
  editor.startConnect('n2')
  click(null)
  assert.equal(editor.getState().connecting, null)
})

// Why: "Clear drawing" emptied hours of work without a word
test('a cleared drawing says so, and its line can take it back', () => {
  const doc = { v: 1, nodes: [{ id: 'n1', component: 'server', pos: [0, 0, 0], props: {} }], edges: [], groups: [] }
  const editor = createEditor({ workspace: { doc, version: 1 }, catalog, callers: [], save: async () => ({ version: 2 }), timers: { setTimeout: () => 0, clearTimeout: () => {} } })
  clearDrawing(editor, [])
  assert.deepEqual([editor.getState().doc.nodes.length, editor.getState().drew], [0, 'The drawing is cleared.'])
  editor.undo()
  assert.deepEqual([editor.getState().doc.nodes.length, editor.getState().drew], [1, ''])
  clearDrawing(editor, [])
  clearDrawing(editor, [])
  assert.equal(editor.getState().drew, '')
})

test('deleting the caller is said, with a way back; another part goes without a word', () => {
  const doc = { v: 1, nodes: [{ id: 'n1', component: 'client', pos: [0, 0, 0] }, { id: 'n2', component: 'cache', pos: [4, 0, 0], props: {} }], groups: [], edges: [] }
  const editor = createEditor({ workspace: { doc, version: 1 }, catalog, callers: [], save: async () => ({ version: 2 }), timers: { setTimeout: () => 0, clearTimeout: () => {} } })
  remove(editor, { kind: 'part', id: 'n2' })
  assert.ok(!editor.getState().drew)
  remove(editor, { kind: 'part', id: 'n1' })
  assert.match(editor.getState().drew, /caller is deleted/)
  editor.undo()
  assert.deepEqual(editor.getState().doc.nodes.map((n) => n.id), ['n1'])
})
