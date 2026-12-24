import test from 'node:test'
import assert from 'node:assert/strict'
import { register } from 'node:module'
import { addNode, connect, toSaveable } from '../../frontend/src/canvas/doc.js'

// the sources import renovate through the alias Vite resolves, so Node is told the same
register(`data:text/javascript,export const resolve=(s,c,n)=>n(s.startsWith('@renovate/')?new URL(s.slice(10),'${new URL('../../frontend/src/', import.meta.url)}').href:s,c)`)
const { createEditor, SAVE_AFTER_MS } = await import('../src/canvas/editor.js')
const { moveTo, remove, boxAt } = await import('../src/canvas/actions.js')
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

test('edits are saved once, 600 ms after the last, with the version', async () => {
  const { editor, saves, run, due } = setup()
  add(editor)
  add(editor)
  assert.equal(editor.getState().status, 'unsaved')
  assert.equal(due().ms, SAVE_AFTER_MS)
  await run()
  assert.deepEqual([saves.length, saves[0].version, saves[0].canvas.nodes.length, editor.getState().status], [1, 0, 3, 'saved'])
  add(editor)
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
  remove(editor, 'n1')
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
