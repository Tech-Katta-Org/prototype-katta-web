import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { test } from 'node:test'
import { CUSTOMERS, pictureOf, readDesign } from '../src/build/design.js'
import { parseMarkdown } from '../src/build/markdown.js'
import { BUILD_PROBLEMS } from '../src/build/problems.js'
import { WORDS, startRun, waitForRun } from '../src/backend/engine.js'
import { parseRoute } from '../src/router.js'

const content = (name) => readFileSync(new URL(`../src/build/content/${name}`, import.meta.url), 'utf8')

test('every problem has its page, statement and a starting design that can be read', () => {
  assert.deepEqual(readdirSync(new URL('../src/build/content/', import.meta.url)).sort(), ['guide.md', ...BUILD_PROBLEMS.flatMap((p) => [`${p.slug}.md`, `${p.slug}.yaml`])].sort())
  for (const { slug, title } of BUILD_PROBLEMS) {
    assert.deepEqual(parseRoute(`/build/${slug}`, false, '/'), { page: 'buildProblem', slug })
    assert.equal(parseMarkdown(content(`${slug}.md`))[0].x, title)
    const { drawing, error } = readDesign(content(`${slug}.yaml`))
    assert.equal(error, undefined)
    // each request of the statement's first table has its function
    const [table] = parseMarkdown(content(`${slug}.md`)).filter((b) => b.t === 'table')
    const asked = table.rows.map(([request]) => request.replaceAll('`', '').replace(/\?.*/, '')).sort()
    assert.deepEqual(Object.values(drawing.boxes).map((b) => b.starts).filter(Boolean).sort(), asked, slug)
  }
  assert.deepEqual(parseRoute('/build', false, '/'), { page: 'build' })
  assert.deepEqual(parseRoute('/build/nope', false, '/'), { page: 'notFound' })
})

test('the guide and statements leave no markup on the page', () => {
  for (const name of readdirSync(new URL('../src/build/content/', import.meta.url)).filter((n) => n.endsWith('.md'))) {
    const blocks = parseMarkdown(content(name))
    for (const b of blocks) if (b.t === 'p') assert.ok(!/^\s*(#|\||```|- )/.test(b.x), `${name}: ${b.x.slice(0, 60)}`)
    for (const b of blocks) if (b.t === 'table') for (const row of b.rows) assert.equal(row.length, b.head.length, `${name}: ${row[0]}`)
  }
})

test('a text that can not be read says where', () => {
  assert.deepEqual(readDesign('boxes:\n  A: {type: lambda, starts: GET /{code}}\n').error.line, 2)
  assert.match(readDesign('boxes:\n  A: {type: lambda, starts: GET /{code}}\n').error.message, /in quotes/)
  assert.equal(readDesign('boxes:\n  A: {type: sqs}\n  A: {type: sqs}\n').error.line, 3)
  assert.match(readDesign('').error.message, /three parts/)
  assert.match(readDesign('boxes: {A: {type: sqs}}\nstep: {}\n').error.message, /"step" is not a part/)
  assert.match(readDesign('boxes: &a {A: {type: sqs}}\narrows: *a\n').error.message, /Aliases/)
})

test('the picture follows requests from the customers through queues', () => {
  const { drawing } = readDesign('boxes:\n  Q: {type: sqs, after_tries: 3, then: Dead}\n  Dead: {type: sqs}\n  Web: {type: lambda, starts: POST /a}\n  Work: {type: lambda, starts: Q}\n  T: {type: dynamodb}\narrows:\n  Web: [Q, Gone]\n  Work: [T]\n')
  const { nodes, edges } = pictureOf(drawing)
  assert.deepEqual(Object.fromEntries(nodes.map((n) => [n.id, n.column])), { [CUSTOMERS]: 0, Web: 1, Q: 2, Work: 3, Dead: 3, T: 4 })
  assert.equal(edges.length, 5)
})

test('half written designs still make a picture', () => {
  for (const text of ['boxes: {A: }', 'boxes: {A: {}, B: {type: 7, starts: 3}}\narrows: [A]', 'boxes: {A: {type: sqs}}\narrows: {A: [{to: }, null, A], B: 3}', 'boxes: {A: {type: cdn}, B: {type: lambda, starts: GET /}}']) {
    const { drawing, error } = readDesign(text)
    assert.equal(error, undefined, text)
    pictureOf(drawing)
  }
})

const answer = (status, body) => ({ status, ok: status < 300, json: async () => body })
const sleep = async () => {}

test('a run is sent without cookies and followed to its result', async () => {
  const states = []
  const answers = [answer(202, { id: 'r1' }), answer(200, { state: 'waiting', ahead: 1 }), answer(502), answer(200, { state: 'done', result: { ending: 'judged', tests: [] } })]
  const calls = []
  const fetcher = async (url, options) => (calls.push([url, options]), answers.shift())
  const id = await startRun({ problem: 'wallet', version: 1, drawing: {} }, { fetcher })
  const result = await waitForRun(id, { fetcher, sleep, onState: (s) => states.push(s) })
  assert.deepEqual([id, result.ending, states], ['r1', 'judged', [{ state: 'waiting', ahead: 1 }]])
  assert.ok(calls.every(([, o]) => o.credentials === 'omit'))
  assert.equal(calls[0][1].body, '{"problem":"wallet","version":1,"drawing":{}}')
})

test('what goes wrong is told in words', async () => {
  const send = (status) => startRun({}, { fetcher: async () => answer(status, {}) })
  await assert.rejects(send(503), { words: WORDS.busy })
  await assert.rejects(send(429), { words: WORDS.tooMany })
  await assert.rejects(send(400), { words: WORDS.odd })
  await assert.rejects(startRun({}, { fetcher: async () => Promise.reject(new TypeError('x')) }), { words: WORDS.offline })
  const wait = (made) => waitForRun('a', { sleep, fetcher: async () => made })
  await assert.rejects(wait(answer(404)), { words: WORDS.lost })
  await assert.rejects(wait(answer(502)), { words: WORDS.offline })
  assert.equal((await wait(answer(200, { state: 'done', result: null }))).ending, 'our_fault')
})
