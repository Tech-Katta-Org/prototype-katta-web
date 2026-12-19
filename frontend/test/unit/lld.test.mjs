// The LLD screen's rules (lld.js): which problems have it, the files a design needs, which server gets which endpoint, the text of a new file, what is
// "written", and what a design change does to files the reader has edited. Why the real components file for most tests: roles and file kinds are what the
// rules read, and the API checkout's own core is the referee for the server pick.
import test from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import * as d from '../../src/canvas/doc.js'
import { buildCatalog } from '../../src/canvas/catalog.js'
import { emptyFiles, isWritten, stemOf } from '../../src/problem/files.js'
import { addEndpoints, endpointsOf, hasLld, lldView, locate, notWritten, planFiles, readScreen, serverFor, writeScreen } from '../../src/problem/lld.js'
import { functionsOf } from '../../src/problem/python-check.js'
import { API_DIR, skipNoApi } from '../helpers.mjs'

// url-shortener's judge with the `http` the other agent adds to the judge file (create_link = POST /links, open_link = GET /links/{code})
const judge = {
  types: { Link: { code: 'str', url: 'str' } },
  clients: [{ id: 'customer_app', title: "Customer's phone" }, { id: 'marketing_tool', title: 'Marketing tool' }],
  functions: [
    { name: 'open_link', client: 'customer_app', params: ['code: str'], returns: 'Link', share: 0.99, latencyMs: 100, hitRatio: 0.95, hld: { read: 1, cget: 1, cset: 1 },
      http: { method: 'GET', path: '/links/{code}', status: 200, errors: [{ code: 'not_found', status: 404 }, { code: 'gone', status: 410 }] } },
    { name: 'create_link', client: 'marketing_tool', params: ['url: str', 'alias: str'], returns: 'Link', share: 0.01, latencyMs: 200, hld: { read: 2, write: 1 },
      http: { method: 'POST', path: '/links', status: 200, errors: [{ code: 'alias_taken', status: 409 }] } },
  ],
  templates: { cache: 'from katta import Cache\n\ncache = Cache(ttl_seconds=300, eviction="lru", max_items=100_000)\n' },
}

const catalogOf = () => {
  const data = JSON.parse(readFileSync(path.join(API_DIR, 'content/components.json'), 'utf8'))
  return buildCatalog(data)
}

// clients -> load balancer -> two servers; the first reaches a cache and a database, the second a database only
const design = (catalog) => {
  let doc = d.emptyDoc()
  const add = (component, label) => {
    const r = d.addNode(doc, component, [0, 0])
    doc = r.doc
    if (label) doc = d.setNodeLabel(doc, r.id, label).doc
    return r.id
  }
  const wire = (a, b) => { doc = d.connect(doc, a, b).doc }
  const c1 = add('client')
  const c2 = add('client')
  doc = d.setNodeApp(doc, c1, 'customer_app').doc
  doc = d.setNodeApp(doc, c2, 'marketing_tool').doc
  const lb = add('load-balancer')
  const a = add('server', 'Link server')
  const b = add('server', 'Write server')
  const cache = add('cache', 'Link cache')
  const db = add('sql-database', 'Link db')
  ;[[c1, lb], [c2, lb], [lb, a], [lb, b], [a, cache], [a, db], [b, db]].forEach(([x, y]) => wire(x, y))
  return { doc, ids: { c1, c2, lb, a, b, cache, db } }
}

test('hasLld: every function needs an http block', () => {
  assert.equal(hasLld(judge), true)
  assert.equal(hasLld({ functions: [judge.functions[0], { name: 'x' }] }), false)
  assert.equal(hasLld({ functions: [] }), false)
  assert.equal(hasLld(null), false)
  assert.equal(endpointsOf(judge)[1].method, 'POST')
})

test('Go for LLD gives each part that takes code a file and each endpoint to its server', { skip: skipNoApi }, () => {
  const catalog = catalogOf()
  const { doc, ids } = design(catalog)
  const plan = planFiles(doc, catalog, judge, emptyFiles())
  const file = (id) => plan.doc.nodes.find((n) => n.id === id).file
  assert.deepEqual(plan.created.length, 4)
  assert.equal(plan.doc.nodes.find((n) => n.id === ids.lb).file, undefined)
  assert.equal(plan.doc.nodes.find((n) => n.id === ids.c1).file, undefined)
  // the read that uses the cache goes to the server that reaches it; the write goes to the other, as no endpoint used it yet
  assert.match(plan.files.files[file(ids.a)], /@app\.get\("\/links\/\{code\}"\)\ndef open_link\(code: str\):/)
  assert.doesNotMatch(plan.files.files[file(ids.a)], /create_link/)
  assert.match(plan.files.files[file(ids.b)], /@app\.post\("\/links"\)\ndef create_link\(url: str, alias: str\):/)
  assert.match(plan.files.files[file(ids.b)], /409 alias_taken/)
  assert.match(plan.files.files[file(ids.b)], /Response 200: Link\n {6}code: str\n {6}url: str/)
  assert.match(plan.files.files[file(ids.b)], /^from katta import app, HTTPException\n/)
  assert.match(plan.files.files[file(ids.a)], /^from katta import app, HTTPException\n/)
  // a body of only a docstring, so nothing is written yet
  assert.equal(notWritten(plan.doc, catalog, judge, plan.files).length, 2)
  assert.match(plan.files.files[file(ids.cache)], /Cache\(ttl_seconds=300/)
  assert.match(plan.files.files[file(ids.db)], /# class Orders\(Table\):/)
  // the stubs are valid for the checker: no errors, and they are found by route and not written
  const fns = functionsOf(plan.files.files[file(ids.a)])
  assert.deepEqual(fns.map((f) => [f.name, f.written, f.routes[0].method]), [['open_link', false, 'GET']])
})

test('pressing it again changes nothing, and the same references come back', { skip: skipNoApi }, () => {
  const catalog = catalogOf()
  const first = planFiles(design(catalog).doc, catalog, judge, emptyFiles())
  const again = planFiles(first.doc, catalog, judge, first.files)
  assert.equal(again.doc, first.doc)
  assert.equal(again.files, first.files)
  assert.deepEqual(again.created, [])
})

test('an endpoint written under another function name is found by route and never added again', { skip: skipNoApi }, () => {
  const catalog = catalogOf()
  const first = planFiles(design(catalog).doc, catalog, judge, emptyFiles())
  const aPath = first.doc.nodes.find((n) => n.component === 'server').file
  const text = 'from katta import app\n\n@app.get("/links/{code}")\ndef lookup(code: str):\n    return {"code": code}\n'
  const files = { ...first.files, files: { ...first.files.files, [aPath]: text } }
  assert.deepEqual(locate(files, endpointsOf(judge)[0]), { path: aPath, line: 4, written: true })
  const again = planFiles(first.doc, catalog, judge, files)
  assert.equal(again.files.files[aPath], text)
  assert.equal(again.offers.length, 0)
  assert.deepEqual(notWritten(again.doc, catalog, judge, again.files).map((e) => e.name), ['create_link'])
})

test('a new server after the reader edited a file gets an offer, never a rewrite', { skip: skipNoApi }, () => {
  const catalog = catalogOf()
  const { doc, ids } = design(catalog)
  const first = planFiles(doc, catalog, judge, emptyFiles())
  const bPath = first.doc.nodes.find((n) => n.id === ids.b).file
  // the reader edits the file of the write server; then the design drops that server and the write goes to the other
  const edited = { ...first.files, files: { ...first.files.files, [bPath]: first.files.files[bPath] + '\n# my notes\n' } }
  const without = d.removeNode(first.doc, ids.b).doc
  const back = planFiles(without, catalog, judge, edited)
  // the code is kept and listed as unused
  assert.equal(back.files.files[bPath].endsWith('# my notes\n'), true)
  assert.deepEqual(lldView(back.doc, catalog, judge, back.files).unused, [bPath])
  // the endpoint is already in that unused file, so it is not added again; but it is not written either
  assert.equal(back.offers.length, 0)
  assert.match(back.files.files[bPath], /def create_link/)
})

test('an edited file is offered the endpoint, and "Add it here" puts it at the end with its import', { skip: skipNoApi }, () => {
  const catalog = catalogOf()
  const { doc, ids } = design(catalog)
  // the design starts with only the read server; the reader writes a helper in its file
  const small = d.removeNode(d.removeNode(doc, ids.b).doc, ids.a).doc
  let withA = d.addNode(small, 'server', [0, 0])
  let docA = withA.doc
  docA = d.connect(docA, ids.lb, withA.id).doc
  docA = d.connect(docA, withA.id, ids.db).doc
  const first = planFiles(docA, catalog, judge, emptyFiles())
  const aPath = first.doc.nodes.find((n) => n.id === withA.id).file
  const mine = 'from katta import call\n\ndef helper():\n    return 1\n'
  const files = { ...first.files, files: { ...first.files.files, [aPath]: mine } }
  // a second pass: the file is the reader's, so the stubs that were not in it are offered
  const next = planFiles(first.doc, catalog, judge, files)
  assert.equal(next.files.files[aPath], mine)
  assert.deepEqual(next.offers.map((o) => [o.path, o.endpoints.map((e) => e.name)]), [[aPath, ['open_link', 'create_link']]])
  const added = addEndpoints(next.files, aPath, next.offers[0].endpoints, judge)
  assert.match(added.files[aPath], /^from katta import app, HTTPException\nfrom katta import call/)
  assert.ok(added.files[aPath].includes('def helper():\n    return 1'), 'the reader\'s code stays')
  assert.match(added.files[aPath], /def create_link\(url: str, alias: str\):/)
})

test('parts sharing a file stay sharing it, and a part with a file keeps it', { skip: skipNoApi }, () => {
  const catalog = catalogOf()
  const { doc, ids } = design(catalog)
  let shared = d.setNodeFile(d.setNodeFile(doc, ids.a, 'api.py').doc, ids.b, 'api.py').doc
  const plan = planFiles(shared, catalog, judge, emptyFiles())
  assert.equal(plan.doc.nodes.find((n) => n.id === ids.a).file, 'api.py')
  assert.equal(plan.doc.nodes.find((n) => n.id === ids.b).file, 'api.py')
  assert.equal(plan.created.includes('api.py'), false)
  assert.match(plan.files.files['api.py'], /def open_link/)
  assert.match(plan.files.files['api.py'], /def create_link/)
})

test('a worker gets an empty handler for each topic it receives from', { skip: skipNoApi }, () => {
  const catalog = catalogOf()
  let { doc, ids } = design(catalog)
  const q = d.addNode(doc, 'queue', [0, 0])
  const w = d.addNode(q.doc, 'worker', [0, 0])
  doc = d.connect(d.connect(w.doc, ids.b, q.id).doc, q.id, w.id).doc
  const plan = planFiles(doc, catalog, judge, emptyFiles())
  const qFile = plan.doc.nodes.find((n) => n.id === q.id).file
  const wFile = plan.doc.nodes.find((n) => n.id === w.id).file
  // the topic is named by its folder (`queue`), not by its file (`queue/main.py`)
  const q1 = stemOf(qFile)
  assert.equal(q1, qFile.split('/')[0])
  assert.equal(plan.files.files[wFile], `from katta import on\n\n\n@on("${q1}")\ndef on_${q1}(msg):\n    """A message from ${q1} arrives here."""\n`)
  assert.equal(plan.files.files[qFile].includes('Topic('), true)
})

test('an endpoint no server can reach is listed as not connected', { skip: skipNoApi }, () => {
  const catalog = catalogOf()
  const { doc, ids } = design(catalog)
  const cut = d.removeEdge(doc, ids.lb, ids.b).doc
  const noA = d.removeNode(cut, ids.a).doc
  const plan = planFiles(noA, catalog, judge, emptyFiles())
  const view = lldView(plan.doc, catalog, judge, plan.files)
  assert.deepEqual(view.endpoints.filter((r) => r.unreached).map((r) => r.ep.name), ['open_link', 'create_link'])
  assert.deepEqual(plan.unreached, ['open_link', 'create_link'])
  assert.equal(view.noCode.length, 3)
})

test('written means a body beyond a docstring or pass, found by route or by contract name', () => {
  const f = functionsOf('@app.post("/links")\ndef make(url: str):\n    """doc"""\n    pass\n\ndef open_link(code: str):\n    return code\n\n@app.get("/x")\nasync def other():\n    ...\n')
  assert.deepEqual(f.map((x) => [x.name, x.written, x.routes.length]), [['make', false, 1], ['open_link', true, 0], ['other', false, 1]])
  assert.equal(isWritten('x', 'service', judge), true)
})

test('the open screen is remembered per problem and survives a blocked storage', () => {
  const store = new Map()
  const s = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v), removeItem: (k) => store.delete(k) }
  assert.equal(readScreen(s, 'a'), 'hld')
  writeScreen(s, 'a', 'lld')
  assert.equal(readScreen(s, 'a'), 'lld')
  assert.equal(readScreen(s, 'b'), 'hld')
  writeScreen(s, 'a', 'hld')
  assert.equal(store.size, 0)
  const bad = { getItem: () => { throw new Error('x') }, setItem: () => { throw new Error('x') } }
  assert.equal(readScreen(bad, 'a'), 'hld')
  assert.equal(writeScreen(bad, 'a', 'lld'), false)
})

// The referee: the HLD judge's own pick on the same design, from the API checkout's core
test('the server pick is the judge core\'s own (needs API_DIR)', { skip: skipNoApi }, () => {
  const require = createRequire(path.join(API_DIR, 'backend/package.json'))
  const { loadComponents } = require(path.join(API_DIR, 'backend/services/componentStore.js'))
  const loaded = loadComponents(path.join(API_DIR, 'content/components.json'))
  const core = { ...require(path.join(API_DIR, 'backend/judge/core/parts.js')), ...require(path.join(API_DIR, 'backend/judge/core/hld.js')) }
  const catalog = catalogOf()
  for (const arrange of [(x) => x, (x) => ({ ...x, nodes: [...x.nodes].sort((p, q) => (p.component === 'server' ? 1 : 0) - (q.component === 'server' ? 1 : 0)) })]) {
    const { doc } = design(catalog)
    const plan = planFiles(arrange(doc), catalog, judge, emptyFiles())
    const { served } = serverFor(plan.doc, catalog, judge)
    const canvas = core.hldCanvas(d.toSaveable(plan.doc, catalog), loaded.lookup)
    const layout = core.buildLayout(canvas, loaded.lookup)
    const { raws } = core.hldProfiles({ judge, layout })
    // the judge names a part by its folder, so the file the page picks is the first file of that folder
    for (const [name, file] of served) assert.equal(raws.get(name).part, stemOf(file), name)
    assert.equal(served.size, 2)
  }
})
