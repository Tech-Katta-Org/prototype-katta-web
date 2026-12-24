// Run and Submit must judge the same design: Run's canvas is made here (judge2/lld/model.js judgeInput), Submit's by the API from the same drawing and the
// file names the page sends (backend/judge2/lld/submit/drawing.js). This holds the two together, through the API's own code.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'
import { API_DIR, hasApi, skipNoApi } from '../helpers.mjs'
import { buildCatalog } from '../../src/canvas/catalog.js'
import { toDesign } from '../../src/judge2/hld/design.js'
import { BLOCKS, callerProblem, ensureFiles, judgeInput, planFiles } from '../../src/judge2/lld/model.js'
import { submitBody } from '../../src/judge2/lld/submit.js'
import { addKinds } from '../../src/judge2/lld/kinds.js'

const load = hasApi ? createRequire(path.join(API_DIR, 'backend/package.json')) : null
// as the page does when the code screen loads (useLld.js)
if (hasApi) addKinds(load('./judge2/lld/notes').pageKinds())

const node = (id, component, label, more = {}) => ({ id, component, label, pos: [0, 0, 0], ...more })
// Why these parts: a vendor component (its block, not its id, decides the file), a queue with a worker and a function (their source and trigger come from the
// arrows), a part with no simulator, and two parts whose labels give the same file name
const DOC = {
  v: 1,
  groups: [{ id: 'g1', kind: 'zone', label: 'a', pos: [0, 0, 0], size: [8, 6] }],
  nodes: [
    node('n1', 'client', 'phone', { app: 'customer' }), node('n2', 'server', 'api', { parent: 'g1' }), node('n3', 'aws.rds', 'db'), node('n4', 'queue', 'jobs'),
    node('n5', 'worker', 'api'), node('n6', 'function', 'fn', { props: { maxConcurrency: 5 } }), node('n7', 'monitoring', 'metrics'), node('n8', 'pubsub', 'news'),
  ],
  edges: [['n1', 'n2'], ['n2', 'n3'], ['n2', 'n4'], ['n4', 'n5'], ['n8', 'n6'], ['n2', 'n8'], ['n2', 'n7']].map(([from, to], i) => ({ id: `e${i}`, from, to })),
}

test('the server builds, from the drawing and the names a Submit sends, the canvas Run judges in the browser', { skip: skipNoApi }, () => {
  const catalog = buildCatalog(JSON.parse(readFileSync(path.join(API_DIR, 'content/components.json'), 'utf8')))
  const { canvasFromDrawing, SIMULATED } = load('./judge2/lld/submit/drawing')
  const { readCanvas } = load('./judge2/lld/build/canvas')
  assert.deepEqual([...SIMULATED].sort(), Object.keys(BLOCKS).sort())
  const drawing = toDesign(DOC, catalog, { endpoints: [] })
  const files = ensureFiles({ language: 'python', files: {}, notes: {} }, DOC, catalog.blockOf, drawing, { slug: 'demo', endpoints: [] })
  const input = judgeInput(planFiles(DOC, catalog.blockOf, files), drawing, files)
  const body = submitBody(input, drawing)
  const built = canvasFromDrawing({ drawing: body.drawing, names: body.names, blockOf: catalog.blockOf })
  assert.equal(built.error, undefined)
  // Why compared as the judge reads them (readCanvas): that is what both runs are given, with the settings the judge ignores dropped
  assert.deepEqual(readCanvas(built.canvas), readCanvas(input.canvas))
  assert.equal(built.canvas.parts.some((p) => p.settings?.source), true)
})

// Why: the HLD gate's hash sorts parts and arrows, so neither Run nor Submit may let the order choose what is judged, and both sides must agree
test('shuffled drawings, two sources and two clients of one caller are judged the same on both sides', { skip: skipNoApi }, () => {
  const catalog = buildCatalog(JSON.parse(readFileSync(path.join(API_DIR, 'content/components.json'), 'utf8')))
  const { canvasFromDrawing } = load('./judge2/lld/submit/drawing')
  const { readCanvas } = load('./judge2/lld/build/canvas')
  const doc = {
    ...DOC,
    groups: [],
    nodes: [node('n1', 'client', 'phone', { app: 'customer' }), node('n2', 'pubsub', 'news'), node('n3', 'event-stream', 'log'), node('n4', 'queue', 'jobs'), node('n5', 'queue', 'mail'), node('n6', 'function', 'fn'), node('n7', 'server', 'api'), node('n8', 'client', 'tablet', { app: 'customer' })],
    edges: [['n1', 'n7'], ['n2', 'n6'], ['n3', 'n6'], ['n4', 'n6'], ['n5', 'n6'], ['n8', 'n7']].map(([from, to], i) => ({ id: `e${i}`, from, to })),
  }
  const drawing = toDesign(doc, catalog, { endpoints: [] })
  const files = ensureFiles({ language: 'python', files: {}, notes: {} }, doc, catalog.blockOf, drawing, { slug: 'demo', endpoints: [] })
  const plan = planFiles(doc, catalog.blockOf, files)
  const shuffled = { ...drawing, parts: [...drawing.parts].reverse(), arrows: [...drawing.arrows, drawing.arrows[0]].reverse() }
  const input = judgeInput(plan, drawing, files)
  assert.equal(JSON.stringify(judgeInput(plan, shuffled, files).canvas), JSON.stringify(input.canvas))
  assert.deepEqual(input.canvas.parts.find((p) => p.id === 'fn').settings, { trigger: 'queue', source: 'jobs' })
  const serve = (d, names) => canvasFromDrawing({ drawing: d, names, blockOf: catalog.blockOf })
  assert.deepEqual(readCanvas(serve(shuffled, input.names).canvas), readCanvas(input.canvas))
  // Why a second server: the two clients of the caller now enter at different parts, which both sides refuse in the same words
  const split = {
    parts: [...drawing.parts.map((p) => (p.id === 'n8' ? { ...p, caller: drawing.parts.find((q) => q.id === 'n1').caller } : p)), { id: 'n9', kind: 'server' }],
    arrows: drawing.arrows.map((a) => (a.from === 'n8' ? { from: 'n8', to: 'n9' } : a)),
  }
  const more = planFiles({ ...doc, nodes: [...doc.nodes, node('n9', 'server', 'web')] }, catalog.blockOf, { ...files, files: { ...files.files, 'lld/n9/web.py': 'x = 1' } })
  const said = callerProblem(judgeInput(more, split, { ...files, files: { ...files.files, 'lld/n9/web.py': 'x = 1' } }).canvas)
  assert.match(said, /different parts/)
  assert.equal(serve(split, { ...input.names, n9: 'web' }).error, said)
})

// Why: a pipeline's source is drawn, not typed, and its instance count is a size; both sides must read them the same
test('a data pipeline is given its stream and its copies on both sides', { skip: skipNoApi }, () => {
  const catalog = buildCatalog(JSON.parse(readFileSync(path.join(API_DIR, 'content/components.json'), 'utf8')))
  const { canvasFromDrawing } = load('./judge2/lld/submit/drawing')
  const { readCanvas } = load('./judge2/lld/build/canvas')
  const doc = {
    ...DOC,
    groups: [],
    nodes: [node('n1', 'client', 'phone', { app: 'customer' }), node('n2', 'server', 'api'), node('n3', 'event-stream', 'log'), node('n4', 'data-pipeline', 'job', { props: { instances: 3 } })],
    edges: [['n1', 'n2'], ['n2', 'n3'], ['n3', 'n4']].map(([from, to], i) => ({ id: `e${i}`, from, to })),
  }
  const drawing = toDesign(doc, catalog, { endpoints: [] })
  const files = ensureFiles({ language: 'python', files: {}, notes: {} }, doc, catalog.blockOf, drawing, { slug: 'demo', endpoints: [] })
  const input = judgeInput(planFiles(doc, catalog.blockOf, files), drawing, files)
  const job = input.canvas.parts.find((p) => p.id === 'job')
  assert.deepEqual([job.settings, job.sizes], [{ source: 'log' }, { copies: 3 }])
  const body = submitBody(input, drawing)
  assert.deepEqual(readCanvas(canvasFromDrawing({ drawing: body.drawing, names: body.names, blockOf: catalog.blockOf }).canvas), readCanvas(input.canvas))
})
