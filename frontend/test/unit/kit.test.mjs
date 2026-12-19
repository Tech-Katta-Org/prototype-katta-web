// The problem kit (K1): the starting design is one Client per caller, set to its role, in a column on the left; it is laid only on a starting design, and the
// Solution tab treats it as the starting design. The judge file is the real order-status one (test/fixtures), so a change to its callers shows up here.
import test from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import * as d from '../../src/canvas/doc.js'
import { buildCatalog } from '../../src/canvas/catalog.js'
import { emptyFiles } from '../../src/problem/files.js'
import { designDiffers } from '../../src/problem/solution.js'
import { KIT_X, callersOf, isKit, kitDoc, roleTitles, shouldSeed } from '../../src/problem/kit.js'
import { API_DIR, fixtureCatalog as cat, skipNoApi } from '../helpers.mjs'

const judge = JSON.parse(readFileSync(new URL('../fixtures/judge-order-status.json', import.meta.url), 'utf8')).judge

// Intent: one entry per distinct caller, in the order the functions first name them, titled from `clients`; a caller with no title keeps its id
test('callersOf lists each caller once with its title', () => {
  assert.deepEqual(callersOf(judge).map((c) => c.title).sort(), ['Courier app', 'Customer app'])
  assert.equal(new Set(callersOf(judge).map((c) => c.id)).size, callersOf(judge).length)
  assert.deepEqual(callersOf({ functions: [{ client: 'x_app' }, { client: 'x_app' }] }), [{ id: 'x_app', title: 'x_app' }])
  assert.deepEqual(callersOf(null), [])
  assert.equal(roleTitles(judge).get('customer_app'), 'Customer app')
})

// Intent: the kit is Clients with roles and no labels (so the role's title shows and follows a change), in one column left of the camera's aim
test('kitDoc places one Client per caller in a column on the left', () => {
  const kit = kitDoc(judge, cat)
  assert.equal(kit.nodes.length, callersOf(judge).length)
  assert.deepEqual(kit.nodes.map((n) => n.app).sort(), ['courier_app', 'customer_app'])
  for (const n of kit.nodes) {
    assert.equal(n.component, 'client')
    assert.equal(n.label, undefined)
    assert.equal(n.pos[0], KIT_X)
  }
  assert.notEqual(kit.nodes[0].pos[2], kit.nodes[1].pos[2], 'one column, not one spot')
  assert.ok(kit.view.target[0] > KIT_X, 'the camera looks right of the clients, where new parts go')
  // the sidebar's Add puts a new part at the free spot by the camera's aim: to the right of the kit
  const spot = d.freeSpot(kit, [kit.view.target[0], kit.view.target[2]])
  assert.ok(spot[0] > KIT_X)
  // no judge, no callers or no client block: no kit, the canvas is as before
  assert.equal(kitDoc(null, cat).nodes.length, 0)
  assert.equal(kitDoc(judge, buildCatalog({ categories: [], providers: [], components: [] })).nodes.length, 0)
})

// Intent: the kit is laid only on a starting design; any part, arrow, group, file or note means the reader has started
test('shouldSeed only on a starting design', () => {
  const kit = kitDoc(judge, cat)
  assert.equal(shouldSeed(d.emptyDoc(), emptyFiles(), kit), true)
  assert.equal(shouldSeed(kit, emptyFiles(), kit), false, 'already laid')
  assert.equal(shouldSeed(d.addNode(d.emptyDoc(), 'cache', [0, 0]).doc, emptyFiles(), kit), false)
  assert.equal(shouldSeed(d.emptyDoc(), { files: { 'a.py': 'x' }, notes: {} }, kit), false)
  assert.equal(shouldSeed(d.emptyDoc(), { files: {}, notes: { n1: 'a note' } }, kit), false)
  assert.equal(shouldSeed(d.emptyDoc(), emptyFiles(), { nodes: [] }), false, 'no kit to lay')
})

// Intent: Copy to Canvas over the bare kit (moved or not) asks nothing, but over a kit with an arrow, a label or another part it asks, as over any design
test('the kit counts as the starting design for Copy to Canvas', () => {
  const kit = kitDoc(judge, cat)
  assert.equal(designDiffers(kit, emptyFiles(), kit), false)
  assert.equal(isKit(d.moveNode(kit, 'n1', [-30, 9]).doc, kit), true, 'moving the starting clients loses nothing')
  assert.equal(designDiffers(kit, emptyFiles()), true, 'without the kit to compare, parts are a design')
  assert.equal(designDiffers(d.setNodeLabel(kit, 'n1', 'Phones').doc, emptyFiles(), kit), true)
  assert.equal(designDiffers(d.addNode(kit, 'cache', [0, 0]).doc, emptyFiles(), kit), true)
  assert.equal(designDiffers(d.setNodeApp(kit, 'n1', null).doc, emptyFiles(), kit), true)
  assert.equal(designDiffers(kit, { files: {}, notes: { n1: 'mine' } }, kit), true)
})

// Intent: the kit is a canvas the server accepts as it is, so the reader's first edit never saves a canvas that is refused
test('the kit passes the real backend validator (needs API_DIR)', { skip: skipNoApi }, () => {
  const require = createRequire(path.join(API_DIR, 'backend/package.json'))
  const { validateCanvas } = require(path.join(API_DIR, 'backend/models/Canvas.js'))
  const { loadComponents } = require(path.join(API_DIR, 'backend/services/componentStore.js'))
  const loaded = loadComponents(path.join(API_DIR, 'content/components.json'))
  const real = buildCatalog(loaded.data)
  const saveable = d.toSaveable(kitDoc(judge, real), real)
  assert.equal(saveable.nodes.length, 2)
  assert.equal(validateCanvas(saveable, loaded.lookup).error, undefined)
})
