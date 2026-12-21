// canvas-quiet: the auto-pan that clears the part card moves the camera, and that must not count as the person editing the design (it marked the design changed and started an autosave).
import test from 'node:test'
import assert from 'node:assert/strict'
import { createSaver } from '../../src/autosave.js'
import { applyCanvasEdit } from '../../src/problem/canvasEdit.js'
import { buildCatalog } from '../../src/canvas/catalog.js'
import { emptyDoc, fingerprint, moveNode, addNode, setView } from '../../src/canvas/doc.js'
import { isEdit } from '../../src/canvas/history.js'

const catalog = buildCatalog({ categories: [{ id: 'x', title: 'X' }], providers: [], components: [{ id: 'server', title: 'Server', category: 'x', provider: null, block: null, role: 'compute', props: [] }] })
const VIEW = { target: [4, 0, 2], dist: 30, yaw: 0, pitch: 90 }

// a workspace record as useWorkspace keeps it, with a real saver on a fake clock and a recording server
const workspace = () => {
  let t = 0
  let id = 0
  const timers = new Map()
  const sent = []
  const saver = createSaver({
    halves: { canvas: { serialize: (d) => fingerprint(d, catalog), send: async (value, version) => { sent.push(value); return { value, version: version + 1 } }, body: (v, version) => JSON.stringify({ v, version }) } },
    onStatus: (s) => { ctx.status = s.state },
    onSaved: () => {},
    now: () => t,
    setTimer: (fn, ms) => { id += 1; timers.set(id, { at: t + ms, fn }); return id },
    clearTimer: (h) => timers.delete(h),
  })
  const base = emptyDoc()
  const ctx = { canvas: base, edited: { canvas: false }, persisted: 0, persist() { this.persisted += 1 }, saver, dead: false, status: 'saved' }
  saver.init('canvas', { value: base, version: 1 })
  const advance = async (ms) => {
    t += ms
    for (const [k, x] of [...timers]) if (x.at <= t) { timers.delete(k); x.fn(); await Promise.resolve(); await Promise.resolve() }
  }
  return { ctx, sent, advance }
}

// why: this is the reported bug; the auto-pan's view change went through the normal edit and so dirtied the document and saved it
test('a quiet view change is shown in the document but is not an edit: not dirty, no draft write, no save', async () => {
  const w = workspace()
  const next = applyCanvasEdit(w.ctx, (d) => setView(d, VIEW).doc, { quiet: true })
  assert.deepEqual(w.ctx.canvas.view, VIEW, 'the document carries the new view, or the next render would snap the camera back')
  assert.equal(next, w.ctx.canvas)
  assert.equal(w.ctx.edited.canvas, false)
  assert.equal(w.ctx.persisted, 0)
  assert.equal(w.ctx.status, 'saved')
  await w.advance(30000)
  assert.deepEqual(w.sent, [])
})

// why: a manual pan keeps its behaviour (it persists today), so the opt-out must be only for the quiet path
test('the same view change made by the person is an edit and is saved', async () => {
  const w = workspace()
  applyCanvasEdit(w.ctx, (d) => setView(d, VIEW).doc)
  assert.equal(w.ctx.edited.canvas, true)
  assert.equal(w.ctx.persisted, 1)
  assert.equal(w.ctx.status, 'saving')
  await w.advance(3000)
  assert.equal(w.sent.length, 1)
})

// why: the quiet camera must not be lost; the next real edit saves the whole document, camera included
test('a real edit after a quiet pan saves the pan with it', async () => {
  const w = workspace()
  applyCanvasEdit(w.ctx, (d) => setView(d, VIEW).doc, { quiet: true })
  applyCanvasEdit(w.ctx, (d) => addNode(d, 'server', [0, 0]).doc)
  await w.advance(3000)
  assert.equal(w.sent.length, 1)
  assert.deepEqual(w.sent[0].view, VIEW)
})

// why: a quiet change that changes nothing, or an editor that is not ready, must stay a no-op like the normal path
test('nothing changes when the updater returns the same document or the workspace is not ready', () => {
  const w = workspace()
  assert.equal(applyCanvasEdit(w.ctx, (d) => d, { quiet: true }), null)
  assert.equal(applyCanvasEdit({ ...w.ctx, persist: undefined }, (d) => setView(d, VIEW).doc, { quiet: true }), null)
})

// why: undo history records design edits only, so a camera move (quiet or not) never adds an undo step
test('a view change is not an undo step', () => {
  const d = emptyDoc()
  assert.equal(isEdit(d, setView(d, VIEW).doc), false)
  assert.equal(isEdit(d, moveNode(addNode(d, 'server', [0, 0]).doc, 'n1', [1, 1]).doc), true)
})

// why: the one-time move of the Serves lists must not touch a canvas whose load has not finished (in the render where the problem or account changed, the new ctx already exists
// and takes edits, but it holds the local copy and the server's is not in yet); the updater must not even be called, or the caller would think the change ran
test('a whenLoaded change does nothing until the ctx has loaded, and its updater is not called', () => {
  const w = workspace()
  let called = 0
  const move = (d) => { called += 1; return addNode(d, 'server', [0, 0]).doc }
  assert.equal(applyCanvasEdit(w.ctx, move, { whenLoaded: true }), null)
  assert.equal(called, 0)
  assert.equal(w.ctx.edited.canvas, false)
  assert.equal(w.ctx.persisted, 0)
  assert.equal(w.ctx.canvas.nodes.length, 0)
})

// why: once loaded the move must be a real change (dirty, drafted, saved) or the lists would be lost when the browser's copy is cleared; whenLoaded is not quiet
test('a whenLoaded change on a loaded ctx is an edit and is saved', async () => {
  const w = workspace()
  w.ctx.loaded = true
  const next = applyCanvasEdit(w.ctx, (d) => addNode(d, 'server', [0, 0]).doc, { whenLoaded: true })
  assert.equal(next, w.ctx.canvas)
  assert.equal(w.ctx.edited.canvas, true)
  assert.equal(w.ctx.persisted, 1)
  await w.advance(3000)
  assert.equal(w.sent.length, 1)
})

// why: an ordinary edit (no whenLoaded) keeps working on a ctx that has no `loaded` flag, as every caller and test before this one does
test('an ordinary edit does not need the loaded flag', () => {
  const w = workspace()
  assert.notEqual(applyCanvasEdit(w.ctx, (d) => addNode(d, 'server', [0, 0]).doc), null)
})
