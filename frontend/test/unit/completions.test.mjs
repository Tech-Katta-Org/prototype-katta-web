import test from 'node:test'
import assert from 'node:assert/strict'
import { completionInfo, completionSource, SDK_NAMES } from '../../src/problem/completions.js'

// a stand-in for CodeMirror's completion context: the text before the cursor, matched the way matchBefore does
const ctxFor = (before, explicit = false) => ({
  explicit,
  matchBefore: (re) => {
    const m = new RegExp(`(?:${re.source})$`).exec(before)
    return m ? { from: m.index, to: before.length, text: m[0] } : null
  },
})
const judge = { types: { Status: {}, History: {} }, functions: [{ name: 'get_status' }], externals: [{ name: 'push', doc: 'send(order_id)' }] }
const parts = [
  { kind: 'service', path: 'order_service.py' },
  { kind: 'schema', path: 'orders_db.py' },
  { kind: 'cache', path: 'hot.py' },
  { kind: 'topic', path: 'events.py' },
  { kind: 'service', path: null },
]
const info = completionInfo({ judge, parts, defined: ['helper'] })
const labels = (r) => r.options.map((o) => o.label)

test('inside db("...") only schema files are offered, from the first letter typed', () => {
  const r = completionSource(info, ctxFor('x = db("or'))
  assert.deepEqual(labels(r), ['orders_db'])
  assert.equal(r.from, 'x = db("'.length)
})

test('each call offers the files of its own kind, and external offers the outside services', () => {
  assert.deepEqual(labels(completionSource(info, ctxFor('call("'))), ['order_service'])
  assert.deepEqual(labels(completionSource(info, ctxFor('cache("'))), ['hot'])
  assert.deepEqual(labels(completionSource(info, ctxFor('publish("'))), ['events'])
  assert.deepEqual(labels(completionSource(info, ctxFor('@on("'))), ['events'])
  assert.deepEqual(labels(completionSource(info, ctxFor('external("'))), ['push'])
})

test('the second name of call() offers the contract functions and the file\'s own', () => {
  assert.deepEqual(labels(completionSource(info, ctxFor('call("order_service", "g'))), ['get_status', 'helper'])
})

test('a plain word offers the SDK, the contract types and functions, and Python', () => {
  const r = completionSource(info, ctxFor('    r = pu'))
  const all = labels(r)
  for (const n of SDK_NAMES) assert.ok(all.includes(n), n)
  for (const n of ['Status', 'History', 'get_status', 'helper', 'def', 'len']) assert.ok(all.includes(n), n)
  assert.equal(new Set(all).size, all.length)
  assert.equal(r.from, '    r = '.length)
})

test('nothing pops up on an empty spot unless asked for', () => {
  assert.equal(completionSource(info, ctxFor('x = ')), null)
  assert.ok(completionSource(info, ctxFor('x = pu', true)))
})

test('no judge file and no parts still give the SDK', () => {
  const empty = completionInfo({ judge: null, parts: [], defined: [] })
  assert.ok(labels(completionSource(empty, ctxFor('ca'))).includes('call'))
  assert.deepEqual(labels(completionSource(empty, ctxFor('db("'))), [])
})

// Intent: a part whose file sits in a folder is named by its folder, as the judge names it, so a suggestion never writes db("links_db/tables")
test('a part in a folder is offered by its folder name', () => {
  const folderInfo = completionInfo({ judge: null, parts: [{ path: 'links_db/tables.py', kind: 'schema' }, { path: 'link_cache/cache.py', kind: 'cache' }, { path: 'old_db.py', kind: 'schema' }], defined: [] })
  assert.deepEqual(folderInfo.stems.schema, ['links_db', 'old_db'])
  assert.deepEqual(folderInfo.stems.cache, ['link_cache'])
})
