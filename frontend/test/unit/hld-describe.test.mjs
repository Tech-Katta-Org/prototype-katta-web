// The new HLD judge's problem page (22-HLD-JUDGE-PLAN.md H8): the switch, the description built from problem.yaml, and its drawing as static HTML.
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
let enabled
let ProblemDescription
let load
before(async () => {
  if (hasApi) await bundleJudge({ dir: API_DIR })
  server = await createServer({ configFile: false, plugins: [react()], server: { middlewareMode: true }, appType: 'custom', logLevel: 'silent', optimizeDeps: { noDiscovery: true, include: [] } })
  describe = await server.ssrLoadModule('/src/judge2/hld/describe.js')
  enabled = await server.ssrLoadModule('/src/judge2/hld/enabled.js')
  ProblemDescription = (await server.ssrLoadModule('/src/judge2/hld/ProblemDescription.jsx')).ProblemDescription
  load = await server.ssrLoadModule('/src/judge2/hld/load.js')
})
after(async () => server && server.close())

// ---- the switch ----

// Intent: a problem in the switch list has the new judge on a plain visit, and one that is not in it stays on the old judge until its own PR adds it.
// Why a made-up slug for "not in it": every real problem ends up in the list, so naming one here would break the test of the PR that moves it.
test('only the listed problems use the new HLD judge without a query', () => {
  assert.ok(enabled.HLD2_PROBLEMS.includes('url-shortener'))
  assert.equal(new Set(enabled.HLD2_PROBLEMS).size, enabled.HLD2_PROBLEMS.length, 'no slug is listed twice')
  for (const slug of enabled.HLD2_PROBLEMS) {
    assert.equal(enabled.hld2Enabled(slug, ''), true, slug)
    assert.equal(enabled.hld2Enabled(slug, '?early=1'), true, slug)
  }
  assert.equal(enabled.hld2Enabled('not-moved-yet', ''), false)
  assert.equal(enabled.hld2Enabled('not-moved-yet', '?early=1'), false)
})

// Why an empty list as the third argument: it is what the preview query alone does, with no problem switched on
test('?hld2=1 previews the new page, and a problem in the list has it without the query', () => {
  assert.equal(enabled.hld2Enabled('not-moved-yet', '?hld2=1'), true)
  assert.equal(enabled.hld2Enabled('url-shortener', '?early=1&hld2=1', []), true)
  assert.equal(enabled.hld2Enabled('url-shortener', '?hld2=0', []), false)
  assert.equal(enabled.hld2Enabled('url-shortener', '?hld2=true', []), false)
  assert.equal(enabled.hld2Enabled('url-shortener', '', ['url-shortener']), true)
  assert.equal(enabled.hld2Enabled('chat', '', ['url-shortener']), false)
  assert.equal(enabled.hld2Enabled('chat', undefined, ['url-shortener']), false)
})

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

// Intent: the YAML is parsed once per problem; a second ask gets the same answer, and a problem with no problems2 folder is null (the page keeps its old description)
test('loadHldProblem parses once per problem and answers null for an unknown one', { skip: skipNoApi }, async () => {
  const first = load.loadHldProblem('url-shortener')
  assert.equal(load.loadHldProblem('url-shortener'), first)
  assert.equal(await load.loadHldProblem('no-such-problem'), null)
})
