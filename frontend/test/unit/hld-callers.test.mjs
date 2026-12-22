// The rename of the old judge's caller ids on a saved canvas (src/judge2/hld/callerMove.js). Pure, so it needs no API checkout; hld-design.test.mjs checks the table
// against the real problem.yaml files and judges a drawing that carries the old ids.
import test from 'node:test'
import assert from 'node:assert/strict'
import { addNode, setNodeApp } from '../../src/canvas/doc.js'
import { OLD_CALLERS, migrateCallers } from '../../src/judge2/hld/callerMove.js'
import { applyCanvasEdit } from '../../src/problem/canvasEdit.js'
import { isKit, kitDoc } from '../../src/problem/kit.js'
import { callerFile } from '../../src/judge2/hld/describe.js'
import { fixtureCatalog } from '../helpers.mjs'

const client = (id, app) => ({ id, component: 'client', pos: [0, 0, 0], ...(app === undefined ? {} : { app }) })
const docOf = (...nodes) => ({ v: 1, nodes, groups: [], edges: [] })
const apps = (doc) => doc.nodes.map((n) => n.app)

// why: these are the two problems whose ids changed; a reader of either must get parts the judge can match, and the rest of the drawing must be untouched
test('the old ids of both problems are renamed, and nothing else changes', () => {
  const url = { ...docOf(client('a', 'customer_app'), client('b', 'marketing_tool'), { id: 's', component: 'server', pos: [1, 0, 1] }), edges: [{ from: 'a', to: 's' }] }
  const out = migrateCallers(url, 'url-shortener', ['customer', 'marketing'])
  assert.deepEqual(apps(out), ['customer', 'marketing', undefined])
  assert.equal(out.edges, url.edges)
  assert.equal(out.nodes[2], url.nodes[2])
  assert.deepEqual(apps(url), ['customer_app', 'marketing_tool', undefined], 'the input is not mutated')
  assert.deepEqual(apps(migrateCallers(docOf(client('a', 'viewer_app'), client('b', 'author_app')), 'paste-bin', ['teammate', 'engineer'])), ['teammate', 'engineer'])
})

// why: the page compares by identity to decide whether anything changed, so a no-op must return the very same object or an unchanged canvas would be saved
test('nothing to rename returns the same document', () => {
  const ids = ['customer', 'marketing']
  for (const doc of [docOf(), docOf(client('a', 'customer'), client('b', 'marketing')), docOf(client('a', 'viewer_app'), client('b', 'no_such_app'), client('c'), client('d', 'constructor'), client('e', '__proto__'))]) {
    assert.equal(migrateCallers(doc, 'url-shortener', ids), doc)
  }
})

// why: a rename to an id the problem does not have helps nobody (a stale description), and an id it still has is not old
test('a target that is not a caller, or an old id that is still current, is left alone', () => {
  const doc = docOf(client('a', 'customer_app'))
  assert.equal(migrateCallers(doc, 'url-shortener', ['teammate', 'engineer']), doc)
  assert.equal(migrateCallers(doc, 'url-shortener', []), doc)
  assert.equal(migrateCallers(doc, 'url-shortener', ['customer_app', 'customer']), doc)
})

// why: the slug comes from the page address, so a name every object has must not be read as a table
test('a problem with no table, or a slug like "constructor", is left alone', () => {
  const doc = docOf(client('a', 'customer_app'))
  for (const slug of ['leaderboard', 'constructor', '__proto__', 'toString', '']) assert.equal(migrateCallers(doc, slug, ['customer']), doc, slug)
})

// why: an untouched starting kit with old ids is renamed without being saved (opening a problem must not tick it attempted), while a drawing the reader worked on
// is renamed and saved; the choice is made on the document the rename produced, with the page's own rule
test('the rename of an untouched kit is quiet, and of a drawing is saved', () => {
  const callers = (ids) => callerFile({ slug: 'url-shortener', callers: ids.map((id) => ({ id, name: id })) })
  const oldKit = kitDoc(callers(['customer_app', 'marketing_tool']), fixtureCatalog)
  const kit = kitDoc(callers(['customer', 'marketing']), fixtureCatalog)
  const drawing = setNodeApp(addNode(oldKit, 'cache', [0, 0]).doc, oldKit.nodes[0].id, 'customer_app').doc
  for (const [doc, saved] of [[oldKit, false], [drawing, true]]) {
    let drafts = 0
    const ctx = { canvas: doc, edited: { canvas: false }, loaded: true, persist: () => (drafts += 1), saver: null }
    const next = applyCanvasEdit(ctx, (d) => migrateCallers(d, 'url-shortener', ['customer', 'marketing']), { quiet: (n) => isKit(n, kit), whenLoaded: true })
    assert.deepEqual(apps(next).slice(0, 2), ['customer', 'marketing'])
    assert.equal(ctx.edited.canvas, saved)
    assert.equal(drafts, saved ? 1 : 0)
  }
})

// why: the table is read by the end-to-end test per slug; an empty or missing entry would let that test pass without testing anything
test('the table holds the two problems that renamed callers', () => {
  assert.deepEqual(Object.keys(OLD_CALLERS), ['url-shortener', 'paste-bin'])
})
