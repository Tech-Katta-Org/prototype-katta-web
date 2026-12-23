// The starting files of the code screen (src/judge2/lld/templates.js), judged by the real judge in the form the browser gets it: a reader's first Run must
// report their own work, never a mistake in our starting text. Needs the API checkout; skips without it, as the other bundle tests do.
import test, { before } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { bundleJudge } from '../../dev/judge-bundle.mjs'
import { BLOCKS, ensureFiles, judgeInput, planFiles } from '../../src/judge2/lld/model.js'
import { parsePath } from '../../src/judge2/lld/paths.js'
import { API_DIR, hasApi, skipNoApi } from '../helpers.mjs'

const vendor = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../src/judge2/lld/vendor')
const load = (name) => import(pathToFileURL(path.join(vendor, name)).href)

let judge, data, runtime
// Why one Python for the file: loading it takes seconds, and each Run builds a fresh world of its own
before(async () => {
  if (!hasApi) return
  await bundleJudge({ dir: API_DIR })
  judge = await load('lld-judge.js')
  data = (await load('lld-problems.js')).default['url-shortener']
  const { loadPyodide } = await import('pyodide')
  const pyodide = await loadPyodide({ env: judge.PYODIDE_ENV, stdout: () => {}, stderr: () => {} })
  runtime = judge.createBrowserRuntime(pyodide, (await load('lld-runtime.js')).default)
})

const EPS = ['GET /links/{code}', 'POST /links']
const blockOf = (c) => c
const empty = { language: 'python', files: {}, notes: {} }

// The reader's files and the judge's input for parts [[id, block, label, sizes]] and arrows [[from, to]], both callers being n1 and n2
const build = (list, arrows, edit = () => null) => {
  const parts = [['n1', 'client', 'phone'], ['n2', 'client', 'marketing'], ...list]
  const nodes = parts.map(([id, component, label]) => ({ id, component, label }))
  const drawing = {
    parts: parts.map(([id, kind, label, sizes]) => (kind === 'client' ? { id, kind, caller: id === 'n1' ? 'customer' : 'marketing' } : { id, kind, ...(sizes ? { sizes } : {}), ...(kind === 'server' ? { serves: EPS } : {}), ...(kind === 'function' ? { serves: [] } : {}) })),
    arrows: arrows.map(([from, to]) => ({ from, to })),
  }
  const files = ensureFiles(empty, { nodes }, blockOf, drawing, data.problem)
  for (const at of Object.keys(files.files)) files.files[at] = edit(parsePath(at).name) ?? files.files[at]
  return judgeInput(planFiles({ nodes }, blockOf, files), drawing, files)
}
const run = (input) => judge.runBrowser({ data, canvas: input.canvas, files: input.files, runtime })

test('a design with one part of every simulated kind builds and wires from its starting files alone', { skip: skipNoApi }, async () => {
  const kinds = Object.keys(BLOCKS)
  const id = (b) => `n${kinds.indexOf(b) + 3}`
  const stores = ['sql-database', 'wide-column-database', 'key-value-store', 'document-database', 'object-storage', 'search-engine', 'cache', 'queue', 'pubsub', 'event-stream', 'external-service', 'function', 'api-gateway']
  const arrows = [['n1', id('load-balancer')], ['n2', id('load-balancer')], [id('load-balancer'), id('server')], ...stores.map((b) => [id('server'), id(b)]),
    [id('queue'), id('worker')], [id('worker'), id('sql-database')], [id('scheduler'), id('function')], [id('pubsub'), id('queue')], [id('pubsub'), id('function')],
    [id('api-gateway'), id('function')], [id('cdn'), id('load-balancer')], [id('waf'), id('load-balancer')], [id('dns'), id('load-balancer')]]
  const input = build(kinds.map((b) => [id(b), b, b, b === 'event-stream' ? { shards: 6 } : null]), arrows)
  const result = await run(input)
  assert.deepEqual(result.errors, [])
  assert.equal(result.verdict, 'Incomplete')
  assert.deepEqual(result.notWritten, EPS)
  assert.equal(judge.mainPyText({ problem: data.problem, canvas: input.canvas, runtime }).ok, true)
})

// Why: a part may be labelled after what it is, or with a word Python or the judge owns; its file and the files that call it must still build
test('the starting files build when parts are labelled with Python words and the judge\'s own names', { skip: skipNoApi }, async () => {
  const kinds = Object.keys(BLOCKS)
  const id = (b) => `n${kinds.indexOf(b) + 3}`
  const arrows = [['n1', id('load-balancer')], ['n2', id('load-balancer')], [id('load-balancer'), id('server')],
    ...kinds.filter((b) => !['server', 'load-balancer', 'worker', 'scheduler', 'cdn', 'waf', 'dns'].includes(b)).map((b) => [id('server'), id(b)]),
    [id('queue'), id('worker')], [id('queue'), id('function')], [id('scheduler'), id('function')], [id('cdn'), id('load-balancer')], [id('waf'), id('load-balancer')], [id('dns'), id('load-balancer')]]
  const words = ['Queue', 'Router', 'Class', 'SQL', 'Redis', 'Stream', 'Topic', 'KV', 'Docs', 'Blob', 'Search', 'CQL', 'HTTP', 'Handler', 'List', 'Str', 'Json',
    'Katta', 'Import', 'Return', 'True', 'Null', 'Logging', 'Requests', 'Types', 'IO']
  // why three turns: each word then names parts of different kinds, the ones that call and the ones that are called
  for (let turn = 0; turn < 3; turn += 1) {
    const list = kinds.map((b, i) => [id(b), b, words[(i + turn * 9) % words.length], b === 'event-stream' ? { shards: 6 } : null])
    const result = await run(build(list, arrows))
    assert.deepEqual(result.errors, [], `turn ${turn}`)
  }
})

// Why: the names the screen gives the parts are what the reader's code calls, so a solution must be judged as it is when pasted into these files
test('a reference solution pasted into the files of its drawing is Accepted', { skip: skipNoApi }, async () => {
  const dir = path.join(API_DIR, 'content/problems2/url-shortener/lld/designs/correct/sql-cache-aside')
  const list = [['n3', 'load-balancer', 'lb', { nodes: 2 }], ['n4', 'server', 'link_server', { copies: 16 }], ['n5', 'sql-database', 'links_db', { replicas: 1 }], ['n6', 'cache', 'link_cache', { nodes: 2 }]]
  const input = build(list, [['n1', 'n3'], ['n2', 'n3'], ['n3', 'n4'], ['n4', 'n5'], ['n4', 'n6']], (name) => (name === 'lb.yaml' ? null : readFileSync(path.join(dir, name), 'utf8')))
  const result = await run(input)
  assert.deepEqual(result.results.filter((t) => t.status === 'fail').map((t) => t.summary), [])
  assert.equal(result.verdict, 'Accepted')
})

// ---- parts drawn as Azure services -------------------------------------------------------------------------------

// The reader's files and the judge's input of a drawing with real component ids, the notes included, as the page makes them
const cloudBuild = async (list, arrows) => {
  const notes = (await load('lld-page.js')).drawingNotes
  const { components } = JSON.parse(readFileSync(path.join(API_DIR, 'content/components.json'), 'utf8'))
  const blocks = new Map(components.map((c) => [c.id, c.block || c.id]))
  const block = (component) => blocks.get(component)
  const parts = [['n1', 'client', 'phone'], ['n2', 'client', 'marketing'], ...list]
  const nodes = parts.map(([id, component, label]) => ({ id, component, label }))
  const drawing = {
    parts: parts.map(([id, kind, , serves]) => (kind === 'client' ? { id, kind, caller: id === 'n1' ? 'customer' : 'marketing' } : { id, kind, ...(serves ? { serves } : {}), ...(block(kind) === 'event-stream' ? { sizes: { shards: 2 } } : {}) })),
    arrows: arrows.map(([from, to]) => ({ from, to })),
  }
  const files = ensureFiles(empty, { nodes }, block, drawing, data.problem, notes)
  const input = () => judgeInput(planFiles({ nodes }, block, files), drawing, files)
  const file = (name) => Object.keys(files.files).find((p) => p.endsWith(`/${name}`))
  return { files, input, file, text: (name) => files.files[file(name)] }
}

const AZURE = [
  ['n3', 'azure.app-service', 'Link API', EPS], ['n4', 'azure.blob-storage', 'Images'], ['n5', 'azure.table-storage', 'Link counts'],
  ['n6', 'azure.queue-storage', 'Click jobs'], ['n7', 'azure.queue-storage', 'Mail jobs'], ['n8', 'azure.service-bus', 'Bus jobs'], ['n9', 'azure.service-bus', 'Bus orders'],
  ['n10', 'azure.event-hubs', 'Click log'], ['n11', 'azure.event-hubs', 'Audit log'], ['n12', 'azure.event-grid', 'Link news'],
  ['n13', 'azure.cosmos-db', 'Link docs'], ['n14', 'azure.ai-search', 'Link index'],
  ['n15', 'worker', 'Clicks'], ['n16', 'worker', 'Bus reader'], ['n17', 'worker', 'Log reader'],
  ['n18', 'azure.functions', 'Handlers'], ['n19', 'scheduler', 'Clock'], ['n20', 'azure.functions', 'Web app'],
]
const AZURE_ARROWS = [
  // POST /links is marketing's (the server with the calls), GET is the customer's (the app)
  ['n2', 'n3'], ['n1', 'n20'], ...['n4', 'n5', 'n6', 'n7', 'n8', 'n9', 'n10', 'n11', 'n12', 'n13', 'n14'].map((to) => ['n3', to]),
  ['n6', 'n15'], ['n8', 'n16'], ['n10', 'n17'], ['n7', 'n18'], ['n9', 'n18'], ['n11', 'n18'], ['n12', 'n18'], ['n19', 'n18'],
]

test('the starting files of every Azure service build, run and call their part', { skip: skipNoApi }, async () => {
  const made = await cloudBuild(AZURE, AZURE_ARROWS)
  // each part opened with its library's client, under the part's name
  for (const line of [
    'images = BlobServiceClient(', 'link_counts = TableClient(', 'click_jobs = QueueClient(', 'bus_jobs = ServiceBusClient(', 'click_log = EventHubProducerClient(',
    'link_news = EventGridPublisherClient(', 'link_docs = CosmosClient(', 'link_index = SearchClient(',
  ]) assert.ok(made.text('link_api.py').includes(`\n${line}`), line)
  assert.doesNotMatch(made.text('link_api.py'), /^from katta import .*(blob|kv|queue|stream|topic|docs|search)/m)
  // the queue a function reads is sent base64, as its trigger expects; the one a worker reads is not
  assert.match(made.text('link_api.py'), /^mail_jobs = QueueClient\(.*TextBase64EncodePolicy\(\)/m)
  assert.doesNotMatch(made.text('link_api.py'), /^click_jobs = .*Base64/m)
  assert.match(made.text('clicks.py'), /def on_message\(msg: QueueMessage\):/)
  assert.match(made.text('handlers.py'), /app = func\.FunctionApp\(/)
  for (const name of ['on_mail_jobs', 'on_bus_orders', 'on_audit_log', 'on_event', 'on_schedule']) assert.ok(made.text('handlers.py').includes(`def ${name}(`), name)
  assert.match(made.text('link_counts.yaml'), /linkCounts:\n {4}partition_key: \{name: PartitionKey/)
  assert.match(made.text('click_jobs.yaml'), /^ {2}click-jobs:/m)
  assert.match(made.text('link_docs.yaml'), /partition_key: \/id/)
  assert.match(made.text('link_index.yaml'), /key: id/)

  const result = await run(made.input())
  assert.deepEqual(result.errors, [])
  assert.equal(result.verdict, 'Incomplete')
  assert.deepEqual(result.notWritten, EPS)

  // Why written into the files: the starting lines must work as they are, with only the reader's calls added
  const fill = (name, at, body) => {
    const before = made.text(name)
    const out = before.replace(at, body)
    assert.notEqual(out, before, `${name}: ${at}`)
    made.files.files[made.file(name)] = out
  }
  fill('link_api.py', /(def create_a_link\(.*\):\n) {4}pass/, `$1${[
    'images.upload_blob("a1.txt", b"x", overwrite=True)', 'link_counts.upsert_entity({"PartitionKey": "a", "RowKey": "1"})',
    'click_jobs.send_message("hi")', 'mail_jobs.send_message("hi")', 'bus_jobs.send_messages(ServiceBusMessage("hi"))', 'bus_orders.send_messages(ServiceBusMessage("hi"))',
    'click_log.send_event(EventData("hi"))', 'audit_log.send_event(EventData("hi"))',
    'link_news.send(EventGridEvent(subject="s", event_type="t", data={}, data_version="1.0"))',
    'link_docs.upsert_item({"id": "a1"})', 'link_index.upload_documents([{"id": "a1", "name": "x"}])', 'return {"code": "abcd", "short_url": "x"}',
  ].map((l) => `    ${l}`).join('\n')}`)
  for (const name of ['clicks.py', 'bus_reader.py', 'log_reader.py']) fill(name, '    pass', '    print("got", type(msg).__name__)')
  made.files.files[made.file('handlers.py')] = made.text('handlers.py').replace(/^def (on_\w+)(.*)\n {4}pass$/gm, (all, name, rest) => `def ${name}${rest}\n    print("ran ${name}")`)
  const send = (method, at, body) => judge.sendBrowser({ data, canvas: made.input().canvas, files: made.input().files, runtime, endpoint: `${method} ${at}`, send: { method, path: at.replace('{code}', 'abcd'), caller: data.problem.endpoints.find((e) => e.method === method && e.path === at).called_by[0], ...(body ? { body } : {}) } })
  const first = await send('POST', '/links', { url: 'https://example.com/a' })
  assert.equal(first.ok, true, JSON.stringify(first.errors))
  assert.equal(first.trace.error, null, JSON.stringify(first.trace.error))
  const later = await send('GET', '/links/{code}')
  const background = [...first.background, ...later.background]
  assert.deepEqual(background.map((d) => d.error).filter(Boolean), [])
  const said = background.flatMap((d) => d.logs || []).join('\n')
  for (const word of ['got QueueMessage', 'got ServiceBusReceivedMessage', 'got EventData', 'ran on_mail_jobs', 'ran on_bus_orders', 'ran on_audit_log', 'ran on_event']) assert.ok(said.includes(word), `${word} in:\n${said}`)
})

// Why: another cloud's parts and the generic ones must start as before
test('parts with no library start with katta\'s clients, on Azure and elsewhere', { skip: skipNoApi }, async () => {
  const made = await cloudBuild(
    [['n3', 'azure.app-service', 'API', EPS], ['n4', 'azure.managed-redis', 'Hot'], ['n5', 'azure.database-postgresql', 'Rows'], ['n6', 'aws.s3', 'Files'], ['n7', 'queue', 'Jobs'], ['n8', 'azure.functions', 'Consumer']],
    [['n1', 'n3'], ['n2', 'n3'], ['n3', 'n4'], ['n3', 'n5'], ['n3', 'n6'], ['n3', 'n7'], ['n7', 'n8']],
  )
  assert.match(made.text('api.py'), /^from katta import APIRouter, BaseModel, HTTPException, redis, sql, blob, queue$/m)
  assert.doesNotMatch(made.text('api.py'), /katta\.azure/)
  // a generic queue has no Azure trigger, so the function keeps the plain handler, which builds
  assert.match(made.text('consumer.py'), /def handler\(event, context=None\):/)
  assert.deepEqual((await run(made.input())).errors, [])
})
