// The notes and locked settings lines of each file (src/judge2/lld/notes.js, header.js): a note follows the drawing until the reader edits the file, never
// changes what is judged, and every setting of the part's panel is shown from the drawing. Needs the API checkout; skips without it.
import test, { before } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { bundleJudge } from '../../dev/judge-bundle.mjs'
import { buildCatalog } from '../../src/canvas/catalog.js'
import { headerOf, limitLine } from '../../src/judge2/lld/header.js'
import { BLOCKS, ensureFiles, followDrawing, judgeInput, planFiles, startingTexts } from '../../src/judge2/lld/model.js'
import { addNotes, completionsFrom, joinNotes, missingNotes, notesEnd, startingFile, untouched, withNaming, withoutNotes } from '../../src/judge2/lld/notes.js'
import { hashText } from '../../src/judge2/lld/paths.js'
import { contextBefore } from '../../src/problem/monacoBits.js'
import { toDesign } from '../../src/judge2/hld/design.js'
import { isStale, printOf } from '../../src/judge2/lld/sent.js'
import { afterReload, rememberSubmit } from '../../src/judge2/lld/submit.js'
import { API_DIR, hasApi, skipNoApi } from '../helpers.mjs'

const vendor = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../src/judge2/lld/vendor')
const load = (name) => import(pathToFileURL(path.join(vendor, name)).href)

let judge, data, runtime, notes, catalog
// Why one Python for the file: loading it takes seconds
before(async () => {
  if (!hasApi) return
  await bundleJudge({ dir: API_DIR })
  judge = await load('lld-judge.js')
  notes = (await load('lld-page.js')).drawingNotes
  data = (await load('lld-problems.js')).default['url-shortener']
  // the panel's own definition, as the page gets it from GET /v1/components
  const { components } = JSON.parse(readFileSync(path.join(API_DIR, 'content/components.json'), 'utf8'))
  catalog = buildCatalog({ categories: [], providers: [{ id: 'aws', title: 'AWS' }, { id: 'gcp', title: 'Google Cloud' }, { id: 'azure', title: 'Azure' }], components })
  const { loadPyodide } = await import('pyodide')
  const pyodide = await loadPyodide({ env: judge.PYODIDE_ENV, stdout: () => {}, stderr: () => {} })
  runtime = judge.createBrowserRuntime(pyodide, (await load('lld-runtime.js')).default)
})

// A canvas of parts [[id, component, label, props, zone box]] and arrows [[from, to]]; the problem's two callers (n1, n0) enter at the first part
const canvas = (list, arrows, groups = []) => ({
  v: 1,
  groups,
  nodes: [{ id: 'n1', component: 'client', app: 'customer' }, { id: 'n0', component: 'client', app: 'marketing' }, ...list.map(([id, component, label, props, parent]) => ({ id, component, label, ...(props ? { props } : {}), ...(parent ? { parent } : {}) }))],
  edges: [['n1', list[0][0]], ['n0', list[0][0]], ...arrows].map(([from, to]) => ({ from, to })),
})
const empty = { language: 'python', files: {}, notes: {} }
const made = (doc, files = empty) => {
  const drawing = toDesign(doc, catalog, { endpoints: data.problem.endpoints.map((e) => ({ key: `${e.method} ${e.path}`, calledById: e.called_by })) })
  return { drawing, files: ensureFiles(files, doc, catalog.blockOf, drawing, data.problem, notes) }
}
const textOf = (files, stem) => files.files[Object.keys(files.files).find((p) => p.split('/').pop().startsWith(`${stem}.`))]

const BASE = [['n2', 'server', 'web'], ['n3', 'sql-database', 'db']]

test('every file starts with its note as comments in its own style, and they can be told from the code', { skip: skipNoApi }, () => {
  const doc = canvas([...BASE, ['n4', 'cache', 'hot']], [['n2', 'n3'], ['n2', 'n4']])
  const { drawing, files } = made(doc)
  assert.match(textOf(files, 'web'), /^#region Notes: how to call db, hot\. Follows your drawing until you edit this file\n# db: SQL database\n/)
  assert.match(textOf(files, 'db'), /^--region Notes: follows your drawing until you edit this file\n/)
  assert.match(textOf(files, 'web'), /\n#endregion \[unedited [0-9a-z]+\]\n/)
  assert.match(textOf(files, 'db'), /^--region Notes:.*\n-- db\.sql: /)
  assert.match(textOf(files, 'db'), /-- Used by: web\.py, as sql\("db"\)/)
  assert.match(textOf(files, 'hot'), /^#region Notes:/)
  for (const text of Object.values(files.files)) {
    assert.ok(untouched(text), text)
    const blank = withoutNotes(text)
    // the same lines, in the same places; only the comment lines of the note are emptied
    assert.equal(blank.split('\n').length, text.split('\n').length)
    assert.ok(!blank.includes('region'), blank)
    blank.split('\n').forEach((line, i) => line && assert.equal(line, text.split('\n')[i]))
  }
})

// Why as shown (review): the judge was given the file with note lines emptied, and with the block's end line deleted that emptied `#` and `--` lines of the
// reader's own strings, so it ran other code than the editor showed
test('the judge gets every file exactly as the editor shows it', { skip: skipNoApi }, () => {
  const doc = canvas(BASE, [['n2', 'n3']])
  const { drawing, files } = made(doc)
  const cut = (stem, more) => `${textOf(files, stem).replace(/\n(?:#|--)endregion[^\n]*/, '')}\n${more}`
  const mine = { web: cut('web', 'text = """\n# not a comment\n"""\n'), db: cut('db', "INSERT INTO t VALUES ('a\n-- not a comment');\n") }
  const edited = { ...files, files: Object.fromEntries(Object.entries(files.files).map(([p, text]) => [p, mine[p.split('/').pop().split('.')[0]] ?? text])) }
  const input = judgeInput(planFiles(doc, catalog.blockOf, edited), drawing, edited)
  assert.equal(input.files['web.py'], mine.web)
  assert.equal(input.files['db.sql'], mine.db)
  // nor is a broken or foreign block ignored when asking whether a result is old
  for (const text of [mine.web, mine.db, '#region Notes: x\n--y\n#endregion', '#region Notes: x\nb = 2\n#endregion', 'a = 1\n#region Notes: x\n#endregion']) assert.equal(withoutNotes(text), text)
})

test('an untouched file follows the drawing; an edited one is left alone and offered the note', { skip: skipNoApi }, () => {
  const before = canvas([...BASE, ['n4', 'cache', 'hot']], [['n2', 'n3']])
  const first = made(before)
  assert.ok(!textOf(first.files, 'web').includes('hot'))
  const after = canvas([...BASE, ['n4', 'cache', 'hot']], [['n2', 'n3'], ['n2', 'n4']])
  const drawing = made(after).drawing
  const followed = followDrawing(first.files, after, catalog.blockOf, drawing, data.problem, notes)
  assert.match(textOf(followed, 'web'), /# hot: cache \(Redis\)/)
  assert.match(textOf(followed, 'web'), /\nhot = redis\("hot"\)\n/)
  // the same drawing again changes nothing, so the workspace is not saved again
  assert.equal(followDrawing(followed, after, catalog.blockOf, drawing, data.problem, notes), followed)
  // losing the arrow takes the note back out
  assert.equal(textOf(followDrawing(followed, before, catalog.blockOf, first.drawing, data.problem, notes), 'web'), textOf(first.files, 'web'))

  const path = Object.keys(first.files.files).find((p) => p.endsWith('web.py'))
  const edited = { ...first.files, files: { ...first.files.files, [path]: `${first.files.files[path]}mine = 1\n` } }
  const kept = followDrawing(edited, after, catalog.blockOf, drawing, data.problem, notes)
  assert.equal(kept.files[path], edited.files[path])
  const plan = planFiles(after, catalog.blockOf, edited)
  const parts = startingTexts(plan.parts, drawing, data.problem, notes).noteOf('n2').parts
  const offers = missingNotes(edited.files[path], parts)
  assert.deepEqual(offers.map((o) => o.stem), ['hot'])
  const added = addNotes(edited.files[path], offers[0].lines, path)
  assert.match(added, /# hot: cache \(Redis\)[\s\S]*#endregion/)
  assert.ok(added.endsWith('mine = 1\n'))
  assert.equal(untouched(added), false)
  assert.deepEqual(missingNotes(added, parts), [])
  // a file with no note block at all gets one at the top
  assert.match(addNotes('mine = 1\n', offers[0].lines, path), /^#region Notes:[\s\S]*\nmine = 1\n$/)
})

// Why (review): a file without its note block is the reader's edit as much as any other, and the block came back each time the drawing changed
test('a reader who removes the notes keeps them removed, and is offered them by the button', { skip: skipNoApi }, () => {
  const doc = canvas(BASE, [['n2', 'n3']])
  const { drawing, files } = made(doc)
  const bare = ensureFiles(empty, doc, catalog.blockOf, drawing, data.problem)
  assert.ok(!textOf(bare, 'web').includes('region'))
  assert.equal(followDrawing(bare, doc, catalog.blockOf, drawing, data.problem, notes), bare)
  // the same for a file that had its block cut out, code untouched
  const path = Object.keys(files.files).find((p) => p.endsWith('web.py'))
  const removed = { ...files, files: { ...files.files, [path]: files.files[path].replace(/^#region[\s\S]*?#endregion[^\n]*\n\n/, '') } }
  assert.equal(removed.files[path], textOf(bare, 'web'))
  assert.equal(followDrawing(removed, doc, catalog.blockOf, drawing, data.problem, notes), removed)
  const plan = planFiles(doc, catalog.blockOf, removed)
  assert.deepEqual(missingNotes(removed.files[path], startingTexts(plan.parts, drawing, data.problem, notes).noteOf('n2').parts).map((o) => o.stem), ['db'])
})

// Why a run of the real judge: the notes must not turn a starting design into a Compile Error, and a setting from the design must build
test('a design with one part of every kind builds from files that carry their notes and drawing settings', { skip: skipNoApi }, async () => {
  const kinds = Object.keys(BLOCKS)
  const id = (b) => `n${kinds.indexOf(b) + 2}`
  const list = [['n2', 'server', 'server'], ...kinds.filter((b) => b !== 'server').map((b) => [id(b), b, b, b === 'external-service' ? { rateLimit: 7 } : null])]
  list[0][0] = id('server')
  const stores = ['sql-database', 'wide-column-database', 'key-value-store', 'document-database', 'object-storage', 'search-engine', 'cache', 'queue', 'pubsub', 'event-stream', 'external-service', 'function', 'api-gateway']
  const arrows = [...stores.map((b) => [id('server'), id(b)]), [id('queue'), id('worker')], [id('worker'), id('sql-database')], [id('scheduler'), id('function')], [id('pubsub'), id('queue')], [id('api-gateway'), id('function')], [id('cdn'), id('load-balancer')], [id('load-balancer'), id('server')], [id('waf'), id('load-balancer')], [id('dns'), id('load-balancer')], [id('worker'), id('document-database')]]
  const doc = canvas(list, arrows)
  const { drawing, files } = made(doc)
  const input = judgeInput(planFiles(doc, catalog.blockOf, files), drawing, files)
  const result = await judge.runBrowser({ data, canvas: input.canvas, files: input.files, runtime })
  assert.deepEqual(result.errors, [])
  assert.match(textOf(files, 'external_service'), /\n {2}rate_limit: \{ requests_per_second: 7 \}\n/)
  // the client line of a document database picks the collection, which has the calls
  assert.match(textOf(files, 'worker'), /document_database = docs\("document_database"\)\["document_database"\]/)
})

test('every setting of every kind\'s panel is shown in its file\'s locked lines, from the drawing', { skip: skipNoApi }, () => {
  const table = {}
  for (const block of Object.keys(BLOCKS)) {
    const defs = catalog.propsOf(block)
    // a value that is not the default, so the line can only come from the drawing
    const other = (d) => (d.kind === 'bool' ? !d.default : d.kind === 'number' ? 0.5 : d.default + 1)
    const props = Object.fromEntries(defs.map((d) => [d.key, other(d)]))
    const doc = canvas([['n2', block, 'thing', props, 'g1']], [], [{ id: 'g1', kind: 'zone', label: 'Zone A' }])
    const { drawing, files } = made(doc)
    const plan = planFiles(doc, catalog.blockOf, files)
    const header = headerOf({ part: plan.parts[0], plan, doc, drawing, catalog })
    const shown = [...header.judged, ...header.other].join('\n')
    for (const def of defs) {
      const value = def.kind === 'bool' ? (props[def.key] ? 'on' : 'off') : String(props[def.key])
      assert.ok(shown.includes(`${def.title}: ${value}`), `${block} ${def.key}:\n${shown}`)
    }
    assert.match(shown, /Zone: Zone A/)
    if (block === 'server' || block === 'function') assert.match(shown, /Serves: /)
    table[block] = header

    // changing a setting on the canvas changes these lines and leaves the saved file as it was
    if (!defs.length) continue
    const changed = { ...doc, nodes: doc.nodes.map((n) => (n.id === 'n2' ? { ...n, props: {} } : n)) }
    const redrawn = made(changed).drawing
    const after = headerOf({ part: planFiles(changed, catalog.blockOf, files).parts[0], plan, doc: changed, drawing: redrawn, catalog })
    assert.notDeepEqual([after.judged, after.other], [header.judged, header.other], block)
    const followed = followDrawing(files, changed, catalog.blockOf, redrawn, data.problem, notes)
    // only an outside service starts from a choice of the design, and a database's note speaks of its shards and replicas; every other file is the same text
    if (!['external-service', 'sql-database', 'document-database'].includes(block)) assert.equal(followed, files, block)
  }
  assert.ok(Object.keys(table).length === Object.keys(BLOCKS).length)
})

test('the lines name the provider and the wired parts with their sizes, and say when a file and the design differ', { skip: skipNoApi }, () => {
  const doc = canvas([['n2', 'server', 'web', { instances: 3 }], ['n3', 'sql-database', 'db', { shards: 2, replicas: 2 }], ['n4', 'aws.elasticache', 'hot'], ['n5', 'external-service', 'pay', { rateLimit: 10 }]], [['n2', 'n3'], ['n2', 'n4'], ['n2', 'n5']])
  const { drawing, files } = made(doc)
  const plan = planFiles(doc, catalog.blockOf, files)
  const of = (stem) => headerOf({ part: plan.parts.find((p) => p.stem === stem), plan, doc, drawing, catalog })
  assert.ok(of('web').wired.includes('Arrow to db: SQL database, 2 shards, 2 replicas'))
  assert.ok(of('db').wired.includes('Arrow from web: App server, 3 copies'))
  // Why: the most it grows to means nothing until autoscale is on
  assert.ok(!of('web').judged.concat(of('web').other).some((l) => l.startsWith('Max instances')))
  assert.match(textOf(files, 'web'), /Shards: each row[\s\S]*Replicas: they serve a connection made with target_session_attrs="prefer-standby"/)
  assert.ok(of('hot').judged.some((l) => l.startsWith('Provider: AWS')))
  assert.ok(of('hot').other.some((l) => l.includes('assumed in the HLD')))
  const pay = plan.parts.find((p) => p.stem === 'pay')
  assert.equal(limitLine(pay, textOf(files, 'pay'), catalog), null)
  assert.match(limitLine(pay, 'outside_service:\n  rate_limit: { requests_per_second: 5 }\n', catalog), /limits this service to 10 .* says 5/)
  assert.match(limitLine(pay, 'outside_service: {}\n', catalog), /sets no limit/)
})

// Why: autocomplete must offer what the file's notes say and nothing else
test('completion offers the calls the notes show, after a dot for that part and as openers elsewhere', () => {
  const source = completionsFrom(['from katta import sql, OperationalError', 'db = sql("DB")', 'db.execute("SELECT 1")', 'row = db.transaction()'])
  const ask = (text, explicit = false) => source(contextBefore(text, explicit))
  assert.deepEqual(ask('    db.ex'), { from: 7, options: [{ label: 'execute', type: 'function', detail: 'db' }, { label: 'transaction', type: 'function', detail: 'db' }] })
  assert.equal(ask('other.'), null)
  assert.deepEqual(ask('x = sq').options.map((o) => o.label), ['sql', 'OperationalError'])
  assert.equal(ask('x = '), null)
  assert.equal(ask('x = ', true).from, 4)
})

// Why on the bundled data: the names and methods offered are the ones the API generates from its operation lists
test('completion offers a cloud library\'s names after its import, and a class\'s methods on a variable made from it', { skip: skipNoApi }, async () => {
  const { sdkCalls } = await load('lld-page.js')
  const text = [
    'from katta.azure import BlobServiceClient, CosmosClient, ServiceBusClient, functions as func',
    'images = BlobServiceClient("https://a#b", credential=DefaultAzureCredential()).get_container_client("images")',
    'docs_db = CosmosClient("u", credential=key()).get_database_client("db")',
    'orders = docs_db.get_container_client("orders")   # a comment with a ( bracket',
    'one = images.get_blob_client(',
    '    "a.txt")',
    'data = images.download_blob("a.txt")',
    'app = func.FunctionApp(http_auth_level=func.AuthLevel.ANONYMOUS)',
    'with ServiceBusClient.from_connection_string("c").get_queue_receiver("q") as receiver:',
  ].join('\n')
  const source = completionsFrom(['images.upload_blob("a", b"")'], { sdk: sdkCalls, text: () => text })
  const offered = (line) => source(contextBefore(line, false))?.options.map((o) => o.label)
  assert.ok(offered('from katta.azure import ').includes('BlobServiceClient'))
  assert.ok(offered('from katta.azure import BlobServiceClient, Cos').includes('CosmosClient'))
  assert.equal(source(contextBefore('from katta.azure import Cos', false)).from, 24)
  // the notes' own calls stay first, each once
  assert.equal(offered('    images.')[0], 'upload_blob')
  assert.equal(offered('    images.').filter((n) => n === 'upload_blob').length, 1)
  for (const [line, name] of [['images.li', 'list_blobs'], ['orders.', 'read_item'], ['docs_db.', 'get_container_client'], ['one.', 'stage_block'], ['receiver.', 'complete_message'], ['@app.', 'queue_trigger']]) {
    assert.ok(offered(line)?.includes(name), `${line} offers ${name}`)
  }
  // what a call returns that is not a client is not guessed at
  assert.equal(offered('data.'), undefined)
  assert.equal(offered('other.'), undefined)
})

// Why: a part drawn as a cloud service must not turn an earlier result old, and another service in its place must
test('a print kept before the canvas carried components still matches; another service does not', () => {
  const canvas = (component) => JSON.stringify({ parts: [{ id: 'q', kind: 'queue', ...(component ? { component } : {}), file: 'q.yaml' }], arrows: [] })
  const sent = (component) => ({ canvas: canvas(component), files: { 'q.yaml': 'queues: {}' } })
  assert.equal(printOf(sent('azure.service-bus')), printOf(sent(null)))
  const store = new Map()
  const storage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) }
  rememberSubmit(storage, 's', 'u', { id: 'a', sent: sent('azure.service-bus') })
  assert.equal(afterReload(storage, 's', 'u', 'a', sent('azure.service-bus')), 'same')
  assert.equal(afterReload(storage, 's', 'u', 'a', sent('azure.queue-storage')), 'changed')
  store.set('tk-lld-submit:u:s', JSON.stringify({ id: 'a', print: printOf(sent(null)) }))
  assert.equal(afterReload(storage, 's', 'u', 'a', sent('azure.service-bus')), 'same')
})

// Why: a part swapped for a cloud service rewrites the files the reader never edited, and only those
test('a part redrawn as an Azure service changes the untouched files and leaves an edited one', { skip: skipNoApi }, () => {
  const generic = made(canvas([...BASE, ['n4', 'queue', 'jobs']], [['n2', 'n3'], ['n2', 'n4']]))
  const azure = canvas([['n2', 'server', 'web'], ['n3', 'sql-database', 'db'], ['n4', 'azure.queue-storage', 'jobs']], [['n2', 'n3'], ['n2', 'n4']])
  const drawing = toDesign(azure, catalog, { endpoints: [] })
  const follow = (files) => followDrawing(files, azure, catalog.blockOf, drawing, data.problem, notes)
  const next = follow(generic.files)
  assert.match(textOf(next, 'web'), /^jobs = QueueClient\(/m)
  assert.match(textOf(next, 'jobs'), /^queues:/m)
  const path = Object.keys(generic.files.files).find((p) => p.endsWith('/web.py'))
  const edited = { ...generic.files, files: { ...generic.files.files, [path]: `${generic.files.files[path]}\nx = 1\n` } }
  assert.equal(follow(edited).files[path], edited.files[path])
})

// Why (seen in the browser): a note written again in other words marked the last Submit as out of date though nothing judged had changed
test('a result stays current when only a note was rewritten', () => {
  const file = (words) => startingFile([words], 'x = 1', 'py')
  const sent = { canvas: 'c', files: { 'a.py': file('old words') }, paths: { 'a.py': 'p' } }
  const now = { files: { p: file('new words') } }
  assert.equal(isStale(sent, now, 'c'), false)
  assert.equal(printOf(sent), printOf({ ...sent, files: { 'a.py': now.files.p } }))
  assert.equal(isStale(sent, { files: { p: file('old words').replace('x = 1', 'x = 2') } }, 'c'), true)
  assert.equal(isStale(sent, { files: {} }, 'c'), true)
})

// Why: the notes pick a worker's feed by drawing part id, so the page must hand the ids over
test('a worker with two feeds is told about the one the judge reads', { skip: skipNoApi }, () => {
  const doc = canvas([...BASE, ['n4', 'worker', 'w'], ['n5', 'event-stream', 'zlog'], ['n6', 'queue', 'ajobs']], [['n2', 'n5'], ['n2', 'n6'], ['n5', 'n4'], ['n6', 'n4']])
  const { drawing, files } = made(doc)
  const input = judgeInput(planFiles(doc, catalog.blockOf, files), drawing, files)
  assert.equal(input.canvas.parts.find((p) => p.id === 'w').settings.source, 'zlog')
  assert.match(textOf(files, 'w'), /on_message runs once for each record of zlog\./)
})

// Why: files saved before the new title and print must still follow the drawing and still fold
test('a note made with the old title and print is still untouched, and folds', () => {
  const bare = '#region Notes: this file follows your drawing until you edit it\n# a: b\n#endregion\n\nx = 1\n'
  const old = bare.replace('#endregion', `#endregion [${hashText(bare)}]`)
  assert.ok(untouched(old))
  assert.equal(untouched(`${old}y = 2\n`), false)
  assert.equal(notesEnd(old), 3)
  // Why: a long list must stay a short folded line
  assert.match(startingFile(['x'], 'b', 'py', ['a', 'b', 'c', 'd']), /^#region Notes: how to call a, b, c and more\./)
})

// Why: the editor folds exactly the note; folding a line of the reader's code would hide it
test('notesEnd is the last line of the note a file starts with, and 0 for a file without one', () => {
  for (const ext of ['py', 'yaml', 'sql', 'cql']) {
    const text = startingFile(['a: b', '', 'c'], 'body\n', ext)
    assert.match(text.split('\n')[notesEnd(text) - 1], /endregion/, ext)
  }
  assert.equal(notesEnd('x = 1\n#region Notes\n#endregion\n'), 0)
  assert.equal(notesEnd('#region Notes: cut\nx = 1\n'), 0)
  assert.equal(notesEnd(''), 0)
})

// Why (third first-user test): `kv(name)` is refused at Run and the rule was told only then; and five parts gave five buttons over the editor
test('the notes say a part is named in text, once for each kind of client, and several notes are added as one', () => {
  const block = (stem, call) => [`${stem}: key-value table`, `  ${stem} = ${call}("${stem}")`]
  const note = withNaming({ lines: [...block('a', 'kv'), '', ...block('b', 'kv'), '', 'd: document collection', '  d = docs("d")["d"]', 's3: S3 bucket', '  s3 = boto3.client("s3")'], parts: { b: block('b', 'kv') } })
  const said = note.lines.filter((l) => l.includes('as text'))
  assert.deepEqual(said, [
    '  Keep the name as text, kv("a"), never a variable. A class of your own gets the client passed in: MyClass(kv("a")).',
    '  Keep the name as text, docs("d")["d"], never a variable. A class of your own gets the client passed in: MyClass(docs("d")["d"]).',
  ])
  assert.match(note.parts.b[2], /MyClass\(kv\("b"\)\)/)
  const offers = [{ stem: 'a', lines: block('a', 'kv') }, { stem: 'b', lines: block('b', 'kv') }]
  const added = addNotes('mine = 1\n', joinNotes(offers), 'lld/n2/web.py', offers.map((o) => o.stem))
  assert.match(added, /^#region Notes: how to call a, b\./)
  assert.deepEqual(missingNotes(added, Object.fromEntries(offers.map((o) => [o.stem, o.lines]))), [])
  assert.ok(added.endsWith('mine = 1\n'))
})
