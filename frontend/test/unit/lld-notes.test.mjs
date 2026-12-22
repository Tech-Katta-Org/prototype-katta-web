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
import { addNotes, blankNotes, completionsFrom, missingNotes, startingFile, untouched } from '../../src/judge2/lld/notes.js'
import { contextBefore } from '../../src/problem/monacoBits.js'
import { toDesign } from '../../src/judge2/hld/design.js'
import { isStale, printOf } from '../../src/judge2/lld/sent.js'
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

test('every file starts with its note as comments in its own style, and the judge gets those lines empty', { skip: skipNoApi }, () => {
  const doc = canvas([...BASE, ['n4', 'cache', 'hot']], [['n2', 'n3'], ['n2', 'n4']])
  const { drawing, files } = made(doc)
  assert.match(textOf(files, 'web'), /^#region Notes:.*\n# db: SQL database\n/)
  assert.match(textOf(files, 'db'), /^--region Notes:.*\n-- db\.sql: /)
  assert.match(textOf(files, 'db'), /-- Used by: web\.py, as sql\("db"\)/)
  assert.match(textOf(files, 'hot'), /^#region Notes:/)
  for (const text of Object.values(files.files)) {
    assert.ok(untouched(text), text)
    const blank = blankNotes(text)
    // the same lines, in the same places; only the comment lines of the note are gone
    assert.equal(blank.split('\n').length, text.split('\n').length)
    assert.ok(!blank.includes('region'), blank)
    blank.split('\n').forEach((line, i) => line && assert.equal(line, text.split('\n')[i]))
  }
  const plan = planFiles(doc, catalog.blockOf, files)
  const input = judgeInput(plan, drawing, files)
  assert.equal(input.files['web.py'], blankNotes(textOf(files, 'web')))
  assert.equal(input.raw['web.py'], textOf(files, 'web'))
})

test('a note never makes a file count against the judge\'s size limit or change what runs', () => {
  const text = startingFile(['x'.repeat(30000)], 'a = 1\n', 'py')
  assert.ok(blankNotes(text).length < 100)
  // a line of code inside the block is kept: only comments are ever emptied
  assert.equal(blankNotes('#region Notes: x\nb = 2\n#endregion\n# mine'), '\nb = 2\n\n# mine')
  assert.equal(blankNotes('# mine\na = 1'), '# mine\na = 1')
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

test('a file made before the notes existed counts as untouched when it is still the starting code', { skip: skipNoApi }, () => {
  const doc = canvas(BASE, [['n2', 'n3']])
  const { drawing } = made(doc)
  const old = { ...empty, files: ensureFiles(empty, doc, catalog.blockOf, drawing, data.problem).files }
  assert.ok(!textOf(old, 'web').includes('region'))
  assert.match(textOf(followDrawing(old, doc, catalog.blockOf, drawing, data.problem, notes), 'web'), /^#region Notes:/)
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
    // only an outside service starts from a choice of the design; every other file is the same text
    if (block !== 'external-service') assert.equal(followed, files, block)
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
