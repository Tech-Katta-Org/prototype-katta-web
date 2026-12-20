// Plain names in results (K2): the judge's part ids and caller ids become the names on the reader's canvas, at display time, without touching the judge.
import test from 'node:test'
import assert from 'node:assert/strict'
import * as d from '../../src/canvas/doc.js'
import { hldStems, nameTable, partNames, partsOf, plainText } from '../../src/problem/names.js'
import { fixtureCatalog as cat, fixtureCatalog as fixtureCat } from '../helpers.mjs'

const roles = new Map([['customer_app', 'Customer app'], ['courier_app', 'Courier app']])
const design = () => {
  let doc = d.addNode(d.emptyDoc(), 'client', [0, 0]).doc
  doc = d.setNodeApp(doc, 'n1', 'customer_app').doc
  doc = d.addNode(doc, 'cache', [8, 0]).doc
  doc = d.addNode(doc, 'cache', [16, 0]).doc
  doc = d.addNode(doc, 'aws.elasticache', [24, 0]).doc
  return d.setNodeLabel(doc, 'n4', 'Hot keys').doc
}

// Intent: a part's name is what the canvas shows (label, role title, component title), and two parts that would read the same get " 1" and " 2", never an id
test('partNames gives the canvas name and tells same-named parts apart', () => {
  const names = partNames(design(), cat, roles)
  assert.equal(names.get('n1'), 'Customer app')
  assert.equal(names.get('n2'), 'Cache 1')
  assert.equal(names.get('n3'), 'Cache 2')
  assert.equal(names.get('n4'), 'Hot keys')
  // without a catalog: the label, the role, else the id, as the page showed before
  assert.equal(partNames(design(), null, roles).get('n2'), 'n2')
  assert.equal(partNames(design(), null, roles).get('n1'), 'Customer app')
})

// Intent: the judge's sentences read in the reader's words: part ids and caller ids are swapped, whole words only, and ordinary words are never touched
test('plainText swaps ids for names in the judge sentences', () => {
  const table = nameTable(partNames(design(), cat, roles), roles)
  assert.equal(plainText('get_status comes from customer_app, which is not on the canvas: add it', table), 'get_status comes from Customer app, which is not on the canvas: add it')
  assert.equal(plainText('draw an arrow from n1 (through the load balancer or gateway) to the server', table), 'draw an arrow from Customer app (through the load balancer or gateway) to the server')
  assert.equal(plainText('n12 and fn1 and my_customer_app stay', table), 'n12 and fn1 and my_customer_app stay')
  assert.equal(plainText('Parts still to code: n2, n4.', table), 'Parts still to code: Cache 1, Hot keys.')
  assert.equal(plainText(undefined, table), undefined)
  // a part named `store` (a solution's id) is not swapped: the word "store" in a sentence is prose
  const word = nameTable(new Map([['store', 'Postgres']]), new Map())
  assert.equal(plainText('draw an arrow from it to the store that keeps it', word), 'draw an arrow from it to the store that keeps it')
  // a name with $ in it is inserted as written
  assert.equal(plainText('n1', new Map([['n1', 'Pay $1']])), 'Pay $1')
})

// Intent: the design judge names one part in `part`, the code judge several in `parts`; both read the same way
test('partsOf reads both shapes of an error', () => {
  assert.deepEqual(partsOf({ part: 'n2' }), ['n2'])
  assert.deepEqual(partsOf({ parts: ['n1', null, 'n3'] }), ['n1', 'n3'])
  assert.deepEqual(partsOf({ message: 'x' }), [])
})

// Intent: the design judge's messages name a part with no file by the judge's own file name (hld_1); the reader never sees it, and no "(n4)" either
test('hld_ file names and ids never reach the reader', () => {
  const doc = design()
  // the fixture's parts take no files, so the stand-in catalog says which kinds do: the caches
  const cat = { ...fixtureCat, fileKind: (c) => (c === 'cache' ? 'cache' : null) }
  // the judge numbers the parts that take code in canvas order; the client takes none
  const stems = hldStems(doc, cat)
  const names = partNames(doc, cat, roles)
  assert.ok(stems.size >= 1)
  for (const [stem, id] of stems) assert.equal(names.get(stem), names.get(id))
  const table = nameTable(names, roles)
  const [first] = [...stems.keys()]
  const said = plainText(`${first} has no second unit; one zone down: ${first}.py is alone`, table)
  assert.doesNotMatch(said, /hld_\d/)
  assert.doesNotMatch(said, /\(n\d+\)/)
  // a part that already has a file keeps its file, and a taken name is skipped, as the judge does
  const withFile = { ...doc, nodes: doc.nodes.map((n) => (n.id === 'n2' ? { ...n, file: 'hld_1.py' } : n)) }
  assert.ok(![...hldStems(withFile, cat).values()].includes('n2'))
  assert.equal(hldStems(doc, null).size, 0)
})
