// The starting files of the code screen (src/judge2/lld/templates.js), judged by the real judge in the form the browser gets it: a reader's first Run must
// report their own work, never a mistake in our starting text. Needs the API checkout; skips without it, as the other bundle tests do.
import test, { before } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { bundleJudge } from '../../dev/judge-bundle.mjs'
import { BLOCKS, callerProblem, ensureFiles, followDrawing, judgeInput, planFiles, startingTexts } from '../../src/judge2/lld/model.js'
import { parsePath } from '../../src/judge2/lld/paths.js'
import { templateOf } from '../../src/judge2/lld/templates.js'
import { addKinds } from '../../src/judge2/lld/kinds.js'
import { pathRows } from '../../src/judge2/lld/send.js'
import { stepsOf } from '../../src/judge2/lld/view.js'
import { API_DIR, hasApi, skipNoApi } from '../helpers.mjs'

const vendor = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../src/judge2/lld/vendor')
const load = (name) => import(pathToFileURL(path.join(vendor, name)).href)

let judge, data, runtime, pageNotes
// Why one Python for the file: loading it takes seconds, and each Run builds a fresh world of its own
before(async () => {
  if (!hasApi) return
  await bundleJudge({ dir: API_DIR })
  judge = await load('lld-judge.js')
  // as the page does when the code screen loads (useLld.js): the kinds and the notes come from the API
  const page = await load('lld-page.js')
  addKinds(page.codeKinds)
  pageNotes = page.drawingNotes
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
  const files = ensureFiles(empty, { nodes }, blockOf, drawing, data.problem, pageNotes)
  for (const at of Object.keys(files.files)) files.files[at] = edit(parsePath(at).name) ?? files.files[at]
  return judgeInput(planFiles({ nodes }, blockOf, files), drawing, files)
}
const run = (input) => judge.runBrowser({ data, canvas: input.canvas, files: input.files, runtime })

test('a design with one part of every simulated kind builds and wires from its starting files alone', { skip: skipNoApi }, async () => {
  const kinds = Object.keys(BLOCKS)
  const id = (b) => `n${kinds.indexOf(b) + 3}`
  const stores = ['sql-database', 'wide-column-database', 'key-value-store', 'document-database', 'object-storage', 'search-engine', 'cache', 'queue', 'pubsub', 'event-stream', 'external-service', 'function', 'api-gateway', 'realtime-gateway', 'notification', 'workflow', 'vector-database', 'time-series-database', 'graph-database', 'file-storage', 'coordination-service', 'identity', 'secrets', 'ml-model', 'monitoring', 'data-warehouse']
  const arrows = [['n1', id('load-balancer')], ['n2', id('load-balancer')], [id('load-balancer'), id('server')], ...stores.map((b) => [id('server'), id(b)]),
    [id('queue'), id('worker')], [id('worker'), id('sql-database')], [id('event-stream'), id('data-pipeline')], [id('data-pipeline'), id('data-warehouse')], [id('scheduler'), id('function')], [id('pubsub'), id('queue')], [id('pubsub'), id('function')],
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
    ...kinds.filter((b) => !['server', 'load-balancer', 'worker', 'scheduler', 'cdn', 'waf', 'dns', 'data-pipeline'].includes(b)).map((b) => [id('server'), id(b)]),
    [id('event-stream'), id('data-pipeline')], [id('queue'), id('worker')], [id('queue'), id('function')], [id('scheduler'), id('function')], [id('cdn'), id('load-balancer')], [id('waf'), id('load-balancer')], [id('dns'), id('load-balancer')]]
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

// The reader's files and the judge's input of a drawing with real component ids, the notes included, as the page makes them. `saved` is a workspace made
// earlier: it follows the drawing, as when the reader comes back to the code
const cloudBuild = async (list, arrows, saved = empty) => {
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
  const made = { files: ensureFiles(saved, { nodes }, block, drawing, data.problem, notes) }
  made.follow = () => { made.files = followDrawing(made.files, { nodes }, block, drawing, data.problem, notes) }
  made.input = () => judgeInput(planFiles({ nodes }, block, made.files), drawing, made.files)
  made.starting = () => startingTexts(planFiles({ nodes }, block, made.files).parts, drawing, data.problem, notes, made.files.files)
  made.file = (name) => Object.keys(made.files.files).find((p) => p.endsWith(`/${name}`))
  made.text = (name) => made.files.files[made.file(name)]
  made.follow()
  return made
}

// Why written into the files: the starting lines must work as they are, with only the reader's code added
const fill = (made, name, at, body) => {
  const before = made.text(name)
  const out = before.replace(at, body)
  assert.notEqual(out, before, `${name}: ${at}`)
  made.files = { ...made.files, files: { ...made.files.files, [made.file(name)]: out } }
}
const lines = (list) => `$1${list.map((l) => `    ${l}`).join('\n')}`
// One request at the design as it is now, with the problem's first caller of the endpoint
const send = (made, method, at, body) => judge.sendBrowser({ data, canvas: made.input().canvas, files: made.input().files, runtime, endpoint: `${method} ${at}`, send: { method, path: at.replace('{code}', 'abcd'), caller: data.problem.endpoints.find((e) => e.method === method && e.path === at).called_by[0], ...(body ? { body } : {}) } })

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

  // only the reader's calls are added to the starting lines
  fill(made, 'link_api.py', /(def create_a_link\(.*\n) {4}"""[\s\S]*?"""\n {4}pass/, lines([
    'images.upload_blob("a1.txt", b"x", overwrite=True)', 'link_counts.upsert_entity({"PartitionKey": "a", "RowKey": "1"})',
    'click_jobs.send_message("hi")', 'mail_jobs.send_message("hi")', 'bus_jobs.send_messages(ServiceBusMessage("hi"))', 'bus_orders.send_messages(ServiceBusMessage("hi"))',
    'click_log.send_event(EventData("hi"))', 'audit_log.send_event(EventData("hi"))',
    'link_news.send(EventGridEvent(subject="s", event_type="t", data={}, data_version="1.0"))',
    'link_docs.upsert_item({"id": "a1"})', 'link_index.upload_documents([{"id": "a1", "name": "x"}])', 'return {"code": "abcd", "short_url": "x"}',
  ]))
  for (const name of ['clicks.py', 'bus_reader.py', 'log_reader.py']) fill(made, name, '    pass', '    print("got", type(msg).__name__)')
  made.files.files[made.file('handlers.py')] = made.text('handlers.py').replace(/^def (on_\w+)(.*)\n {4}pass$/gm, (all, name, rest) => `def ${name}${rest}\n    print("ran ${name}")`)
  const first = await send(made, 'POST', '/links', { url: 'https://example.com/a' })
  assert.equal(first.ok, true, JSON.stringify(first.errors))
  assert.equal(first.trace.error, null, JSON.stringify(first.trace.error))
  const later = await send(made, 'GET', '/links/{code}')
  const background = [...first.background, ...later.background]
  assert.deepEqual(background.map((d) => d.error).filter(Boolean), [])
  const said = background.flatMap((d) => d.logs || []).join('\n')
  for (const word of ['got QueueMessage', 'got ServiceBusReceivedMessage', 'got EventData', 'ran on_mail_jobs', 'ran on_bus_orders', 'ran on_audit_log', 'ran on_event']) assert.ok(said.includes(word), `${word} in:\n${said}`)
})

// Why every problem: a field called `from` (a word of Python) once made the untouched file of a problem fail to compile. Why the cloud function forms too:
// they are built from the same endpoints
test('the untouched files of every problem compile, whatever its fields are called', { skip: skipNoApi }, async () => {
  const all = (await load('lld-problems.js')).default
  const { loadPyodide } = await import('pyodide')
  const python = await loadPyodide({ env: judge.PYODIDE_ENV, stdout: () => {}, stderr: () => {} })
  const compile = python.runPython('lambda text, name: compile(text, name, "exec") and None')
  const forms = [['server', 'server'], ['azure.functions', 'function'], ['gcp.cloud-run-functions', 'function']]
  let odd = 0
  for (const [slug, { problem }] of Object.entries(all)) {
    const serves = (problem.endpoints || []).map((e) => `${e.method} ${e.path}`)
    for (const [component, kind] of forms) {
      const nodes = [{ id: 'n1', component: 'client', label: 'phone' }, { id: 'n2', component, label: 'api' }]
      const drawing = { parts: [{ id: 'n1', kind: 'client' }, { id: 'n2', kind: component, serves }], arrows: [{ from: 'n1', to: 'n2' }] }
      const made = ensureFiles(empty, { nodes }, (c) => (c === component ? kind : c), drawing, problem, pageNotes)
      const python_ = Object.entries(made.files).filter(([at]) => at.endsWith('.py'))
      assert.ok(python_.length, `${slug}: no .py file for ${component}`)
      for (const [at, text] of python_) {
        assert.doesNotThrow(() => compile(text, at), `${slug}, ${component}:\n${text}`)
        if (text.includes('is a word of Python')) odd += 1
      }
    }
  }
  // Why: proves the walk met such a field and did not pass for lack of one
  assert.ok(odd > 0)
})

// Why the judge too: compiling does not show that the runtime accepts `request: Request` and a dict body in these files
test('the untouched server of a problem with a field named from builds in the judge', { skip: skipNoApi }, async () => {
  const all = (await load('lld-problems.js')).default
  for (const slug of ['gmail-search', 'google-analytics-visitors', 'tinder-matching']) {
    const d = all[slug]
    const serves = d.problem.endpoints.map((e) => `${e.method} ${e.path}`)
    const callers = [...new Set(d.problem.endpoints.flatMap((e) => e.called_by))]
    const nodes = [...callers.map((c, i) => ({ id: `n${i + 1}`, component: 'client', label: c })), { id: 'n9', component: 'server', label: 'api' }]
    const drawing = { parts: [...callers.map((c, i) => ({ id: `n${i + 1}`, kind: 'client', caller: c })), { id: 'n9', kind: 'server', serves }], arrows: callers.map((c, i) => ({ from: `n${i + 1}`, to: 'n9' })) }
    const files = ensureFiles(empty, { nodes }, blockOf, drawing, d.problem, pageNotes)
    const input = judgeInput(planFiles({ nodes }, blockOf, files), drawing, files)
    const result = await judge.runBrowser({ data: d, canvas: input.canvas, files: input.files, runtime })
    assert.deepEqual(result.errors, [], slug)
    assert.deepEqual(result.notWritten, serves, slug)
  }
})

// Why: a reader should see what to write as on LeetCode: typed signature, one worked example, the errors; and problem.yaml's words must never break the file
test('a server handler starts with its signature, an example and its errors, whatever the words are', () => {
  const body = { type: 'object', fields: { code: { type: 'string' } } }
  const endpoint = {
    title: 'Open "a" \\ link', method: 'GET', path: '/links/{code}', request: { path_params: { code: { type: 'string' } } }, response: { status: 200, body },
    errors: [{ status: 404, code: 'not_found', when: 'no """link""" has it' }],
    examples: [{ request: { path: { code: 'x' } }, response: { status: 404, body: {} } }, { request: { path: { code: 'abc' } }, response: { status: 200, body: { code: 'abc', live: true, end: null } } }],
  }
  const made = (e) => templateOf({ stem: 'api', name: 'api', block: 'server', problem: { endpoints: [e] }, serves: ['GET /links/{code}'], servesOf: () => [], outgoing: [], incoming: [] })
  const text = made(endpoint)
  assert.ok(text.includes('def open_a_link(code: str) -> dict:\n    """Open "a" \\\\ link.\n'), text)
  assert.ok(text.includes('      Input:  code = "abc"\n      Return: {"code": "abc", "live": True, "end": None}\n'), text)
  assert.ok(text.includes(`      fail(404, "not_found")  when no '''link''' has it\n`), text)
  assert.match(text, /^def fail\(status, code\):\n {4}raise HTTPException\(status, detail=\{"error": code\}\)$/m)
  // no errors, no helper
  assert.doesNotMatch(made({ ...endpoint, errors: [] }), /def fail/)
})

// Why every service in one drawing: a starting file that does not build, or a client under another name, shows here before a reader meets it
const GOOGLE = [
  ['n3', 'gcp.cloud-run', 'Link API', EPS], ['n4', 'gcp.cloud-storage', 'Images'], ['n5', 'gcp.firestore', 'Link docs'], ['n6', 'gcp.bigtable', 'Click rows'],
  ['n7', 'gcp.spanner', 'Links db'], ['n8', 'gcp.cloud-tasks', 'Mail jobs'], ['n9', 'gcp.pubsub', 'Link opens'], ['n10', 'gcp.eventarc', 'Link news'],
  ['n11', 'gcp.agent-search', 'Link index'], ['n13', 'gcp.cloud-run-functions', 'On news'],
]
const GOOGLE_ARROWS = [
  ['n2', 'n3'], ['n1', 'n3'], ...['n4', 'n5', 'n6', 'n7', 'n8', 'n9', 'n10', 'n11'].map((to) => ['n3', to]), ['n10', 'n13'], ['n8', 'n13'], ['n9', 'n13'],
]

test('the starting files of every Google Cloud service build, run and call their part', { skip: skipNoApi }, async () => {
  const made = await cloudBuild(GOOGLE, GOOGLE_ARROWS)
  for (const line of [
    'images = storage.Client()', 'link_docs = firestore.Client(', 'click_rows = data.BigtableDataClient()', 'links_db = spanner.Client()', 'mail_jobs = tasks_v2.CloudTasksClient(',
    'link_opens = pubsub_v1.PublisherClient(', 'link_news = eventarc_publishing_v1.PublisherClient(', 'link_index = discoveryengine_v1.SearchServiceClient(',
  ]) assert.ok(made.text('link_api.py').includes(`\n${line}`), line)
  assert.doesNotMatch(made.text('link_api.py'), /^from katta import .*(blob|queue|topic|docs|search|sql|cql)/m)
  // a `#` line in a .cql file does not build, and without the family cf the code would start with katta's client
  assert.match(made.text('click_rows.cql'), /^-- click_rows\.cql: .*\nCREATE TABLE click_rows \(row_key text PRIMARY KEY, cf text\)/m)
  assert.doesNotMatch(made.text('click_rows.cql'), /^#/m)
  const result = await run(made.input())
  assert.deepEqual(result.errors, [])
  assert.deepEqual(result.notWritten, EPS)

  // the calls of the notes, on the clients the starting lines made
  fill(made, 'links_db.sql', /$/, 'CREATE TABLE items (id TEXT PRIMARY KEY, name TEXT);\n')
  fill(made, 'link_api.py', /(def create_a_link\(.*\n) {4}"""[\s\S]*?"""\n {4}pass/, lines([
    'images.blob("a1.txt").upload_from_string("hello")', 'link_docs.document("a1").set({"name": "Asha"})', 'click_rows.mutate_row("a1", data.SetCell("cf", "name", "Asha"))',
    'with links_db.batch() as batch: batch.insert_or_update("items", ("id", "name"), [("a1", "Asha")])',
    'mail_jobs.create_task(parent=mail_jobs.queue_path("p", "us-central1", "mail-jobs"), task={"http_request": {"url": "https://on_news/tasks", "body": b"hello"}})',
    'link_opens.publish("projects/p/topics/link_opens", b"hello").result()', 'return {"code": "abcd", "short_url": "x"}',
  ]))
  fill(made, 'on_news.py', '    pass', '    print("ran", request.method, request.path)\n    return "ok"')
  const sent = await send(made, 'POST', '/links', { url: 'https://example.com/a' })
  assert.equal(sent.ok, true, JSON.stringify(sent.errors))
  assert.equal(sent.trace.error, null, JSON.stringify(sent.trace.error))
  const later = await send(made, 'GET', '/links/{code}')
  const background = [...sent.background, ...later.background]
  assert.deepEqual(background.map((d) => d.error).filter(Boolean), [])
  // the arrow from the queue and the one from the topic both start the function
  const said = background.flatMap((d) => d.logs || []).join('\n')
  for (const word of ['ran POST /tasks', 'ran POST /']) assert.ok(said.split('\n').some((l) => l.includes(word)), `${word} in:\n${said}`)
})

// Why all in one drawing, as for the other clouds
const AWS = [
  ['n3', 'aws.ec2', 'Link API', EPS], ['n4', 'aws.s3', 'Images'], ['n5', 'aws.dynamodb', 'Link counts'], ['n6', 'aws.sqs', 'Mail jobs'],
  ['n7', 'aws.sns', 'Link news'], ['n8', 'aws.eventbridge', 'Link events'], ['n9', 'aws.kinesis-data-streams', 'Click log'],
  ['n10', 'aws.eventbridge-scheduler', 'Nightly'], ['n11', 'aws.lambda', 'Handlers', []],
]
const AWS_ARROWS = [
  ['n2', 'n3'], ['n1', 'n3'], ...['n4', 'n5', 'n6', 'n7', 'n8', 'n9', 'n10'].map((to) => ['n3', to]),
  ...['n6', 'n7', 'n8', 'n9', 'n10'].map((from) => [from, 'n11']),
]

test('the starting files of every AWS service build, run and call their part', { skip: skipNoApi }, async () => {
  const made = await cloudBuild(AWS, AWS_ARROWS)
  for (const line of [
    'images = boto3.client("s3")', 'link_counts = boto3.resource("dynamodb").Table(', 'mail_jobs = boto3.resource("sqs").Queue(', 'link_news = boto3.resource("sns").Topic(',
    'link_events = boto3.client("events")', 'click_log = boto3.client("kinesis")', 'nightly = boto3.client("scheduler")',
  ]) assert.ok(made.text('link_api.py').includes(`\n${line}`), line)
  assert.doesNotMatch(made.text('link_api.py'), /^from katta import .*(blob|kv|queue|stream|topic)/m)
  const result = await run(made.input())
  assert.deepEqual(result.errors, [])
  assert.deepEqual(result.notWritten, EPS)

  // the calls of the notes, on the clients the starting lines made; the schedule they name is declared, as its file shows
  fill(made, 'nightly.yaml', /^schedules: \{\}/m, 'schedules:\n  nightly: {cron: "0 3 * * *", target: handlers}')
  fill(made, 'link_api.py', /(def create_a_link\(.*\n) {4}"""[\s\S]*?"""\n {4}pass/, lines([
    'images.put_object(Bucket="images", Key="a1.txt", Body=b"hello")', 'assert images.get_object(Bucket="images", Key="a1.txt")["Body"].read() == b"hello"',
    'assert [o["Key"] for o in images.list_objects_v2(Bucket="images", Prefix="a").get("Contents", [])] == ["a1.txt"]', 'images.delete_object(Bucket="images", Key="a1.txt")',
    'link_counts.put_item(Item={"id": "a1", "n": 1}, ConditionExpression="attribute_not_exists(id)")', 'link_counts.update_item(Key={"id": "a1"}, UpdateExpression="ADD n :one", ExpressionAttributeValues={":one": 1})',
    'assert link_counts.get_item(Key={"id": "a1"}).get("Item")["n"] == 2', 'link_counts.delete_item(Key={"id": "a1"})',
    'mail_jobs.send_message(MessageBody="hello")', 'mail_jobs.receive_messages(MaxNumberOfMessages=10, WaitTimeSeconds=5)',
    'link_news.publish(Message="hello")', 'link_news.publish_batch(PublishBatchRequestEntries=[{"Id": "1", "Message": "hello"}])',
    'link_events.put_events(Entries=[{"Source": "app", "DetailType": "ItemCreated", "Detail": \'{"id": "a1"}\', "EventBusName": "link_events"}])',
    'click_log.put_record(StreamName="click_log", Data=b"hello", PartitionKey="a1")', 'click_log.put_records(StreamName="click_log", Records=[{"Data": b"hello", "PartitionKey": "a1"}])',
    'assert nightly.get_schedule(Name="nightly")["State"]', 'assert [s["Name"] for s in nightly.list_schedules()["Schedules"]] == ["nightly"]',
    'return {"code": "abcd", "short_url": "x"}',
  ]))
  fill(made, 'handlers.py', '    pass', '    print("ran", sorted(event))')
  const sent = await send(made, 'POST', '/links', { url: 'https://example.com/a' })
  assert.equal(sent.ok, true, JSON.stringify(sent.errors))
  assert.equal(sent.trace.error, null, JSON.stringify(sent.trace.error))
  const later = await send(made, 'GET', '/links/{code}')
  const background = [...sent.background, ...later.background]
  assert.deepEqual(background.map((d) => d.error).filter(Boolean), [])
  // the topic's and the queue's arrows both start the function
  const said = background.flatMap((d) => d.logs || []).join('\n')
  assert.ok(said.includes("ran ['Records']"), said)
})

const MANAGED = [
  ['n3', 'server', 'Link API', EPS], ['n4', 'aws.appsync', 'Live'], ['n5', 'notification', 'Notify'], ['n6', 'workflow', 'Order flow'], ['n7', 'function', 'Charge'],
]
// the customer's app also holds a socket to the gateway, which is not how its requests enter
const MANAGED_ARROWS = [['n1', 'n3'], ['n2', 'n3'], ['n1', 'n4'], ['n3', 'n4'], ['n3', 'n5'], ['n3', 'n6'], ['n6', 'n7']]

test('the starting files of the realtime gateway, notification and workflow build, run and call their part', { skip: skipNoApi }, async () => {
  const made = await cloudBuild(MANAGED, MANAGED_ARROWS)
  // Why notify_2: a part named like the client would hide it in the calling file
  for (const line of ['from katta import APIRouter, BaseModel, HTTPException, realtime, notify, workflow', 'live = realtime("live")', 'notify_2 = notify("notify_2")', 'order_flow = workflow("order_flow")']) {
    assert.ok(made.text('link_api.py').includes(`\n${line}\n`), `${line} in:\n${made.text('link_api.py')}`)
  }
  assert.match(made.text('live.yaml'), /^auto_join: \[\]/m)
  assert.match(made.text('notify_2.yaml'), /^rate_limit_per_s: \{\}/m)
  assert.match(made.text('order_flow.yaml'), /^StartAt: Start$/m)
  assert.equal(callerProblem(made.input().canvas), null)
  assert.equal(judge.mainPyText({ problem: data.problem, canvas: made.input().canvas, runtime }).ok, true)
  assert.deepEqual((await run(made.input())).errors, [])
  // Why the Task as the file's comment shows it: the line offered must work when the reader turns it on
  fill(made, 'order_flow.yaml', /^StartAt: Start$/m, 'StartAt: Work')
  fill(made, 'order_flow.yaml', /# Work:/, 'Work:')
  fill(made, 'charge.py', '    pass', '    print("charged")')
  fill(made, 'link_api.py', /(def create_a_link\(.*\n) {4}"""[\s\S]*?"""\n {4}pass/, lines([
    'live.send_to_connection("c1", {"text": "hi"})', 'notify_2.send_email("asha@example.com", "Hello", "Your link")', 'order_flow.start_execution(input="{}")',
    'return {"code": "abcd", "short_url": "x"}',
  ]))
  const sent = await send(made, 'POST', '/links', { url: 'https://example.com/a' })
  assert.equal(sent.trace.error, null, JSON.stringify(sent.trace.error))
  // the send panel says each call in words
  const said = pathRows(sent.trace).map((r) => r.operation)
  for (const words of ['send to one connection', 'send an email', 'start a run']) assert.ok(said.includes(words), `${words} in ${said}`)

  // a problem's own test with the steps of a user's app and phone: it judges, and the result still draws
  const steps = [
    { connect: { id: 'c1' } }, { send: 'POST /links', body: { url: 'https://example.com/a' }, expect: { status: 201 } },
    { received: { id: 'c1', messages: [{ text: 'hi' }] } }, { delivered: { to: 'asha@example.com', messages: [{}] } }, { disconnect: { id: 'c1' } },
  ]
  const own = { ...data, visible: [{ id: 'L-S-us-99', title: 'A new link is pushed', why: 'test', kind: 'example', catches: [], steps }] }
  const result = await judge.runBrowser({ data: own, canvas: made.input().canvas, files: made.input().files, runtime })
  const test99 = result.results.find((t) => t.id === 'L-S-us-99')
  assert.equal(test99.status, 'pass', JSON.stringify(test99.details))
  assert.equal(stepsOf(test99).length, 1)
})

// Why: a drawing saved while these parts had no simulator must open, gain only their files and keep the reader's code
test('a saved drawing that already holds these parts gains their files and keeps the edited code', { skip: skipNoApi }, async () => {
  const before = await cloudBuild(MANAGED.filter(([id]) => id === 'n3'), [['n1', 'n3'], ['n2', 'n3']])
  fill(before, 'link_api.py', '    pass', '    return None')
  const now = await cloudBuild(MANAGED, MANAGED_ARROWS, before.files)
  assert.equal(now.text('link_api.py'), before.text('link_api.py'))
  for (const name of ['live.yaml', 'notify_2.yaml', 'order_flow.yaml', 'charge.py']) assert.ok(now.file(name), name)
  assert.match(now.starting().noteOf('n3').parts.live.join('\n'), /live = realtime\("live"\)|live\.send_to_group/)
  assert.deepEqual((await run(now.input())).errors, [])
})

// Why: another cloud's parts and the generic ones must start as before
test('parts with no library start with katta\'s clients, on Azure and elsewhere', { skip: skipNoApi }, async () => {
  const made = await cloudBuild(
    [['n3', 'azure.app-service', 'API', EPS], ['n4', 'azure.managed-redis', 'Hot'], ['n5', 'azure.database-postgresql', 'Rows'], ['n6', 'aws.s3', 'Files'], ['n7', 'queue', 'Jobs'], ['n8', 'azure.functions', 'Consumer']],
    [['n1', 'n3'], ['n2', 'n3'], ['n3', 'n4'], ['n3', 'n5'], ['n3', 'n6'], ['n3', 'n7'], ['n7', 'n8']],
  )
  // aws.s3 has a library of its own now, so it alone starts with boto3
  assert.match(made.text('api.py'), /^from katta import APIRouter, BaseModel, HTTPException, redis, sql, queue$/m)
  // files_2: `files` is the name of the shared file system's client, so a part labelled Files may not take it
  assert.match(made.text('api.py'), /^files_2 = boto3\.client\("s3"\)$/m)
  assert.doesNotMatch(made.text('api.py'), /katta\.azure/)
  // a generic queue has no Azure trigger, so the function keeps the plain handler, which builds
  assert.match(made.text('consumer.py'), /def handler\(event, context=None\):/)
  assert.deepEqual((await run(made.input())).errors, [])
})

// Why: code written before the libraries opens its parts by katta's clients and their old names, and it must keep working though the reader touched nothing
test('old generic code on Azure parts keeps building and running; the cloud shape comes to a part whose own file says so', { skip: skipNoApi }, async () => {
  const list = (table, queue, cosmos, functions) => [
    ['n3', 'azure.app-service', 'Link API', EPS], ['n4', table, 'Link counts'], ['n5', queue, 'Click jobs'], ['n6', cosmos, 'Link docs'], ['n7', 'worker', 'Clicks'],
    ['n8', functions, 'Nightly'], ['n9', 'scheduler', 'Clock'],
  ]
  const arrows = [['n1', 'n3'], ['n2', 'n3'], ['n3', 'n4'], ['n3', 'n5'], ['n3', 'n6'], ['n5', 'n7'], ['n9', 'n8']]
  const old = await cloudBuild(list('key-value-store', 'queue', 'document-database', 'function'), arrows)
  fill(old, 'link_api.py', /(def create_a_link\(.*\n) {4}"""[\s\S]*?"""\n {4}pass/, lines([
    'link_counts.put_item(Item={"id": "a1", "n": 1})', 'link_counts.get_item(Key={"id": "a1"})["Item"]["n"]', 'click_jobs.send_message(MessageBody="hi")',
    'link_docs.insert_one({"_id": "a1", "name": "x"})', 'return {"code": "abcd", "short_url": "x"}',
  ]))
  fill(old, 'clicks.py', '    pass', '    print(msg["Body"])')
  fill(old, 'nightly.py', '    pass', '    print("ran")')

  const drawn = list('azure.table-storage', 'azure.queue-storage', 'azure.cosmos-db', 'azure.functions')
  const now = await cloudBuild(drawn, arrows, old.files)
  // the old names and shapes stay, in the files and in the notes offered to the edited code
  assert.deepEqual(now.files.files, old.files.files)
  assert.match(now.starting().noteOf('n3').parts.link_counts.join('\n'), /link_counts = kv\("link_counts"\)/)
  // the edited handler is not a function app, so no schedule starts firing it
  assert.match(now.text('clock.yaml'), /^schedules: \{\}/m)
  const result = await run(now.input())
  assert.deepEqual(result.errors, [])
  const sent = await send(now, 'POST', '/links', { url: 'https://example.com/a' })
  assert.equal(sent.trace.error, null, JSON.stringify(sent.trace.error))
  // the worker's turn comes while a later request runs
  const background = [...sent.background, ...(await send(now, 'GET', '/links/{code}')).background]
  assert.deepEqual(background.map((d) => d.error).filter(Boolean), [])
  assert.ok(background.flatMap((d) => d.logs || []).join('\n').includes('hi'))

  // an import changes no part's shape: each reads it from its own file, so a part moves over when the reader writes the service's name and keys there
  fill(now, 'link_api.py', /^from katta import/m, 'from katta.azure import TableClient\nfrom katta import')
  now.follow()
  assert.equal(now.text('link_counts.yaml'), old.text('link_counts.yaml'))
  now.files.files[now.file('link_counts.yaml')] = 'tables:\n  linkCounts:\n    partition_key: {name: PartitionKey, type: S}\n    sort_key: {name: RowKey, type: S}\n'
  assert.match(now.starting().noteOf('n3').parts.link_counts.join('\n'), /link_counts = TableClient\(.*"linkCounts"/)

  // a workspace made now starts in the Azure shape
  const fresh = await cloudBuild(drawn, arrows)
  assert.match(fresh.text('link_counts.yaml'), /linkCounts:/)
  assert.match(fresh.text('click_jobs.yaml'), /^ {2}click-jobs:/m)
  assert.match(fresh.text('link_docs.yaml'), /partition_key: \/id/)
  assert.match(fresh.text('link_api.py'), /^link_counts = TableClient\(/m)
  assert.match(fresh.text('nightly.py'), /app = func\.FunctionApp\(/)
})

// Why: an edited settings file is never rewritten, so code that was never touched must not start calling a name it does not declare
test('an edited table or queue file keeps its old name in the untouched code, and a cloud file keeps the cloud shape', { skip: skipNoApi }, async () => {
  const list = (component) => [['n3', 'azure.app-service', 'Link API', EPS], ['n4', component, 'Link counts']]
  const arrows = [['n1', 'n3'], ['n2', 'n3'], ['n3', 'n4']]
  for (const [generic, azure, client, cloudName] of [['key-value-store', 'azure.table-storage', 'kv', 'linkCounts'], ['queue', 'azure.queue-storage', 'queue', 'link-counts']]) {
    const old = await cloudBuild(list(generic), arrows)
    fill(old, 'link_counts.yaml', /$/, '# mine\n')
    const now = await cloudBuild(list(azure), arrows, old.files)
    assert.equal(now.text('link_counts.yaml'), old.text('link_counts.yaml'), azure)
    assert.ok(now.text('link_api.py').includes(`\nlink_counts = ${client}("link_counts")\n`), azure)
    assert.deepEqual((await run(now.input())).errors, [], azure)

    // made as this service and then edited: the file declares the cloud's name, so the code keeps the cloud's library
    const fresh = await cloudBuild(list(azure), arrows)
    fill(fresh, 'link_counts.yaml', /$/, '# mine\n')
    fresh.follow()
    assert.match(fresh.text('link_api.py'), /^from katta\.azure import /m)
    assert.ok(fresh.text('link_api.py').includes(`"${cloudName}"`), cloudName)
    assert.deepEqual((await run(fresh.input())).errors, [], azure)
  }
})

// ---- which shape a cloud part has: what its own file says when the reader edited it or a neighbour (api notes.js) ----

// The reader's own change to one file, after which the untouched ones follow as the page makes them
const edit = (made, name, text) => { made.files = { ...made.files, files: { ...made.files.files, [made.file(name)]: text } }; made.follow() }
const mine = (made, name) => edit(made, name, `${made.text(name)}# mine\n`)
// One link made with the design as it is now: nothing may fail, in the request or in what runs on its own after it
const createLink = async (made) => {
  const first = await send(made, 'POST', '/links', { url: 'https://example.com/a' })
  assert.equal(first.ok, true, JSON.stringify(first.errors))
  assert.equal(first.trace.error, null, JSON.stringify(first.trace.error))
  const later = await send(made, 'GET', '/links/{code}')
  const background = [...first.background, ...later.background]
  assert.deepEqual(background.map((d) => d.error).filter(Boolean), [])
  return background.flatMap((d) => d.logs || []).join('\n')
}
const onCreate = (made, body) => fill(made, 'link_api.py', /(def create_a_link\(.*\n) {4}"""[\s\S]*?"""\n {4}pass/, lines([...body, 'return {"code": "abcd", "short_url": "x"}']))
const API = ['n3', 'azure.app-service', 'Link API', EPS]
const CALLERS = [['n1', 'n3'], ['n2', 'n3']]

// Why: the shape is read back from a file, so every file the page makes must read as the shape it was made in
test('an edit next to a starting file changes nothing in it', { skip: skipNoApi }, async () => {
  const made = await cloudBuild(AZURE, AZURE_ARROWS)
  const before = made.files.files
  const touched = ['link_api.py', 'web_app.py', 'clicks.py', 'bus_reader.py', 'log_reader.py', 'handlers.py', 'clock.yaml']
  for (const name of touched) mine(made, name)
  for (const [path, text] of Object.entries(before)) if (!touched.includes(path.split('/').pop())) assert.equal(made.files.files[path], text, path)
})

test('an arrow from older edited code without the library keeps an untouched table in the shape its file has', { skip: skipNoApi }, async () => {
  const list = [API, ['n4', 'azure.table-storage', 'Links table'], ['n5', 'azure.app-service', 'Old API']]
  const made = await cloudBuild(list, [...CALLERS, ['n3', 'n4']])
  onCreate(made, ['links_table.upsert_entity({"PartitionKey": "a", "RowKey": "1"})'])
  mine(made, 'old_api.py')
  const later = await cloudBuild(list, [...CALLERS, ['n3', 'n4'], ['n5', 'n4']], made.files)
  assert.match(later.text('links_table.yaml'), /linksTable:\n {4}partition_key: \{name: PartitionKey/)
  await createLink(later)
})

test('an edited scheduler file that names no one gives no Azure function a timer it cannot have', { skip: skipNoApi }, async () => {
  const list = (functions) => [API, ['n4', functions, 'Nightly'], ['n5', 'scheduler', 'Clock']]
  const arrows = [...CALLERS, ['n5', 'n4']]
  // an untouched function next to it keeps the shape it has
  const old = await cloudBuild(list('function'), arrows)
  mine(old, 'clock.yaml')
  const now = await cloudBuild(list('azure.functions'), arrows, old.files)
  assert.equal(now.text('nightly.py'), old.text('nightly.py'))
  assert.deepEqual((await run(now.input())).errors, [])
  // a new function fed by it starts from the plain handler
  const before = await cloudBuild([API, ['n5', 'scheduler', 'Clock']], CALLERS)
  mine(before, 'clock.yaml')
  const added = await cloudBuild(list('azure.functions'), arrows, before.files)
  assert.match(added.text('nightly.py'), /def handler\(event, context=None\):/)
  assert.deepEqual((await run(added.input())).errors, [])
  // one the edited file does name starts as the app, with its timer
  const named = await cloudBuild([API, ['n5', 'scheduler', 'Clock']], CALLERS)
  edit(named, 'clock.yaml', 'schedules:\n  nightly: {cron: "0 3 * * *", target: nightly}\n')
  const timed = await cloudBuild(list('azure.functions'), arrows, named.files)
  assert.match(timed.text('nightly.py'), /@app\.timer_trigger\(/)
  assert.deepEqual((await run(timed.input())).errors, [])
})

test('an edited topic or schedule that names a queue keeps the queue it names', { skip: skipNoApi }, async () => {
  const list = (queue) => [API, ['n4', queue, 'Click jobs'], ['n5', 'pubsub', 'News'], ['n6', 'scheduler', 'Clock']]
  const arrows = [...CALLERS, ['n3', 'n5'], ['n5', 'n4'], ['n6', 'n4']]
  const old = await cloudBuild(list('queue'), arrows)
  assert.match(old.text('news.yaml'), /- to: click_jobs$/m)
  mine(old, 'news.yaml')
  edit(old, 'clock.yaml', 'schedules:\n  nightly: {cron: "0 3 * * *", target: click_jobs}\n')
  const now = await cloudBuild(list('azure.queue-storage'), arrows, old.files)
  assert.equal(now.text('click_jobs.yaml'), old.text('click_jobs.yaml'))
  onCreate(now, ['news.publish(Message="hi")'])
  await createLink(now)
})

test('a library imported for another part leaves the table that edited code opens with kv as it is', { skip: skipNoApi }, async () => {
  const list = (table) => [API, ['n4', table, 'Links table'], ['n5', 'azure.blob-storage', 'Images']]
  const arrows = [...CALLERS, ['n3', 'n4'], ['n3', 'n5']]
  const old = await cloudBuild(list('key-value-store'), arrows)
  fill(old, 'link_api.py', /^from katta import/m, 'from katta.azure import BlobServiceClient\nfrom katta import')
  onCreate(old, ['links_table.put_item(Item={"id": "a1"})'])
  const now = await cloudBuild(list('azure.table-storage'), arrows, old.files)
  assert.equal(now.text('links_table.yaml'), old.text('links_table.yaml'))
  await createLink(now)
})

test('an edited table file with other keys is opened with katta\'s client, under the name it declares', { skip: skipNoApi }, async () => {
  const list = [API, ['n4', 'azure.table-storage', 'Link counts']]
  const made = await cloudBuild(list, [...CALLERS, ['n3', 'n4']])
  edit(made, 'link_counts.yaml', 'tables:\n  linkCounts:\n    partition_key: {name: id, type: S}\n')
  assert.match(made.text('link_api.py'), /^link_counts = kv\("linkCounts"\)$/m)
  onCreate(made, ['link_counts.put_item(Item={"id": "a1"})'])
  await createLink(made)
})

test('an edited function app stays one when an arrow from a generic stream is added, and its queue keeps base64 and -poison', { skip: skipNoApi }, async () => {
  const list = [API, ['n4', 'azure.queue-storage', 'Click jobs'], ['n5', 'azure.functions', 'Consumer'], ['n6', 'event-stream', 'Log']]
  const arrows = [...CALLERS, ['n3', 'n4'], ['n4', 'n5']]
  const made = await cloudBuild(list, arrows)
  fill(made, 'consumer.py', '    pass', '    print(msg.get_body().decode())')
  const now = await cloudBuild(list, [...arrows, ['n6', 'n5']], made.files)
  assert.match(now.text('link_api.py'), /^click_jobs = QueueClient\(.*TextBase64EncodePolicy\(\)/m)
  assert.match(now.text('click_jobs.yaml'), /click-jobs-poison/)
  onCreate(now, ['click_jobs.send_message("hi")'])
  // No Azure trigger reads a generic stream, so the judge refuses the new arrow itself and nothing else. The files made with it then run without it
  const said = (await run(now.input())).errors.map((e) => e.message)
  assert.equal(said.length, 1, said.join('\n'))
  assert.match(said[0], /the arrow from log to consumer/)
  const input = now.input()
  input.canvas.arrows = input.canvas.arrows.filter((x) => x.from !== 'log')
  assert.match(await createLink({ input: () => input }), /hi/)
})

// Why: these kinds have no table on the page, so the API's starting text and client line must reach the reader's files and work
const DATA_KINDS = [['n3', 'server', 'Link API', EPS], ['n4', 'vector-database', 'Vectors'], ['n5', 'time-series-database', 'Metrics'], ['n6', 'graph-database', 'Graph'], ['n7', 'file-storage', 'Shared'], ['n8', 'coordination-service', 'Locks']]

test('the starting files of the data kinds and the coordination service build, run and call their part', { skip: skipNoApi }, async () => {
  const made = await cloudBuild(DATA_KINDS, [['n1', 'n3'], ['n2', 'n3'], ...['n4', 'n5', 'n6', 'n7', 'n8'].map((to) => ['n3', to])])
  for (const line of ['vectors = vector("vectors")', 'metrics = timeseries("metrics")', 'graph_2 = graph("graph_2")', 'shared = files("shared")', 'locks = coordination("locks")']) {
    assert.ok(made.text('link_api.py').includes(`\n${line}\n`), `${line} in:\n${made.text('link_api.py')}`)
  }
  assert.match(made.text('vectors.yaml'), /^collections:/m)
  assert.match(made.text('locks.yaml'), /^\{\}/m)
  assert.deepEqual((await run(made.input())).errors, [])
  fill(made, 'link_api.py', /(def create_a_link\(.*\n) {4}"""[\s\S]*?"""\n {4}pass/, lines([
    'locks.put("leader", "a")', 'locks.lock("links").acquire(timeout=0)', 'return {"code": "abcd", "short_url": "x"}',
  ]))
  const sent = await send(made, 'POST', '/links', { url: 'https://example.com/a' })
  assert.equal(sent.ok, true, JSON.stringify(sent.errors))
  assert.equal(sent.trace.error, null, JSON.stringify(sent.trace.error))
  assert.deepEqual(pathRows(sent.trace).filter((r) => String(r.part).includes('locks')).map((r) => r.operation).slice(0, 1), ['write a key'])
})

// ---- the identity, secrets, model, monitoring, warehouse and pipeline kinds, generic and as each cloud's service -----

const LAST = {
  generic: ['identity', 'secrets', 'monitoring', 'ml-model', 'data-warehouse', 'data-pipeline'],
  AWS: ['aws.cognito', 'aws.iam', 'aws.secrets-manager', 'aws.kms', 'aws.cloudwatch', 'aws.x-ray', 'aws.bedrock', 'aws.sagemaker-ai', 'aws.redshift', 'aws.athena', 'aws.glue'],
  'Google Cloud': ['gcp.identity-platform', 'gcp.secret-manager', 'gcp.cloud-kms', 'gcp.cloud-monitoring', 'gcp.cloud-logging', 'gcp.cloud-trace', 'gcp.gemini-enterprise-agent-platform', 'gcp.bigquery', 'gcp.dataflow'],
  Azure: ['azure.entra-id', 'azure.key-vault', 'azure.monitor', 'azure.application-insights', 'azure.foundry', 'azure.machine-learning', 'azure.synapse-analytics', 'azure.stream-analytics'],
}
// Why from the note: the calls a reader is shown must run, as written, on the client the starting line made
// A sentence about the part is indented like a call, so it is left out by its first words
const examples = (note) => note.filter((l) => /^ {2}\S/.test(l) && !/^ {2}(from |Also works|Down:|Every |A call |Keep |For |Each |Check the |\w+ = (boto3\.client|initialize_app|\w+\.\w*Client|identity\(|monitoring\(|ml_model\(|genai\.Client|OpenAI|SecretClient|LogsIngestionClient|pyodbc\.connect)\()/.test(l))
  .map((l) => l.trim().replace(/ {3}#.*$/, ''))

// Why one service a drawing: two parts of one kind start with the same example names (a secret, a namespace), and a call by that name is refused as unclear
const lastDrawing = async (component) => {
  const pipe = /pipeline|glue|dataflow|stream-analytics/.test(component)
  const made = await cloudBuild(
    [['n3', 'server', 'Link API', EPS], ['n4', 'event-stream', 'Clicks'], ['n5', component, 'thing'], ...(pipe ? [['n6', 'data-warehouse', 'history']] : [])],
    [['n1', 'n3'], ['n2', 'n3'], ['n3', 'n4'], ...(pipe ? [['n4', 'n5'], ['n5', 'n6']] : [['n3', 'n5']])],
  )
  assert.deepEqual((await run(made.input())).errors, [], component)
  const calls = pipe ? [] : examples(made.starting().noteOf('n3').parts.thing ?? [])
  assert.ok(pipe || calls.length, `${component} has no example call in its note`)
  fill(made, 'link_api.py', /(def create_a_link\(.*\n) {4}"""[\s\S]*?"""\n {4}pass/, lines([...calls, 'clicks.send(key="a", value="1").get()', 'return {"code": "abcd", "short_url": "x"}']))
  if (pipe) fill(made, 'thing.py', 'def transform(record):\n    pass', 'def transform(record):\n    print("record", record.value)')
  const sent = await send(made, 'POST', '/links', { url: 'https://example.com/a' })
  assert.equal(sent.ok, true, `${component} ${JSON.stringify(sent.errors)}\n${calls.join('\n')}`)
  assert.equal(sent.trace.error, null, `${component} ${JSON.stringify(sent.trace.error)}\n${calls.join('\n')}`)
  const later = await send(made, 'GET', '/links/{code}')
  const background = [...sent.background, ...later.background]
  assert.deepEqual(background.map((d) => d.error).filter(Boolean), [], component)
  if (pipe) assert.ok(background.flatMap((d) => d.logs || []).join('\n').includes('record 1'), `${component} did not read the stream: ${JSON.stringify(background).slice(0, 500)}`)
}

for (const [cloud, services] of Object.entries(LAST)) {
  test(`the starting files of the last kinds build and run, ${cloud}`, { skip: skipNoApi }, async () => {
    const failed = []
    // Why every one tried: one run then names all the services that are broken
    for (const component of services) await lastDrawing(component).catch((err) => failed.push(err.message.slice(0, 600)))
    assert.deepEqual(failed, [])
  })
}

// Why: body["from"] on an optional field would answer 500 to a valid request that leaves it out
test('the comment on a field Python cannot name reads an optional one with .get', () => {
  const body = { type: 'object', fields: { from: { type: 'string', optional: true }, class: { type: 'string' } } }
  const text = templateOf({ stem: 'api', name: 'api', block: 'server', problem: { endpoints: [{ method: 'POST', path: '/x', title: 'X', request: { body }, response: { status: 200 } }] }, serves: ['POST /x'], servesOf: () => [], outgoing: [], incoming: [] })
  assert.match(text, /read it as body\.get\("from"\)\./)
  assert.match(text, /read it as body\["class"\]\./)
})
