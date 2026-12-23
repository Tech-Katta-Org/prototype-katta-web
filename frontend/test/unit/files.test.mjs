import test from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import path from 'node:path'
import * as f from '../../src/problem/files.js'
import { fileKindOf, buildCatalog } from '../../src/canvas/catalog.js'
import * as d from '../../src/canvas/doc.js'
import { API_DIR, skipNoApi } from '../helpers.mjs'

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
  assert.equal(f.LLD_PATH_REGEX.source, w.LLD_PATH_REGEX.source)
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

// why: the card names the part as the reader did, else by what it is
test('cardTitle: the part\'s label, else its component\'s title', () => {
  assert.equal(f.cardTitle({ label: 'Order service' }, 'Server'), 'Order service')
  assert.equal(f.cardTitle({}, 'Server'), 'Server')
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
