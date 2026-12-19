import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'
import * as f from '../../src/problem/files.js'
import { fileKindOf, buildCatalog } from '../../src/canvas/catalog.js'
import * as d from '../../src/canvas/doc.js'
import { API_DIR, skipNoApi } from '../helpers.mjs'
import { wiredDoc } from '../wired-design.mjs'

// a catalog with the generic blocks the file kinds depend on (role and id), without needing the real content
const cat = buildCatalog({
  categories: [{ id: 'x', title: 'X' }],
  providers: [{ id: 'aws', title: 'AWS' }],
  components: [
    { id: 'client', title: 'Client', category: 'x', provider: null, block: null, role: 'source', props: [] },
    { id: 'scheduler', title: 'Scheduler', category: 'x', provider: null, block: null, role: 'source', props: [] },
    { id: 'server', title: 'Server', category: 'x', provider: null, block: null, role: 'compute', props: [] },
    { id: 'sql-database', title: 'SQL database', category: 'x', provider: null, block: null, role: 'store', props: [] },
    { id: 'cache', title: 'Cache', category: 'x', provider: null, block: null, role: 'cache', props: [] },
    { id: 'queue', title: 'Queue', category: 'x', provider: null, block: null, role: 'queue', props: [] },
    { id: 'pubsub', title: 'Pub/Sub', category: 'x', provider: null, block: null, role: 'fanout', props: [] },
    { id: 'data-pipeline', title: 'Data pipeline', category: 'x', provider: null, block: null, role: 'fanout', props: [] },
    { id: 'load-balancer', title: 'Load balancer', category: 'x', provider: null, block: null, role: 'proxy', props: [] },
    { id: 'external-service', title: 'External service', category: 'x', provider: null, block: null, role: 'sink', props: [] },
    { id: 'aws.rds', title: 'RDS', category: 'x', provider: 'aws', block: 'sql-database', props: undefined },
  ],
})

// builds a canvas from [id, component, extra] rows
const canvas = (rows, edges = []) => ({ v: 1, nodes: rows.map(([id, component, extra]) => ({ id, component, pos: [0, 0, 0], ...extra })), groups: [], edges: edges.map(([from, to]) => ({ from, to })) })

test('the file kind of a part follows its block role, and a cloud service follows the block it fills', () => {
  const kinds = Object.fromEntries(['client', 'scheduler', 'server', 'sql-database', 'cache', 'queue', 'pubsub', 'data-pipeline', 'load-balancer', 'external-service', 'aws.rds'].map((id) => [id, cat.fileKind(id)]))
  assert.deepEqual(kinds, { client: null, scheduler: 'schedule', server: 'service', 'sql-database': 'schema', cache: 'cache', queue: 'topic', pubsub: 'topic', 'data-pipeline': null, 'load-balancer': null, 'external-service': null, 'aws.rds': 'schema' })
  assert.equal(cat.fileKind('nope'), null)
  assert.equal(fileKindOf(null), null)
})

test('the limits and the path pattern are the server\'s (needs API_DIR)', { skip: skipNoApi }, () => {
  const require = createRequire(path.join(API_DIR, 'backend/package.json'))
  const w = require(path.join(API_DIR, 'backend/models/Workspace.js'))
  assert.equal(f.FILE_LIMITS.files, w.MAX_FILES)
  assert.equal(f.FILE_LIMITS.fileBytes, w.MAX_FILE_BYTES)
  assert.equal(f.FILE_LIMITS.totalBytes, w.MAX_FILES_TOTAL_BYTES)
  assert.equal(f.FILE_LIMITS.noteBytes, w.MAX_NOTE_BYTES)
  assert.equal(f.FILE_LIMITS.notesBytes, w.MAX_NOTES_TOTAL_BYTES)
  assert.equal(f.PATH_REGEX.source, w.FILE_PATH_REGEX.source)
  assert.equal(d.FILE_PATH_REGEX.source, w.FILE_PATH_REGEX.source)
})

test('the canonical copy is what the real validator stores (needs API_DIR)', { skip: skipNoApi }, () => {
  const require = createRequire(path.join(API_DIR, 'backend/package.json'))
  const { validateFiles } = require(path.join(API_DIR, 'backend/models/Files.js'))
  const doc = { language: 'python', files: { 'b.py': 'x = 1\n', 'a.py': 'def f():\n    return 1\n' }, notes: { n2: 'two', n1: 'one', n3: '' } }
  const real = validateFiles(f.canonicalFiles(doc))
  assert.equal(real.error, undefined)
  // saving what the server stored changes nothing, so an unchanged copy is never sent again
  assert.equal(f.filesFingerprint(real.doc), f.filesFingerprint(doc))
  assert.equal(JSON.stringify(f.canonicalFiles(doc)), real.text)
})

test('normaliseFiles drops what the server would refuse and never throws on junk', () => {
  assert.deepEqual(f.normaliseFiles(null), f.emptyFiles())
  assert.deepEqual(f.normaliseFiles('x'), f.emptyFiles())
  const n = f.normaliseFiles({ files: { 'ok.py': 'a', 'Bad.py': 'b', 'no_ext': 'c', 'num.py': 5 }, notes: { n1: 'x', n2: 3 } })
  assert.deepEqual(n.files, { 'ok.py': 'a' })
  assert.deepEqual(n.notes, { n1: 'x' })
})

test('the comparable text ignores key order and empty notes, so an unchanged copy is not a change', () => {
  const a = { language: 'python', files: { 'b.py': '1', 'a.py': '2' }, notes: { n1: 'x', n2: '' } }
  const b = { language: 'python', files: { 'a.py': '2', 'b.py': '1' }, notes: { n1: 'x' } }
  assert.equal(f.filesFingerprint(a), f.filesFingerprint(b))
  assert.notEqual(f.filesFingerprint(a), f.filesFingerprint({ ...b, files: { ...b.files, 'a.py': '3' } }))
})

test('forSave keeps only the notes of parts still on the canvas', () => {
  const files = { language: 'python', files: {}, notes: { n1: 'keep', gone: 'drop' } }
  assert.deepEqual(f.forSave(files, canvas([['n1', 'server']])).notes, { n1: 'keep' })
})

test('stripControl removes what the server refuses and keeps tab, newline and carriage return', () => {
  const r = f.stripControl('a\u0000b\u000cc\td\ne\rf\u007fg')
  assert.equal(r.text, 'abc\td\ne\rfg')
  assert.equal(r.removed, 3)
  assert.equal(f.stripControl('plain').removed, 0)
})

test('checkFiles names the first limit broken, in bytes', () => {
  assert.equal(f.checkFiles(f.emptyFiles()), null)
  assert.match(f.checkFiles({ files: { 'a.py': 'x'.repeat(f.FILE_LIMITS.fileBytes + 1) } }), /a\.py is over 20 KB/)
  // 3 bytes per euro sign: characters would pass, bytes do not
  assert.match(f.checkFiles({ files: { 'a.py': '€'.repeat(7000) } }), /over 20 KB/)
  const many = Object.fromEntries(Array.from({ length: 41 }, (_, i) => [`f${i}.py`, '']))
  assert.match(f.checkFiles({ files: many }), /At most 40 files/)
  const big = Object.fromEntries(Array.from({ length: 11 }, (_, i) => [`f${i}.py`, 'x'.repeat(f.FILE_LIMITS.fileBytes)]))
  assert.match(f.checkFiles({ files: big }), /All files together/)
  assert.match(f.checkFiles({ notes: { n1: 'x'.repeat(2049) } }), /description is over 2 KB/)
  const notes = Object.fromEntries(Array.from({ length: 21 }, (_, i) => [`n${i}`, 'x'.repeat(2048)]))
  assert.match(f.checkFiles({ notes }), /descriptions together/)
})

test('clipBytes cuts at a character boundary', () => {
  assert.equal(f.clipBytes('abc', 10), 'abc')
  assert.equal(f.clipBytes('€€€', 7), '€€')
  assert.equal(f.byteSize(f.clipBytes('é'.repeat(3000), 2048)) <= 2048, true)
})

test('suggestName: the label as a file name, unique, always valid', () => {
  assert.equal(f.suggestName('Order service', new Set()), 'order_service.py')
  assert.equal(f.suggestName('Order service', new Set(['order_service.py'])), 'order_service_2.py')
  assert.equal(f.suggestName('Café  Menü!', new Set()), 'cafe_menu.py')
  assert.equal(f.suggestName('', new Set(), 'service'), 'service.py')
  assert.equal(f.suggestName('123 go', new Set(), 'service'), 'service_123_go.py')
  assert.equal(f.suggestName('!!!', new Set()), 'part.py')
  const long = f.suggestName('x'.repeat(100), new Set())
  assert.match(long, f.PATH_REGEX)
  for (const label of ['Order service', 'a', '__init__', 'ÄÖÜ', 'x'.repeat(90)]) assert.match(f.suggestName(label, new Set(['a.py'])), f.PATH_REGEX)
})

test('sharing: compute parts may share a file, every other kind needs its own', () => {
  const doc = canvas([['a', 'server', { file: 'svc.py' }], ['b', 'server'], ['c', 'sql-database', { file: 'db.py' }], ['e', 'sql-database']])
  assert.equal(f.pathProblem(doc, cat, 'b', 'svc.py'), null)
  assert.match(f.pathProblem(doc, cat, 'e', 'db.py'), /already belongs to c/)
  assert.match(f.pathProblem(doc, cat, 'b', 'db.py'), /already belongs to c/)
  assert.match(f.pathProblem(doc, cat, 'b', 'Bad.py'), /lower case/)
  assert.match(f.pathProblem(doc, cat, 'zzz', 'x.py'), /no file/)
  assert.deepEqual(f.shareableServiceFiles(doc, cat, 'b'), ['svc.py'])
  assert.deepEqual(f.shareableServiceFiles(doc, cat, 'a'), [])
})

// why: the canvas tags a part "Code left" until real code replaces the template (#143); only parts with a file kind can be tagged, and a template, blanks or a
// missing file all count as not written, so the tag never claims code is done when it is not
test('codeLeft: parts with code still to write, and isWritten agrees with it', () => {
  const judge = { templates: { service: '# service template\n', schema: '# schema template\n' } }
  const doc = canvas([
    ['a', 'server'],
    ['b', 'server', { file: 'svc.py' }],
    ['c', 'sql-database', { file: 'db.py' }],
    ['d', 'cache', { file: 'cache.py' }],
    ['e', 'client'],
    ['g', 'data-pipeline'],
    ['h', 'load-balancer'],
    ['i', 'server', { file: 'svc.py' }],
  ])
  const files = { language: 'python', files: { 'svc.py': '# service template\n', 'db.py': 'TABLE = 1\n', 'cache.py': '  \n' }, notes: {} }
  assert.deepEqual([...f.codeLeft(doc, cat, files, judge)].sort(), ['a', 'b', 'd', 'i'])
  // writing the shared service file clears both parts that run it
  const written = { ...files, files: { ...files.files, 'svc.py': 'def handle(req):\n    return 1\n' } }
  assert.deepEqual([...f.codeLeft(doc, cat, written, judge)].sort(), ['a', 'd'])
  // no judge file (a problem without templates): an empty file is still not written, any text is
  assert.equal(f.isWritten('', 'service', null), false)
  assert.equal(f.isWritten(undefined, 'service', null), false)
  assert.equal(f.isWritten('x = 1', 'service', null), true)
  assert.equal(f.isWritten('# service template\n', 'service', judge), false)
  // an extra Enter, CRLF or trailing spaces do not make a template written
  assert.equal(f.isWritten('# service template\r\n\n  ', 'service', judge), false)
  assert.deepEqual([...f.codeLeft(canvas([]), cat, f.emptyFiles(), judge)], [])
})

test('attachFile makes the file from the template, but never overwrites existing code', () => {
  const doc = canvas([['a', 'server']])
  const r = f.attachFile(doc, cat, f.emptyFiles(), 'a', 'svc.py', '# template\n')
  assert.equal(r.doc.nodes[0].file, 'svc.py')
  assert.equal(r.files.files['svc.py'], '# template\n')
  const again = f.attachFile(canvas([['b', 'server']]), cat, { ...r.files, files: { 'svc.py': 'mine' } }, 'b', 'svc.py', '# template\n')
  assert.equal(again.files.files['svc.py'], 'mine')
  assert.ok(f.attachFile(doc, cat, f.emptyFiles(), 'a', 'bad name', '').error)
  const full = f.emptyFiles()
  for (let i = 0; i < 40; i += 1) full.files[`f${i}.py`] = ''
  assert.match(f.attachFile(doc, cat, full, 'a', 'new.py', '').error, /At most 40/)
})

test('detachFile drops the text only when no other part runs the file', () => {
  const files = { language: 'python', files: { 'svc.py': 'x' }, notes: {} }
  const shared = canvas([['a', 'server', { file: 'svc.py' }], ['b', 'server', { file: 'svc.py' }]])
  const one = f.detachFile(shared, files, 'a')
  assert.equal(one.doc.nodes[0].file, undefined)
  assert.equal(one.files.files['svc.py'], 'x')
  const last = f.detachFile(one.doc, one.files, 'b')
  assert.deepEqual(last.files.files, {})
  // a part with no file changes nothing
  const none = canvas([['a', 'server']])
  assert.equal(f.detachFile(none, files, 'a').doc, none)
})

test('renameFile renames for every part that runs the file and refuses a name that is taken', () => {
  const files = { language: 'python', files: { 'svc.py': 'x', 'other.py': 'y' }, notes: {} }
  const doc = canvas([['a', 'server', { file: 'svc.py' }], ['b', 'server', { file: 'svc.py' }]])
  const r = f.renameFile(doc, files, 'svc.py', 'orders.py')
  assert.deepEqual(r.doc.nodes.map((n) => n.file), ['orders.py', 'orders.py'])
  assert.deepEqual(Object.keys(r.files.files).sort(), ['orders.py', 'other.py'])
  assert.equal(r.files.files['orders.py'], 'x')
  assert.match(f.renameFile(doc, files, 'svc.py', 'other.py').error, /already exists/)
  assert.match(f.renameFile(doc, files, 'svc.py', 'No.py').error, /lower case/)
  assert.equal(f.renameFile(doc, files, 'svc.py', 'svc.py').doc, doc)
})

test('cardTitle: the label, a count for copies, then the file name', () => {
  assert.equal(f.cardTitle({ label: 'Order service' }, 'Server', 2, 'order_service.py'), 'Order service ×2 · order_service.py')
  assert.equal(f.cardTitle({}, 'Server', 0, null), 'Server')
  assert.equal(f.cardTitle({ label: 'Orders' }, 'SQL database', 1, 'orders_db.py'), 'Orders · orders_db.py')
})

test('templateFor reads the judge file and falls back to an empty file', () => {
  const judge = { templates: { service: 'from katta import call\n' } }
  assert.equal(f.templateFor('service', judge), 'from katta import call\n')
  assert.equal(f.templateFor('cache', judge), '')
  assert.equal(f.templateFor('service', null), '')
})

test('the contract: a function is defined when a service file has a top-level def of it', () => {
  const judge = { functions: [{ name: 'get_status' }, { name: 'place_order' }, { name: 'update_status' }] }
  const files = { files: { 'svc.py': 'def get_status(order_id):\n    pass\n\nasync def place_order(x):\n    pass\n', 'other.py': 'def update_status(x): pass\n' } }
  const rows = f.contractStatus(judge, files, ['svc.py'])
  assert.deepEqual(rows.map((r) => [r.name, r.defined]), [['get_status', true], ['place_order', true], ['update_status', false]])
  // a name that only appears in a comment, a string or an indented (nested) def is not a definition
  const tricky = { files: { 'svc.py': '# def get_status(\nx = "def place_order("\nclass A:\n    def update_status(self): pass\n' } }
  assert.deepEqual(f.contractStatus(judge, tricky, ['svc.py']).map((r) => r.defined), [false, false, false])
  assert.deepEqual(f.contractStatus(null, files, ['svc.py']), [])
})

test('filesDiffer lists the files that differ, and the descriptions when only they do', () => {
  const a = { files: { 'a.py': '1', 'b.py': '2' }, notes: { n1: 'x' } }
  const b = { files: { 'a.py': '1', 'b.py': '3', 'c.py': '4' }, notes: { n1: 'x' } }
  assert.deepEqual(f.filesDiffer(a, b), ['b.py', 'c.py'])
  assert.deepEqual(f.filesDiffer(a, { ...a, notes: { n1: 'y' } }), ['descriptions'])
  assert.deepEqual(f.filesDiffer(a, a), [])
})

test('toSaveable keeps file and app only where the server takes them, in its key order', () => {
  const doc = canvas([
    ['a', 'server', { file: 'svc.py', label: 'S', props: undefined }],
    ['b', 'load-balancer', { file: 'lb.py' }], // a proxy has no file
    ['c', 'client', { app: 'customer_app', file: 'c.py' }], // a client has an app but no file
    ['e', 'server', { app: 'customer_app' }], // an app is for clients only
    ['g', 'server', { file: 'Bad.py' }],
  ])
  const out = d.toSaveable(doc, cat)
  assert.deepEqual(out.nodes.map((n) => [n.id, n.file, n.app]), [['a', 'svc.py', undefined], ['b', undefined, undefined], ['c', undefined, 'customer_app'], ['e', undefined, undefined], ['g', undefined, undefined]])
  assert.deepEqual(Object.keys(out.nodes[0]), ['id', 'component', 'pos', 'label', 'file'])
})

test('setNodeFile and setNodeApp check the pattern and clear with null', () => {
  const doc = canvas([['a', 'server']])
  const set = d.setNodeFile(doc, 'a', 'svc.py').doc
  assert.equal(set.nodes[0].file, 'svc.py')
  assert.equal('file' in d.setNodeFile(set, 'a', null).doc.nodes[0], false)
  assert.ok(d.setNodeFile(doc, 'a', '../x.py').error)
  assert.equal(d.setNodeApp(doc, 'a', 'customer_app').doc.nodes[0].app, 'customer_app')
  assert.ok(d.setNodeApp(doc, 'a', 'Not valid').error)
})

test('every real component gets the file kind the judge gives it (needs API_DIR)', { skip: skipNoApi }, () => {
  const require = createRequire(path.join(API_DIR, 'backend/package.json'))
  const { fileKindOf: real } = require(path.join(API_DIR, 'backend/judge/core/parts.js'))
  const { loadComponents } = require(path.join(API_DIR, 'backend/services/componentStore.js'))
  const data = loadComponents(path.join(API_DIR, 'content/components.json')).data
  const catalog = buildCatalog(data)
  let withFile = 0
  for (const c of data.components) {
    const spec = c.provider === null ? c : data.components.find((x) => x.id === c.block)
    // the judge's own lookup is { role, block } of the generic block; the browser's reads the same two facts
    const expected = real({ role: spec.role, block: spec.id })
    assert.equal(catalog.fileKind(c.id), expected, c.id)
    if (expected) withFile += 1
  }
  assert.ok(withFile > 20)
})

// Intent: the page says "design only" exactly when the judge will judge the design alone, through every step from no code to some code, and "Write code" goes to a service
test('isDesignOnly agrees with the judge core, and firstToCode picks a service (needs API_DIR)', { skip: skipNoApi }, async () => {
  const require = createRequire(path.join(API_DIR, 'backend/package.json'))
  const loaded = require(path.join(API_DIR, 'backend/services/componentStore.js')).loadComponents(path.join(API_DIR, 'content/components.json'))
  const { judgeDesign } = require(path.join(API_DIR, 'backend/judge/core/index.js'))
  const real = buildCatalog(loaded.data)
  const judge = JSON.parse(readFileSync(path.join(API_DIR, 'content/judges/url-shortener.json'), 'utf8'))
  const doc = wiredDoc(judge, real)
  const idOf = (c) => doc.nodes.find((n) => n.component === c).id
  const [server, db] = [idOf('server'), idOf('sql-database')]
  const withFile = (base, id, file) => ({ ...base, nodes: base.nodes.map((n) => (n.id === id ? { ...n, file } : n)) })
  const served = withFile(doc, server, 'app.py')
  const template = judge.templates.service
  const cases = [
    ['no code', doc, {}, {}, true],
    ['a description only', doc, {}, { [server]: 'serves links' }, true],
    ['an untouched template', served, { 'app.py': template }, {}, true],
    ['one part coded, the other missing', served, { 'app.py': 'x = 1\n' }, {}, false],
    ['one part coded, the other described', served, { 'app.py': 'x = 1\n' }, { [db]: 'the links' }, true],
  ]
  // Why a host that throws: the design-only path never runs code, so reaching the host at all means the judge went the other way
  const host = new Proxy({}, { get: () => () => { throw new Error('code path') } })
  for (const [name, canvas, files, notes, want] of cases) {
    const doc2 = { language: 'python', files, notes }
    assert.equal(f.isDesignOnly(canvas, real, doc2, judge), want, name)
    const r = await judgeDesign(host, { judge, canvas: d.toSaveable(canvas, real), files: doc2, mode: 'run', lookup: loaded.lookup }).catch(() => ({ hld: false }))
    assert.equal(r.hld === true, want, `the judge: ${name}`)
  }
  assert.equal(f.firstToCode(doc, real, f.emptyFiles(), judge), server)
  assert.equal(f.firstToCode(served, real, { files: { 'app.py': 'x = 1\n' }, notes: {} }, judge), db, 'the service is coded, so the next part')
  assert.equal(f.firstToCode(d.emptyDoc(), real, f.emptyFiles(), judge), null, 'nothing on the canvas takes code')
})
