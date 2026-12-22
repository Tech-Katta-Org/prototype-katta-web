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
