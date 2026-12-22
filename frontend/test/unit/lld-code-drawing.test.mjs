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
import { BLOCKS, ensureFiles, judgeInput, planFiles } from '../../src/judge2/lld/model.js'
import { submitBody } from '../../src/judge2/lld/submit.js'

const load = hasApi ? createRequire(path.join(API_DIR, 'backend/package.json')) : null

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
