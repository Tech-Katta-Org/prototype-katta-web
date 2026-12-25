// Why: "Copy HLD Solution" replaces a drawing, so it must never lose work, share the solution or hand Run something else than what is shown
import test from 'node:test'
import assert from 'node:assert/strict'
import { register } from 'node:module'
import { addNode } from '../../frontend/src/canvas/doc.js'

// the sources import renovate through the alias Vite resolves, so Node is told the same
register(`data:text/javascript,export const resolve=(s,c,n)=>n(s.startsWith('@renovate/')?new URL(s.slice(10),'${new URL('../../frontend/src/', import.meta.url)}').href:s,c)`)
const { createEditor } = await import('../src/canvas/editor.js')
const { clearDrawing } = await import('../src/canvas/actions.js')
const { copyOf, losesWork, sameDrawing } = await import('../src/canvas/copy.js')
const { catalog } = await import('../src/canvas/catalog.js')
const { startingDoc } = await import('../src/canvas/start.js')
const { toDesign } = await import('../../frontend/src/judge2/hld/design.js')
const judge = await import('../src/data/judge.js')
const { makeHandler } = await import('../src/judge/handle.js')
const { PROBLEMS } = await import('../src/data/problems.js')
const { SOLUTIONS } = await import('../src/data/solutions.js')
const { STATEMENTS } = await import('../src/data/statements.js')

const load = async (slug) => {
  const [{ default: solution }, { default: description }] = await Promise.all([SOLUTIONS[slug](), STATEMENTS[slug]()])
  return { solution, description }
}
// Why hand-run timers: saves are counted without waiting
function setup(callers) {
  const saves = []
  const timers = { setTimeout: () => 1, clearTimeout: () => {} }
  const editor = createEditor({ workspace: { doc: null, version: 0 }, catalog, callers, timers, save: async (canvas) => (saves.push(canvas), { version: 1 }) })
  return { editor, saves }
}
const own = (editor) => editor.commit((doc) => addNode(doc, 'server', [10, 0]))

// Why: "Undo brings it back" is the promise of the question
test('a copy is one undo step that brings back the exact drawing, and is saved', async () => {
  const { solution, description } = await load('rate-limiter')
  const { editor, saves } = setup(description.callers)
  own(editor)
  const before = editor.getState().doc
  editor.copyIn(solution.doc)
  assert.ok(sameDrawing(editor.getState().doc, solution.doc))
  assert.deepEqual([editor.getState().copied, editor.getState().copies], [true, 1])
  await editor.flush()
  assert.deepEqual(saves.at(-1), copyOf(solution.doc))
  editor.undo()
  assert.deepEqual(editor.getState().doc, before)
  // the line about the copy goes with the next edit, here the undo
  assert.equal(editor.getState().copied, false)
  editor.redo()
  assert.ok(sameDrawing(editor.getState().doc, solution.doc))
})

// Why: a second press must not add a step that Undo appears to ignore
test('copying what is already there changes nothing', async () => {
  const { solution, description } = await load('url-shortener')
  const { editor } = setup(description.callers)
  editor.copyIn(solution.doc)
  const doc = editor.getState().doc
  editor.copyIn(solution.doc)
  assert.equal(editor.getState().doc, doc)
  assert.deepEqual([editor.getState().copied, editor.getState().copies], [false, 2])
  editor.undo()
  assert.ok(sameDrawing(editor.getState().doc, startingDoc(description.callers)))
})

// Why: the reader edits their copy, and the answer in the tab must stay as written
test('the copy shares nothing with the solution', async () => {
  const { solution, description } = await load('rate-limiter')
  const text = JSON.stringify(solution.doc)
  const { editor } = setup(description.callers)
  editor.copyIn(solution.doc)
  const { doc } = editor.getState()
  const shared = [doc, ...doc.nodes, ...doc.groups, ...doc.edges].flatMap(Object.values).filter((v) => v && typeof v === 'object')
  const theirs = new Set([solution.doc, ...solution.doc.nodes, ...solution.doc.groups, ...solution.doc.edges].flatMap(Object.values))
  assert.ok(!shared.some((v) => theirs.has(v)))
  doc.nodes[0].pos[0] += 1
  assert.equal(JSON.stringify(solution.doc), text)
})

// Why: a question with nothing to lose trains the reader to press it away
test('the question appears only when there is work to lose', async () => {
  const { solution, description } = await load('rate-limiter')
  const { callers } = description
  const { editor } = setup(callers)
  const loses = () => losesWork(editor.getState().doc, solution.doc, callers)
  assert.equal(loses(), false)
  assert.equal(losesWork({ v: 1, nodes: [], groups: [], edges: [] }, solution.doc, callers), false)
  own(editor)
  assert.equal(loses(), true)
  clearDrawing(editor, callers)
  assert.equal(loses(), false)
  editor.commit((doc) => addNode(doc, 'client', [0, 10]))
  assert.equal(loses(), true)
  editor.copyIn(solution.doc)
  assert.equal(loses(), false)
})

// Why every problem: Run judges the canvas, so the copy of each answer must reach the judge as the shown one does, with nothing cut by the catalog
test('every copy gives the judge the same design as the drawing shown', async () => {
  for (const { slug } of PROBLEMS) {
    const { solution, description } = await load(slug)
    const { editor } = setup(description.callers)
    editor.copyIn(solution.doc)
    const design = (doc) => toDesign(doc, catalog, { endpoints: description.endpoints })
    assert.deepEqual(design(editor.getState().doc), design(solution.doc), slug)
  }
})

// Why the real judge on a plain and a zoned answer: the whole way from copy to verdict, caps included
test('Run passes a copied solution', async () => {
  const handle = makeHandler({ judge, texts: async (slug) => (await import(`../src/data/judge/${slug}.js`)).default })
  for (const slug of ['url-shortener', 'rate-limiter']) {
    const { solution, description } = await load(slug)
    const { editor } = setup(description.callers)
    editor.copyIn(solution.doc)
    const { result } = await handle({ slug, design: toDesign(editor.getState().doc, catalog, { endpoints: description.endpoints }), mode: 'run' })
    assert.equal(result.verdict, 'design_accepted', slug)
  }
})
