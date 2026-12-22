// The problem page's description (22-HLD-JUDGE-PLAN.md H8): built from problem.yaml, its drawing as static HTML, and what the slot shows while it loads or fails.
// Why the vite loader: the description component is .jsx. The real problem.yaml of the URL shortener comes from the generated vendor modules, so those cases
// need the API checkout (they skip without it, like the bundle tests); the pure cases use small hand-made objects.
import test, { before, after } from 'node:test'
import assert from 'node:assert/strict'
import react from '@vitejs/plugin-react'
import { createServer } from 'vite'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { bundleJudge } from '../../dev/judge-bundle.mjs'
import { API_DIR, hasApi, skipNoApi } from '../helpers.mjs'

let server
let describe
let ProblemDescription
let load
let HldDescription
before(async () => {
  if (hasApi) await bundleJudge({ dir: API_DIR })
  server = await createServer({ configFile: false, plugins: [react()], server: { middlewareMode: true }, appType: 'custom', logLevel: 'silent', optimizeDeps: { noDiscovery: true, include: [] } })
  describe = await server.ssrLoadModule('/src/judge2/hld/describe.js')
  ProblemDescription = (await server.ssrLoadModule('/src/judge2/hld/ProblemDescription.jsx')).ProblemDescription
  load = await server.ssrLoadModule('/src/judge2/hld/load.js')
  HldDescription = (await server.ssrLoadModule('/src/judge2/hld/HldDescription.jsx')).HldDescription
})
after(async () => server && server.close())

// ---- the story ----

// Intent: a bullet that wraps onto an indented line stays one bullet, and a list directly after a sentence still starts a list
test('storyBlocks reads paragraphs, wrapped bullets and numbered items', () => {
  const blocks = describe.storyBlocks('First **line**\nsecond line.\n\nDesign it:\n- one thing\n  that wraps\n- two\n\n1. step\n2. next\n\nLast.')
  assert.deepEqual(blocks, [
    { t: 'p', x: 'First **line** second line.' },
    { t: 'p', x: 'Design it:' },
    { t: 'list', ordered: false, items: ['one thing that wraps', 'two'] },
    { t: 'list', ordered: true, items: ['step', 'next'] },
    { t: 'p', x: 'Last.' },
  ])
  assert.deepEqual(describe.storyBlocks(''), [])
})

// ---- shapes ----

test('limitsOf says each limit in words', () => {
  assert.deepEqual(describe.limitsOf({ type: 'string', min_length: 4, max_length: 16, pattern: '^[a-z]+$' }), ['4 to 16 characters', 'pattern ^[a-z]+$'])
  assert.deepEqual(describe.limitsOf({ type: 'integer', min: 1, max: 365 }), ['1 to 365'])
  assert.deepEqual(describe.limitsOf({ type: 'string', max_length: 2048 }), ['at most 2048 characters'])
  assert.deepEqual(describe.limitsOf({ type: 'string', enum: ['a', 'b'] }), ['one of a, b'])
  assert.deepEqual(describe.limitsOf({ type: 'list', items: { type: 'string' }, min_items: 1 }), ['at least 1 items'])
  assert.deepEqual(describe.limitsOf({ type: 'boolean' }), [])
})

test('shapeRows lists object fields by name, nested ones dotted and a list of objects as name[]', () => {
  const rows = describe.shapeRows({
    type: 'object',
    fields: {
      id: { type: 'string', description: 'the id' },
      tags: { type: 'list', items: { type: 'string' }, optional: true },
      owner: { type: 'object', fields: { name: { type: 'string' } } },
      links: { type: 'list', items: { type: 'object', fields: { href: { type: 'string' } } } },
    },
  }, 'body')
  assert.deepEqual(rows.map((r) => [r.name, r.type, r.optional]), [
    ['id', 'string', false], ['tags', 'list of string', true], ['owner', 'object', false], ['owner.name', 'string', false], ['links', 'list of object', false], ['links[].href', 'string', false],
  ])
  assert.equal(rows[0].description, 'the id')
  // a body that is not an object is one row, never lost
  assert.deepEqual(describe.shapeRows({ type: 'list', items: { type: 'string' } }, 'body').map((r) => [r.name, r.type]), [['(whole body)', 'list of string']])
  assert.deepEqual(describe.shapeRows(undefined, 'body'), [])
})

test('requestRows puts path parameters first, then query, then body, each with where it goes', () => {
  const rows = describe.requestRows({
    path_params: { code: { type: 'string' } },
    query: { page: { type: 'integer', optional: true } },
    body: { type: 'object', fields: { url: { type: 'string' } } },
  })
  assert.deepEqual(rows.map((r) => `${r.where}:${r.name}`), ['path:code', 'query:page', 'body:url'])
  assert.deepEqual(describe.requestRows({}), [])
  assert.deepEqual(describe.requestRows(undefined), [])
})

// Intent: an example reads as the call a client would write: parameters filled in, query on the line, the body under it
test('exampleTexts fills the path, adds the query and prints both bodies', () => {
  const get = describe.exampleTexts({ method: 'GET', path: '/links/{code}' }, { name: 'open', request: { path: { code: 'a b' }, query: { x: 1 } }, response: { status: 200, body: { ok: true } } })
  assert.equal(get.request, 'GET /links/a%20b?x=1')
  assert.equal(get.response, '200\n{\n  "ok": true\n}')
  assert.equal(get.name, 'open')
  const post = describe.exampleTexts({ method: 'POST', path: '/links' }, { request: { body: { url: 'u' } }, response: { status: 204 } })
  assert.equal(post.request, 'POST /links\n{\n  "url": "u"\n}')
  assert.equal(post.response, '204')
})

// ---- the whole description ----

const small = {
  slug: 's', title: 'T', story: 'A story.\n\n- bullet', callers: [{ id: 'c', name: 'Caller', description: 'Calls.' }],
  traffic: { peak_rps: 1000, note: 'Evening.' },
  data: { horizon_days: 10, entities: [{ name: 'item', record_bytes: 100, initial_records: 5000, growth_per_day: 10 }] },
  key_skew: { top_fraction: 0.01, top_share: 0.9 }, targets: { max_error_rate: 0.01, recover_within_s: 30 }, caps: { copies: 4 }, rules: ['A rule.'],
  endpoints: [
    { title: 'Get', method: 'GET', path: '/x', called_by: ['c'], traffic_share: 0.995, target: { p99_ms: 50 }, request: {}, response: { status: 200 }, errors: [], examples: [{ request: {}, response: { status: 200 } }], safe_to_retry: true, work_per_request: ['One lookup.'] },
    { title: 'Put', method: 'PUT', path: '/x', called_by: ['c'], traffic_share: 0.005, target: { p99_ms: 90 }, request: {}, response: { status: 200 }, errors: [], examples: [{ request: {}, response: { status: 200 } }], safe_to_retry: false, work_per_request: ['One write.'] },
  ],
}

test('describeProblem names callers, rates and shares in words and numbers', () => {
  const d = describe.describeProblem(small)
  assert.deepEqual(d.endpoints.map((e) => [e.key, e.share, e.rps, e.calledBy]), [['GET /x', '99.5 %', 995, ['Caller']], ['PUT /x', '0.5 %', 5, ['Caller']]])
  assert.equal(d.skew.topPercent, '1 %')
  assert.equal(d.targets.maxErrorPercent, '1 %')
  assert.equal(d.endpoints[0].request.length, 0)
  assert.equal(d.endpoints[0].response.rows.length, 0)
})

test('the description draws each part, and an endpoint with nothing to send or return says so', () => {
  const html = renderToStaticMarkup(createElement(ProblemDescription, { spec: describe.describeProblem(small) }))
  for (const want of ['The story', 'Callers', 'Caller', 'Traffic and data', '1,000 requests a second', 'Endpoints', 'GET /x', 'PUT /x', '995 a second', '50 ms', 'Safe to retry', 'Nothing: no parameters and no body.', 'No body.', 'One lookup.', 'A rule.']) {
    assert.ok(html.includes(want), `missing "${want}"`)
  }
  assert.equal((html.match(/data-testid="hld2-endpoint"/g) || []).length, 2)
})

// Intent: the real URL shortener shows both endpoints with request, response, errors and every example (21 section 3.1)
test('the URL shortener description shows both endpoints in full', { skip: skipNoApi }, async () => {
  const spec = await load.loadHldProblem('url-shortener')
  assert.equal(spec.slug, 'url-shortener')
  const html = renderToStaticMarkup(createElement(ProblemDescription, { spec }))
  for (const want of ['Uber Eats', 'Customer&#x27;s phone', 'Marketing tool', 'GET /links/{code}', 'POST /links', '4,000 requests a second', '3,960 a second', '100 ms', '410', 'gone', 'not_found', 'alias_taken',
    'expires_in_days', '1 to 365', 'GET /links/abc123', '&quot;url&quot;: &quot;https://ubereats.example/offers/flash-sale&quot;', 'Yes: a retried request gives the same answer', 'No: a retried request may do its work a second time', 'Rules']) {
    assert.ok(html.includes(want), `missing "${want}"`)
  }
  assert.equal(spec.endpoints.length, 2)
  // every error of the file is in the page
  assert.equal(spec.endpoints.reduce((n, e) => n + e.errors.length, 0), 7)
  assert.equal(spec.endpoints.reduce((n, e) => n + e.examples.length, 0), 6)
})

// Intent: the YAML is parsed once per problem; a second ask gets the same answer, and a problem with no problems2 folder is an error (there is nothing else to show)
test('loadHldProblem parses once per problem and fails for an unknown one', { skip: skipNoApi }, async () => {
  const first = load.loadHldProblem('url-shortener')
  assert.equal(load.loadHldProblem('url-shortener'), first)
  await assert.rejects(load.loadHldProblem('no-such-problem'), /no problems2 folder/)
  // a failure is forgotten, so Retry really asks again
  const again = load.loadHldProblem('no-such-problem')
  await assert.rejects(again)
  assert.notEqual(load.loadHldProblem('no-such-problem'), again)
  await assert.rejects(load.loadHldProblem('no-such-problem'))
})

// Intent: a failed load shows a plain error with a Retry and nothing of any other description; before that it says it is loading
test('the description slot says loading, then the description, or a plain error with a Retry', () => {
  const slot = (props) => renderToStaticMarkup(createElement(HldDescription, { spec: null, error: null, onRetry() {}, ...props }))
  assert.match(slot({}), /Opening the description/)
  const failed = slot({ error: new TypeError('Failed to fetch dynamically imported module') })
  assert.match(failed, /role="alert"/)
  assert.match(failed, /The problem could not be loaded\./)
  assert.match(failed, />Retry</)
  assert.doesNotMatch(failed, /dynamically imported|Opening the description/)
  assert.match(slot({ spec: describe.describeProblem(small) }), /data-testid="hld2-description"/)
})
