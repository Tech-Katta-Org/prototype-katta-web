// Folders on the LLD screen (API JUDGE.md 3.4), the per-endpoint results of a Run (5.8) and the rules of "Try an endpoint" (5.9). Every rule here is pure code, so
// nothing needs a browser. Intent: new code goes into a folder per part; code written before stays exactly where it is; and what the tab sends is what the core reads.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import * as d from '../../src/canvas/doc.js'
import { buildCatalog } from '../../src/canvas/catalog.js'
import { FILE_PATH_REGEX } from '../../src/canvas/doc.js'
import { PATH_REGEX, addHelper, baseOf, emptyFiles, entryFileFor, folderOf, isHelper, kindOfPath, normaliseFiles, pathProblem, partsOfPath, renameFile, stemOf, suggestName, suggestPath } from '../../src/problem/files.js'
import { lldView, locate, planFiles } from '../../src/problem/lld.js'
import { allFiles, flattenTree, treeNodes } from '../../src/problem/lldLayout.js'
import { endpointMark, endpointStates, fileState, incompleteTitle, stagesOf, toneOf, verdictTitle } from '../../src/problem/result.js'
import { MAX_STEPS, addStep, defaultOf, exampleArgs, exampleText, flushStep, isDuration, kindOf, moveStep, newestFirst, parseArgs, requestStep, restartStep, routeLabels, statusTone, stepTitle, stopErrors, touchedText } from '../../src/problem/tryEndpoint.js'
import { createRunner } from '../../src/judge/client.js'
import { endpointsOf } from '../../src/problem/lld.js'
import { API_DIR, skipNoApi } from '../helpers.mjs'

// the url-shortener's contract, as the judge file gives it (names, parameters, example calls in a visible test)
const judge = {
  types: { Link: { code: 'str', url: 'str' } },
  clients: [{ id: 'customer_app', title: "Customer's phone" }, { id: 'marketing_tool', title: 'Marketing tool' }],
  functions: [
    { name: 'open_link', client: 'customer_app', params: ['code: str'], returns: 'Link', share: 0.99, latencyMs: 100, hitRatio: 0.95, hld: { read: 1, cget: 1, cset: 1 }, http: { method: 'GET', path: '/links/{code}', status: 200, errors: [] } },
    { name: 'create_link', client: 'marketing_tool', params: ['url: str', 'alias: str', 'expires_in_s: int'], returns: 'Link', share: 0.01, latencyMs: 200, hld: { read: 2, write: 1 }, http: { method: 'POST', path: '/links', status: 200, errors: [] } },
  ],
  correctness: [
    { id: 'hidden-one', hidden: true, steps: [{ call: 'create_link', args: ['https://secret.example', 'x', 1] }] },
    { id: 'chain', steps: [{ call: 'create_link', args: ['https://zotato.example/a', '', 0], as: 'l' }, { call: 'open_link', args: ['$l.code'] }] },
  ],
}

const catalogOf = () => buildCatalog(JSON.parse(readFileSync(path.join(API_DIR, 'content/components.json'), 'utf8')))
const design = (catalog) => {
  let doc = d.emptyDoc()
  const add = (component, label) => {
    const r = d.addNode(doc, component, [0, 0])
    doc = r.doc
    if (label) doc = d.setNodeLabel(doc, r.id, label).doc
    return r.id
  }
  const c1 = add('client')
  const c2 = add('client')
  doc = d.setNodeApp(doc, c1, 'customer_app').doc
  doc = d.setNodeApp(doc, c2, 'marketing_tool').doc
  const a = add('server', 'Link server')
  const cache = add('cache', 'Link cache')
  const db = add('sql-database', 'Link db')
  ;[[c1, a], [c2, a], [a, cache], [a, db]].forEach(([x, y]) => { doc = d.connect(doc, x, y).doc })
  return { doc, ids: { c1, c2, a, cache, db } }
}

// ---- the path rule ----

test('a file path is one name, or one folder and one name: the API\'s own rule', () => {
  // the same source text as models/Workspace.js FILE_PATH_REGEX, so the page never refuses what the server takes or the other way
  const api = '^[a-z][a-z0-9_]{0,40}(\\/[a-z][a-z0-9_]{0,40})?\\.py$'
  assert.equal(PATH_REGEX.source, api)
  assert.equal(FILE_PATH_REGEX.source, api)
  for (const ok of ['a.py', 'link_server.py', 'link_server/routes.py', 'a/b.py']) assert.ok(PATH_REGEX.test(ok), ok)
  for (const bad of ['', 'a', 'a.txt', 'A.py', '1a.py', 'a/b/c.py', '/a.py', 'a//b.py', '../a.py', 'a/.py', 'a b.py', `${'x'.repeat(42)}.py`, `a/${'x'.repeat(42)}.py`]) assert.equal(PATH_REGEX.test(bad), false, bad)
})

test('a saved file in a folder is kept when the files are read, and a bad path is still dropped', () => {
  const got = normaliseFiles({ files: { 'link_server/routes.py': 'x', 'link_server.py': 'y', 'a/b/c.py': 'z' }, notes: {} })
  assert.deepEqual(Object.keys(got.files).sort(), ['link_server.py', 'link_server/routes.py'])
})

test('the name of a part is its folder, or the file name without .py for a flat file', () => {
  assert.equal(stemOf('link_server/routes.py'), 'link_server')
  assert.equal(stemOf('link_server.py'), 'link_server')
  assert.equal(folderOf('link_server/routes.py'), 'link_server')
  assert.equal(folderOf('link_server.py'), '')
  assert.equal(baseOf('link_server/routes.py'), 'routes.py')
  assert.equal(baseOf('link_server.py'), 'link_server.py')
})

// ---- the names of new files ----

test('the first file of a folder is named by the kind of part', () => {
  assert.equal(entryFileFor('service'), 'routes.py')
  assert.equal(entryFileFor('schema'), 'tables.py')
  assert.equal(entryFileFor('cache'), 'cache.py')
  assert.equal(entryFileFor('topic'), 'main.py')
  assert.equal(entryFileFor('schedule'), 'main.py')
  assert.equal(suggestPath('Link server', new Set(), 'service'), 'link_server/routes.py')
  assert.equal(suggestPath('Link db', new Set(), 'schema'), 'link_db/tables.py')
  assert.equal(suggestPath('Link cache', new Set(), 'cache'), 'link_cache/cache.py')
  assert.equal(suggestPath('Email queue', new Set(), 'topic'), 'email_queue/main.py')
  assert.equal(suggestPath('', new Set(), 'service'), 'service/routes.py')
})

test('a folder name already used by a folder or by a flat file gets a number, so nothing is overwritten', () => {
  assert.equal(suggestPath('Link server', new Set(['link_server/routes.py']), 'service'), 'link_server_2/routes.py')
  // the judge refuses a flat file and a folder with one name, so a flat draft's name counts too
  assert.equal(suggestPath('Link server', new Set(['link_server.py']), 'service'), 'link_server_2/routes.py')
  assert.equal(suggestPath('Link server', new Set(['link_server.py', 'link_server_2/routes.py']), 'service'), 'link_server_3/routes.py')
  // a name that is a valid path every time
  assert.ok(PATH_REGEX.test(suggestPath('A very long name '.repeat(8), new Set(), 'service')))
  // flat names for the other problems are as they were
  assert.equal(suggestName('Link server', new Set(), 'service'), 'link_server.py')
  assert.equal(suggestName('Link server', new Set(['link_server.py']), 'service'), 'link_server_2.py')
})

// ---- the rules for giving a part a folder ----

test('a part may not share a folder with another first file, or a name with a flat file', () => {
  const catalog = catalogOf()
  const { doc, ids } = design(catalog)
  const withFile = (id, file) => ({ ...doc, nodes: doc.nodes.map((n) => (n.id === id ? { ...n, file } : n)) })
  const one = withFile(ids.a, 'link_server/routes.py')
  assert.equal(pathProblem(one, catalog, ids.a, 'link_server/routes.py'), null)
  // the cache may not take a file in the server's folder
  assert.match(pathProblem(one, catalog, ids.cache, 'link_server/cache.py'), /link_server\/ already starts with link_server\/routes\.py/)
  // nor a flat file of the folder's name
  assert.match(pathProblem(one, catalog, ids.cache, 'link_server.py'), /cannot share a name/)
  assert.match(pathProblem(withFile(ids.a, 'link_cache.py'), catalog, ids.cache, 'link_cache/cache.py'), /cannot share a name/)
  // a bad path says the rule, with the folder in it
  assert.match(pathProblem(one, catalog, ids.cache, 'a/b/c.py'), /folder\/name\.py/)
})

test('renaming keeps the folder, and refuses another one or a name taken', () => {
  const catalog = catalogOf()
  const { doc, ids } = design(catalog)
  const doc2 = { ...doc, nodes: doc.nodes.map((n) => (n.id === ids.a ? { ...n, file: 'link_server/routes.py' } : n)) }
  const files = { language: 'python', files: { 'link_server/routes.py': 'code', 'link_server/codes.py': 'helper' }, notes: {} }
  const r = renameFile(doc2, files, 'link_server/routes.py', 'main.py')
  assert.equal(r.doc.nodes.find((n) => n.id === ids.a).file, 'link_server/main.py')
  assert.equal(r.files.files['link_server/main.py'], 'code')
  assert.equal(Object.hasOwn(r.files.files, 'link_server/routes.py'), false)
  assert.equal(r.files.files['link_server/codes.py'], 'helper')
  assert.match(renameFile(doc2, files, 'link_server/routes.py', 'other/routes.py').error, /keeps its folder/)
  assert.match(renameFile(doc2, files, 'link_server/routes.py', 'codes.py').error, /already exists/)
  assert.match(renameFile(doc2, files, 'link_server/routes.py', 'Bad Name').error, /lower case/)
  // a flat file stays flat
  const flat = { ...doc, nodes: doc.nodes.map((n) => (n.id === ids.a ? { ...n, file: 'link_server.py' } : n)) }
  assert.equal(renameFile(flat, { files: { 'link_server.py': 'x' }, notes: {} }, 'link_server.py', 'api.py').doc.nodes.find((n) => n.id === ids.a).file, 'api.py')
  assert.match(renameFile(flat, { files: { 'link_server.py': 'x' }, notes: {} }, 'link_server.py', 'f/api.py').error, /keeps its folder/)
})

test('a new file on a folder is an empty helper with a plain name, never over another file', () => {
  const files = { language: 'python', files: { 'link_server/routes.py': 'code' }, notes: {} }
  const r = addHelper(files, 'link_server', 'codes')
  assert.equal(r.path, 'link_server/codes.py')
  assert.equal(r.files.files['link_server/codes.py'], '')
  assert.equal(r.files.files['link_server/routes.py'], 'code')
  assert.equal(addHelper(files, 'link_server', 'codes.py').path, 'link_server/codes.py')
  assert.match(addHelper(files, 'link_server', 'routes').error, /already exists/)
  assert.match(addHelper(files, 'link_server', 'a/b').error, /without a folder/)
  assert.match(addHelper(files, 'link_server', 'Codes').error, /lower case/)
  assert.match(addHelper(files, 'link_server', '').error, /lower case/)
  const full = { language: 'python', files: Object.fromEntries(Array.from({ length: 40 }, (_, i) => [`f${i}.py`, ''])), notes: {} }
  assert.match(addHelper(full, 'link_server', 'codes').error, /At most 40/)
})

// ---- Go for LLD: new files get folders, saved code stays ----

test('Go for LLD gives a new file its own folder by kind, and the entry path is on the canvas part', { skip: skipNoApi }, () => {
  const catalog = catalogOf()
  const { doc, ids } = design(catalog)
  const plan = planFiles(doc, catalog, judge, emptyFiles())
  const file = (id) => plan.doc.nodes.find((n) => n.id === id).file
  assert.equal(file(ids.a), 'link_server/routes.py')
  assert.equal(file(ids.cache), 'link_cache/cache.py')
  assert.equal(file(ids.db), 'link_db/tables.py')
  for (const p of Object.keys(plan.files.files)) assert.ok(PATH_REGEX.test(p), p)
  // the endpoints are written in the first file, and a second Go changes nothing
  assert.match(plan.files.files['link_server/routes.py'], /def open_link/)
  const again = planFiles(plan.doc, catalog, judge, plan.files)
  assert.equal(again.doc, plan.doc)
  assert.equal(again.files, plan.files)
})

test('an older flat draft keeps working: it is not moved, renamed or rewritten', { skip: skipNoApi }, () => {
  const catalog = catalogOf()
  const { doc, ids } = design(catalog)
  const flatDoc = { ...doc, nodes: doc.nodes.map((n) => (n.id === ids.a ? { ...n, file: 'link_server.py' } : n)) }
  const mine = 'from katta import app\n\n# my own code\n@app.get("/links/{code}")\ndef open_link(code: str):\n    return {"code": code, "url": "x"}\n'
  const files = { language: 'python', files: { 'link_server.py': mine }, notes: {} }
  const plan = planFiles(flatDoc, catalog, judge, files)
  assert.equal(plan.doc.nodes.find((n) => n.id === ids.a).file, 'link_server.py')
  assert.equal(plan.files.files['link_server.py'], mine)
  // only the parts with no file got a folder; the flat name is never taken by a folder
  assert.equal(plan.doc.nodes.find((n) => n.id === ids.cache).file, 'link_cache/cache.py')
  assert.equal(Object.keys(plan.files.files).some((p) => p.startsWith('link_server/')), false)
})

test('a helper is shown under its part, is not an endpoint\'s place, and an unused file is still unused', { skip: skipNoApi }, () => {
  const catalog = catalogOf()
  const { doc, ids } = design(catalog)
  const plan = planFiles(doc, catalog, judge, emptyFiles())
  const files = { ...plan.files, files: { ...plan.files.files, 'link_server/codes.py': '@app.get("/links/{code}")\ndef open_link(code: str):\n    return code\n', 'old_part/routes.py': 'x', 'left.py': 'y' } }
  // the route in a helper does not count: endpoints are written in the first file
  assert.equal(isHelper(plan.doc, 'link_server/codes.py'), true)
  assert.equal(isHelper(plan.doc, 'link_server/routes.py'), false)
  assert.equal(isHelper(plan.doc, 'old_part/routes.py'), false)
  assert.equal(locate(files, endpointsOf(judge)[0], plan.doc).path, 'link_server/routes.py')
  const view = lldView(plan.doc, catalog, judge, files)
  assert.deepEqual(view.files.find((f) => f.path === 'link_server/routes.py').helpers, ['link_server/codes.py'])
  assert.deepEqual(view.unused, ['left.py', 'old_part/routes.py'])
  // the helper takes the part's title, and the part's kind
  assert.equal(partsOfPath(plan.doc, catalog, 'link_server/codes.py')[0].node.id, ids.a)
  assert.equal(kindOfPath(plan.doc, catalog, 'link_server/codes.py'), 'service')
  assert.ok(allFiles(view).some((f) => f.path === 'link_server/codes.py'))
})

test('the tree shows a folder row with the part\'s files and a New file button, but not on unused files', { skip: skipNoApi }, () => {
  const catalog = catalogOf()
  const { doc } = design(catalog)
  const plan = planFiles(doc, catalog, judge, emptyFiles())
  const files = { ...plan.files, files: { ...plan.files.files, 'link_server/codes.py': '', 'left/routes.py': 'y' } }
  const view = lldView(plan.doc, catalog, judge, files)
  const names = new Map(plan.doc.nodes.map((n) => [n.id, n.label || n.id]))
  const nodes = treeNodes(view, names)
  const part = nodes.find((n) => n.kind === 'part' && n.label === 'Link server')
  assert.equal(part.count, 2)
  const folder = part.children[0]
  assert.deepEqual([folder.kind, folder.dir, folder.addable], ['folder', 'link_server', true])
  assert.deepEqual(folder.children.map((c) => c.path), ['link_server/routes.py', 'link_server/codes.py'])
  // endpoints sit under the first file only
  assert.equal(folder.children[0].children.length, 2)
  assert.equal(folder.children[1].children.length, 0)
  const unused = nodes.find((n) => n.id === 'group:unused')
  assert.equal(unused.children[0].addable, false)
  // folders are open by default
  assert.ok(flattenTree(nodes, new Set()).some((r) => r.path === 'link_server/codes.py'))
})

// ---- the result of each endpoint ----

const endpoints = [
  { name: 'open_link', method: 'GET', path: '/links/{code}', state: 'not_written', passed: 0, total: 3 },
  { name: 'create_link', method: 'POST', path: '/links', state: 'passed', passed: 2, total: 2 },
]

test('the endpoints of a result are found by their route, with their counts', () => {
  const m = endpointStates({ endpoints })
  assert.deepEqual(m.get('POST /links'), { state: 'passed', passed: 2, total: 2 })
  assert.equal(m.get('GET /links/{code}').state, 'not_written')
  assert.equal(endpointStates({ verdict: 'Accepted' }).size, 0)
  assert.equal(endpointStates(null).size, 0)
})

test('every state has a glyph and words, so no state is told by colour alone', () => {
  assert.deepEqual(['passed', 'failed', 'not_tested', 'not_written'].map((s) => endpointMark({ state: s, passed: 1, total: 2 }).glyph), ['✓', '✗', '·', '○'])
  assert.equal(endpointMark({ state: 'passed', passed: 2, total: 2 }).words, 'passed, 2 of 2 tests')
  assert.equal(endpointMark({ state: 'not_written', passed: 0, total: 3 }).words, 'not written')
  assert.equal(endpointMark({ state: 'strange' }), null)
})

test('a file\'s mark: any failed endpoint fails it, all passed passes it, anything unwritten leaves it open', () => {
  const s = (state) => ({ state })
  assert.equal(fileState([null, null]), null)
  assert.equal(fileState([s('passed'), s('failed')]).state, 'failed')
  assert.equal(fileState([s('passed'), s('passed')]).state, 'passed')
  assert.equal(fileState([s('passed'), s('not_written')]).state, 'not_written')
  assert.equal(fileState([s('passed'), s('not_tested')]).state, 'not_tested')
  // a file with one endpoint that has no state yet is not passed
  assert.equal(fileState([s('passed'), null]).state, 'not_tested')
})

test('the tree carries each endpoint\'s state and the file\'s mark after a Run', { skip: skipNoApi }, () => {
  const catalog = catalogOf()
  const { doc } = design(catalog)
  const plan = planFiles(doc, catalog, judge, emptyFiles())
  const view = lldView(plan.doc, catalog, judge, plan.files)
  const names = new Map(plan.doc.nodes.map((n) => [n.id, n.label || n.id]))
  const rows = flattenTree(treeNodes(view, names, endpointStates({ endpoints })), new Set())
  const server = rows.find((r) => r.kind === 'file' && r.path === 'link_server/routes.py')
  assert.equal(server.state.state, 'not_written')
  assert.deepEqual(rows.filter((r) => r.kind === 'endpoint').map((r) => r.state && r.state.state).sort(), ['not_written', 'passed'])
  // no result, no marks on files
  assert.equal(flattenTree(treeNodes(view, names), new Set()).find((r) => r.path === 'link_server/routes.py').state, null)
})

test('Incomplete is told in plain words and is neither red nor green', () => {
  const result = { verdict: 'Incomplete', stage: 'run', endpoints }
  assert.equal(toneOf('Incomplete'), 'neutral')
  assert.equal(incompleteTitle(result), 'Not finished: write GET /links/{code}')
  assert.equal(verdictTitle(result), 'Not finished: write GET /links/{code}')
  assert.equal(incompleteTitle({ endpoints: [{ ...endpoints[0] }, { ...endpoints[0], method: 'PUT', path: '/a' }] }), 'Not finished: write GET /links/{code} and PUT /a')
  assert.equal(incompleteTitle({ endpoints: [0, 1, 2].map((i) => ({ ...endpoints[0], path: `/p${i}` })) }), 'Not finished: 3 endpoints to write')
  assert.equal(incompleteTitle({ endpoints: [] }), 'Not finished')
  // other verdicts keep their own word
  assert.equal(verdictTitle({ verdict: 'Accepted' }), 'Accepted')
  assert.deepEqual(stagesOf(result), ['pass', 'pass', 'none', 'none'])
})

// ---- the example request ----

test('the example request is the problem\'s own visible call, else a default of each type', () => {
  const [open, create] = endpointsOf(judge)
  // create_link has a visible call with all values written out; the hidden one is never used
  assert.deepEqual(exampleArgs(create, judge), { url: 'https://zotato.example/a', alias: '', expires_in_s: 0 })
  // open_link's only call uses an earlier answer ("$l.code"), so it falls back to the type
  assert.deepEqual(exampleArgs(open, judge), { code: '' })
  assert.equal(exampleText(open, judge), '{\n  "code": ""\n}')
  const bare = { ...judge, correctness: undefined }
  assert.deepEqual(exampleArgs(create, bare), { url: '', alias: '', expires_in_s: 0 })
})

test('a default of a type: text, numbers, flags, lists, and a record of the problem', () => {
  const types = { Link: { code: 'str', n: 'int' }, Tree: { child: 'Tree' } }
  assert.equal(defaultOf('str', types), '')
  assert.equal(defaultOf('int', types), 0)
  assert.equal(defaultOf('number', types), 0)
  assert.equal(defaultOf('bool', types), false)
  assert.deepEqual(defaultOf('list[str]', types), [])
  assert.deepEqual(defaultOf('dict', types), {})
  assert.deepEqual(defaultOf('Link', types), { code: '', n: 0 })
  // a type that holds itself stops
  assert.ok(defaultOf('Tree', types) !== undefined)
  assert.equal(defaultOf('Nope', types), null)
})

test('what the reader typed is an object or a plain reason', () => {
  assert.deepEqual(parseArgs('{"code": "abc"}'), { args: { code: 'abc' } })
  assert.deepEqual(parseArgs('{}'), { args: {} })
  assert.match(parseArgs('{"code": ').error, /not valid JSON/)
  assert.match(parseArgs('[1]').error, /must be an object/)
  assert.match(parseArgs('"x"').error, /must be an object/)
  assert.match(parseArgs('null').error, /must be an object/)
})

// ---- the session ----

test('a session is a list of steps in the core\'s shape, and the list has a limit', () => {
  assert.deepEqual(requestStep('open_link', { code: 'a' }), { request: { endpoint: 'open_link', args: { code: 'a' } } })
  assert.deepEqual(moveStep(' 2h '), { advance: '2h' })
  assert.deepEqual(flushStep(), { fault: 'flush_caches' })
  assert.deepEqual(restartStep(), { restart: true })
  let steps = []
  for (let i = 0; i < MAX_STEPS; i += 1) steps = addStep(steps, flushStep()).steps
  assert.equal(steps.length, MAX_STEPS)
  assert.match(addStep(steps, flushStep()).error, /at most 50 steps/)
  // adding never changes the list it was given
  const one = [flushStep()]
  addStep(one, restartStep())
  assert.equal(one.length, 1)
})

test('times the core reads, and the words for each step', () => {
  for (const ok of ['30s', '10m', '2h', '1d', '500ms', '1.5h', ' 2h ']) assert.equal(isDuration(ok), true, ok)
  for (const bad of ['', '2', 'h', '2 hours', '-1h', '1w', 'abc']) assert.equal(isDuration(bad), false, bad)
  const eps = endpointsOf(judge)
  assert.equal(stepTitle(requestStep('create_link', {}), eps), 'POST /links')
  assert.equal(stepTitle(requestStep('gone', {}), eps), 'gone')
  assert.equal(stepTitle(moveStep('1h'), eps), 'Move the clock by 1h')
  assert.equal(stepTitle(flushStep(), eps), 'Empty the caches')
  assert.equal(stepTitle(restartStep(), eps), 'Restart the servers')
  assert.deepEqual([requestStep('a', {}), moveStep('1h'), flushStep(), restartStep()].map(kindOf), ['request', 'advance', 'fault', 'restart'])
})

test('the newest answer is first, and the older ones follow it', () => {
  const steps = [requestStep('a', {}), moveStep('1h'), requestStep('b', {})]
  const out = newestFirst(steps, [{ status: 200 }, { ok: true }, { status: 404 }])
  assert.deepEqual(out.map((x) => x.n), [3, 2, 1])
  assert.equal(out[0].answer.status, 404)
  // a short list of answers leaves none, not a crash
  assert.equal(newestFirst(steps, [{ status: 200 }])[0].answer, null)
  assert.deepEqual(newestFirst([], null), [])
})

test('an answer: its colour class, its route through the design and what it touched', () => {
  assert.deepEqual([200, 201, 301, 404, 410, 422, 500, 501].map(statusTone), ['ok', 'ok', 'info', 'warn', 'warn', 'warn', 'bad', 'bad'])
  assert.equal(statusTone(undefined), 'muted')
  const names = new Map([['n1', "Customer's phone"], ['n2', 'Link server']])
  assert.equal(routeLabels(['n1', 'n2', 'n9'], names), "Customer's phone → Link server → n9")
  assert.equal(routeLabels([], names), '')
  assert.equal(routeLabels(undefined, names), '')
  assert.equal(touchedText({ reads: 1, writes: 0, cacheHits: 2, cacheMisses: 1 }), '1 read, 2 cache hits, 1 cache miss')
  assert.equal(touchedText({ reads: 2, writes: 3, cacheHits: 0, cacheMisses: 2 }), '2 reads, 3 writes, 2 cache misses')
  assert.equal(touchedText({ reads: 0, writes: 0, cacheHits: 0, cacheMisses: 0 }), 'touched no store or cache')
})

test('a compile or wiring stop is shown as errors with their file and line', () => {
  const stop = { ok: false, stage: 'compile', errors: [{ message: 'bad', file: 'link_server/routes.py', line: 7, code: 'x' }, { message: 'no file' }] }
  assert.deepEqual(stopErrors(stop), [{ message: 'bad', file: 'link_server/routes.py', line: 7, parts: [] }, { message: 'no file', file: null, line: 0, parts: [] }])
  assert.deepEqual(stopErrors({ ok: true, steps: [] }), [])
  assert.deepEqual(stopErrors(null), [])
})

// ---- the worker side of the tab ----

test('Try sends the steps to a fresh worker with the "try" message and ends it, as a Run does', async () => {
  const made = []
  const makeWorker = () => {
    const w = { sent: [], terminated: false, postMessage: (m) => w.sent.push(m), terminate: () => (w.terminated = true), say: (m) => w.onmessage({ data: m }) }
    made.push(w)
    return w
  }
  const runner = createRunner({ makeWorker, eager: () => false })
  const steps = [requestStep('open_link', { code: 'a' })]
  const p = runner.tryRun({ judge: {}, canvas: {}, files: {}, steps })
  made[0].say({ t: 'ready' })
  await new Promise((r) => setImmediate(r))
  const msg = made[0].sent.find((m) => m.t === 'try')
  assert.deepEqual(msg.steps, steps)
  made[0].say({ t: 'started', id: msg.id })
  made[0].say({ t: 'result', id: msg.id, result: { ok: true, steps: [{ type: 'request', status: 200 }] } })
  assert.deepEqual(await p, { ok: true, steps: [{ type: 'request', status: 200 }] })
  assert.equal(made[0].terminated, true)
  runner.dispose()
})

test('Try that runs too long answers with a stop the tab can show, not a verdict', async () => {
  const made = []
  const timers = []
  const makeWorker = () => {
    const w = { sent: [], postMessage: (m) => w.sent.push(m), terminate() {}, say: (m) => w.onmessage({ data: m }) }
    made.push(w)
    return w
  }
  const runner = createRunner({ makeWorker, eager: () => false, setTimer: (fn) => timers.push(fn), clearTimer() {} })
  const p = runner.tryRun({ judge: {}, canvas: {}, files: {}, steps: [] })
  made[0].say({ t: 'ready' })
  await new Promise((r) => setImmediate(r))
  const { id } = made[0].sent.find((m) => m.t === 'try')
  made[0].say({ t: 'started', id })
  timers[0]()
  const out = await p
  assert.equal(out.ok, false)
  assert.match(out.errors[0].message, /time limit/)
  runner.dispose()
})
