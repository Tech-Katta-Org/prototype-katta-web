// The Solution tab's drawing (src/solution/layout.js): every part and arrow of the design, readable, and accepted by the server's canvas rules.
import test, { before } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'
import { NODE_H, NODE_W, edgeLine } from '../../src/canvas/geometry.js'
import { toDoc } from '../../src/solution/layout.js'
import { API_DIR, hasApi } from '../helpers.mjs'

const x = (doc, id) => doc.nodes.find((n) => n.id === id).pos[0]
const overlaps = (doc) => doc.nodes.flatMap((a, i) => doc.nodes.slice(i + 1).filter((b) => Math.abs(a.pos[0] - b.pos[0]) <= NODE_W && Math.abs(a.pos[2] - b.pos[2]) <= NODE_H).map((b) => `${a.id}/${b.id}`))

test('columns follow the longest path, sizes become settings and the drawing keeps only its own arrows', () => {
  const parts = [
    { id: 'indexer', kind: 'worker', settings: { source: 'jobs' }, sizes: { copies: 16 } },
    { id: 'app', kind: 'client', caller: 'user' },
    { id: 'api', kind: 'server', sizes: { copies: 3 } },
    { id: 'jobs', kind: 'queue' },
    { id: 'cache', kind: 'cache', sizes: { nodes: 2, replicas: 1 } },
  ]
  // no arrow from jobs to indexer: the worker still goes right of its queue, and the arrow is not added
  const arrows = [{ from: 'app', to: 'api' }, { from: 'api', to: 'jobs' }, { from: 'api', to: 'cache' }, { from: 'indexer', to: 'cache' }]
  const doc = toDoc({ parts, arrows })
  assert.deepEqual(doc.edges, arrows)
  assert.ok(x(doc, 'app') < x(doc, 'api') && x(doc, 'api') < x(doc, 'jobs') && x(doc, 'jobs') < x(doc, 'indexer') && x(doc, 'indexer') < x(doc, 'cache'))
  assert.deepEqual(overlaps(doc), [])
  const node = (id) => doc.nodes.find((n) => n.id === id)
  assert.deepEqual(node('api').props, { instances: 3 })
  // a cache has no replicas setting: the table shows it, the canvas does not
  assert.deepEqual(node('cache').props, { nodes: 2 })
  assert.deepEqual([node('app').app, node('app').label], ['user', 'app'])
})

// Why: an arrow back to an earlier part must not hang the walk or push the parts apart for ever
test('a loop of arrows still lays out, with the arrow that comes back pointing left', () => {
  const doc = toDoc({ parts: [{ id: 'a', kind: 'client' }, { id: 'b', kind: 'server' }, { id: 'c', kind: 'queue' }], arrows: [{ from: 'a', to: 'b' }, { from: 'b', to: 'c' }, { from: 'c', to: 'b' }] })
  assert.ok(x(doc, 'a') < x(doc, 'b') && x(doc, 'b') < x(doc, 'c'))
  assert.equal(doc.edges.length, 3)
})

// Arrows that run under a card they do not end at, found by walking along the line
const hidden = (doc) => {
  const at = (id) => doc.nodes.find((n) => n.id === id)
  const steps = Array.from({ length: 400 }, (_, i) => i / 400)
  return doc.edges.filter((e) => {
    const l = edgeLine(at(e.from), at(e.to))
    return doc.nodes.some((n) => n.id !== e.from && n.id !== e.to && steps.some((t) => Math.abs(l.x1 + (l.x2 - l.x1) * t - n.pos[0]) < NODE_W / 2 && Math.abs(l.z1 + (l.z2 - l.z1) * t - n.pos[2]) < NODE_H / 2))
  })
}

const problems = path.join(API_DIR, 'content/problems2')
const real = hasApi ? readdirSync(problems).filter((s) => existsSync(path.join(problems, s, 'lld/solution.yaml'))) : []
const skip = real.length ? false : 'the API checkout (see .api-ref) has no lld/solution.yaml yet; skipping'

let designs
let validate
let lookup
before(() => {
  if (skip) return
  const api = createRequire(path.join(API_DIR, 'backend/package.json'))
  const YAML = api('yaml')
  const { loadDesigns } = api('./judge2/lld/calibrate/designs.js')
  const { loadComponents } = api('./services/componentStore.js')
  const loaded = loadComponents(path.join(API_DIR, 'content/components.json'))
  lookup = loaded.lookup
  validate = api('./models/Canvas.js').validateCanvas
  designs = real.map((slug) => [slug, loadDesigns(slug, { root: problems }).design(`correct/${YAML.parse(readFileSync(path.join(problems, slug, 'lld/solution.yaml'), 'utf8')).design}`).canvas])
})
test('every real solution draws all its parts and arrows, apart, left to right, as a canvas the server accepts', { skip }, () => {
  for (const [slug, canvas] of designs) {
    const doc = toDoc(canvas)
    assert.deepEqual(doc.nodes.map((n) => n.id), canvas.parts.map((p) => p.id), slug)
    assert.deepEqual(doc.edges, canvas.arrows, slug)
    assert.deepEqual(overlaps(doc), [], slug)
    assert.deepEqual(hidden(doc), [], `${slug}: an arrow runs under a card`)
    // Why one exception: a worker that puts work back on the queue it reads from stands right of that queue, so this arrow must point left
    const back = ({ from, to }) => canvas.parts.find((p) => p.id === from).settings?.source === to
    for (const e of doc.edges) assert.equal(x(doc, e.from) < x(doc, e.to), !back(e), `${slug}: ${e.from} > ${e.to} points the wrong way`)
    assert.equal(validate(doc, lookup).error, undefined, slug)
  }
})
