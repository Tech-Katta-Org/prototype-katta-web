// callGuide: the exact calls the "How to call" box shows, and the Code reference (first-user test, pain 1). Pure, so no browser.
import test from 'node:test'
import assert from 'node:assert/strict'
import { ALWAYS, CODE_REFERENCE, callExamples, referenceNamesOutsideSdk, tableNames, tablesByStore } from '../../src/problem/callGuide.js'
import { completionInfo, completionSource } from '../../src/problem/completions.js'
import { buildLayout } from '../../src/problem/wiring.js'

// the url-shortener drawing: a server that reaches a database, a cache, a second service, a topic and an outside service through a load balancer
const node = (id, component, file) => ({ id, component, pos: [0, 0, 0], ...(file ? { file } : {}) })
const doc = {
  nodes: [node('lb', 'load-balancer'), node('s1', 'server', 'link_server/routes.py'), node('s2', 'server', 'audit/routes.py'), node('ca', 'cache', 'link_cache/cache.py'), node('db', 'sql-database', 'links_db/tables.py'), node('q', 'queue', 'events/topic.py'), node('x', 'external')],
  edges: [['lb', 's1'], ['s1', 'ca'], ['s1', 'db'], ['s1', 's2'], ['s1', 'q'], ['s1', 'x']].map(([from, to]) => ({ from, to })),
}
const KINDS = { server: 'service', cache: 'cache', 'sql-database': 'schema', queue: 'topic' }
const catalog = { fileKind: (c) => KINDS[c] || null, roleOf: (c) => (c === 'load-balancer' ? 'proxy' : c === 'external' ? 'sink' : 'compute') }
const layout = buildLayout(doc, catalog)
const files = {
  'link_server/routes.py': 'def open_link(code):\n    pass\n',
  'audit/routes.py': 'def _private():\n    pass\n\ndef record(x):\n    pass\n',
  'links_db/tables.py': 'from katta import Table, key\n\nclass Links(Table):\n    code: str = key()\n\nclass Clicks(Table):\n    id: str = key()\n',
}

// why: the tables file is the only place the table names are written, so the box must read them from it
test('table names come from the classes that extend Table', () => {
  assert.deepEqual(tableNames(files['links_db/tables.py']), ['Links', 'Clicks'])
  assert.deepEqual(tableNames('class Helper:\n    pass\n'), [])
  assert.deepEqual(tableNames(undefined), [])
  assert.deepEqual(tablesByStore(layout, files), { links_db: ['Links', 'Clicks'] })
})

// why: one example per arrow, written the way the judge accepts it, by kind
test('each part reached by an arrow gets the exact call for its kind', () => {
  const ex = callExamples({ layout, path: 'link_server/routes.py', files, externals: [{ name: 'push' }] })
  const by = Object.fromEntries(ex.map((e) => [e.name, e.lines]))
  assert.deepEqual(by.links_db, ['db("links_db").Links.get(key)', 'db("links_db").Clicks.get(key)'])
  assert.deepEqual(by.link_cache, ['cache("link_cache").get(key)', 'cache("link_cache").set(key, value)'])
  // the first public function of the service, so the line can be pasted
  assert.deepEqual(by.audit, ['call("audit", "record", ...)'])
  assert.deepEqual(by.events, ['publish("events", message)'])
  assert.deepEqual(by.push, ['external("push").function(...)'])
})

// why: before a table is written the box must say <Table>, never a made-up name
test('a store with no table written says <Table>; a service with no function says "function"', () => {
  const ex = callExamples({ layout, path: 'link_server/routes.py', files: {}, externals: [] })
  const by = Object.fromEntries(ex.map((e) => [e.name, e.lines]))
  assert.deepEqual(by.links_db, ['db("links_db").<Table>.get(key)'])
  assert.deepEqual(by.audit, ['call("audit", "function", ...)'])
  // no outside services are listed when the judge names none
  assert.equal(ex.some((e) => e.kind === 'outside service'), false)
})

// why: no arrow means no part-calls to offer; the always-allowed calls are the same for every file
test('a file with no arrow out lists nothing; the always lines hold the clock, ids and errors', () => {
  assert.deepEqual(callExamples({ layout, path: 'links_db/tables.py', files, externals: [{ name: 'push' }] }), [])
  assert.deepEqual(ALWAYS.map((a) => a.code), ['now()', 'new_id()', 'UserError("code")', 'HTTPException(status, "code")'])
})

// why: the reference must not teach a name the editor does not offer
test('every name in the Code reference is an SDK name, once, with one line', () => {
  assert.deepEqual(referenceNamesOutsideSdk(), [])
  const names = CODE_REFERENCE.flatMap((g) => g.items.map((i) => i.name))
  assert.equal(new Set(names).size, names.length)
  assert.ok(CODE_REFERENCE.every((g) => g.items.every((i) => i.line && !i.line.includes('\n'))))
})

// ---- the editor's suggestions after a part's name ----
const ctxFor = (before, explicit = false) => ({ explicit, matchBefore: (re) => { const m = new RegExp(`(?:${re.source})$`).exec(before); return m ? { from: m.index, to: before.length, text: m[0] } : null } })
const info = completionInfo({ judge: null, parts: [{ kind: 'schema', path: 'links_db/tables.py' }], defined: [], tables: { links_db: ['Links'] } })
const labels = (r) => r.options.map((o) => o.label)

// why: the dotted forms were answered with nothing, which the editor shows as "No suggestions"
test('db("store"). offers its tables, the table its operations, cache("x"). get and set', () => {
  assert.deepEqual(labels(completionSource(info, ctxFor('x = db("links_db").'))), ['Links'])
  assert.deepEqual(labels(completionSource(info, ctxFor('x = db("links_db").Li'))), ['Links'])
  assert.ok(labels(completionSource(info, ctxFor('x = db("links_db").Links.'))).includes('get'))
  assert.deepEqual(labels(completionSource(info, ctxFor('c = cache("hot").'))), ['get', 'set', 'delete'])
  // a store with no table written offers nothing, and never the plain word list
  assert.deepEqual(labels(completionSource(info, ctxFor('x = db("other").'))), [])
})
