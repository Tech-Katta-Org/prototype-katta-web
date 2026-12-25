// Why this file: the short words of a problem (content/briefs) are what a reader learns it from, so a wrong example, a rule too long or a page too long fails here
import './jsx.mjs'
import './alias.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { BRIEFS, briefOf, checkBrief, endpointOf } from '../dev/briefs.mjs'
import { findApi } from '../dev/data.mjs'
import { fakeStorage, useStorage } from './fake-storage.mjs'

const storage = fakeStorage()
useStorage(() => storage)
globalThis.location ??= new URL('https://prototype.katta.cc/p/syscode/')

const base = join(findApi(), 'content/problems2')
const apiRequire = createRequire(join(findApi(), 'backend/package.json'))
const YAML = apiRequire('yaml')
const { loadDesigns } = apiRequire('./judge2/lld/calibrate/designs.js')
const { shapeProblems } = apiRequire('./judge2/lld/contract/payload.js')
const judge = await import('../../frontend/src/judge2/lld/vendor/lld-judge.js')
const { default: runtimeFiles } = await import('../../frontend/src/judge2/lld/vendor/lld-runtime.js')
const { LLD } = await import('../src/data/lld.js')
const { STATEMENTS } = await import('../src/data/statements.js')
const { loadPyodide } = await import('../node_modules/pyodide/pyodide.mjs')
const { Description } = await import('../src/problem/Description.jsx')

const slugs = readdirSync(BRIEFS).map((file) => file.replace(/\.yaml$/, ''))
const DAY_MS = 86_400_000
let started
const python = () => (started ??= loadPyodide({ env: { ...judge.PYODIDE_ENV }, stdout: () => {}, stderr: () => {} }).then((py) => judge.createBrowserRuntime(py, runtimeFiles)))

// Why these: the service picks ids and codes, so the page's `work-id` or "4821" stands for whatever it first returned
const PICKED = /(_id|^code|_code|^token)$/
// Why `sent`: a value the page itself sent (an alias, a warehouse) is the caller's choice and must come back as it is
function same(expected, actual, { ids, sent }, field = '') {
  // Why only text: `sent_at` is a number the caller chose, and is compared as it is
  if (field.endsWith('_at') && typeof expected === 'string') return assert.match(actual, /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d+)?(Z|\+00:00)$/)
  if (PICKED.test(field)) {
    if (!ids.has(expected)) ids.set(expected, sent.some((text) => text.includes(expected)) ? expected : actual)
    return assert.equal(actual, ids.get(expected), field)
  }
  if (expected === null || typeof expected !== 'object') return assert.equal(actual, expected, field)
  assert.deepEqual(Object.keys(actual).sort(), Object.keys(expected).sort(), field)
  for (const [key, part] of Object.entries(expected)) same(part, actual[key], { ids, sent }, Array.isArray(expected) ? field : key)
}
const known = (text, ids) => [...ids].reduce((out, [name, id]) => out.replaceAll(name, id), text)

for (const slug of slugs) {
  // Why the send engine: it is what "Send a request" runs, so a reader who types an example gets the answer the page shows
  test(`${slug}: the examples, in order, on our correct code`, async () => {
    const { default: data } = await LLD[slug]()
    const { design } = YAML.parse(readFileSync(join(base, slug, 'lld/solution.yaml'), 'utf8'))
    const { canvas, files } = loadDesigns(slug, { root: base }).design(`correct/${design}`)
    const { default: description } = await STATEMENTS[slug]()
    const real = await python()
    // Why the clock is moved here: the panel's sends are a second apart, and an example may come days later
    let wait = 0
    const runtime = new Proxy(real, { get: (of, key) => (key === 'sendRequest' ? (o) => of.sendRequest({ ...o, advance_ms: o.advance_ms + wait }) : Reflect.get(of, key).bind?.(of) ?? Reflect.get(of, key)) })
    const ids = new Map()
    const sent = []
    let first = true
    for (const example of description.sheet.examples) {
      for (const step of [...(example.setup ?? []), example]) {
        wait = (step.later_days ?? 0) * DAY_MS + (step.later_seconds ?? 0) * 1000
        const { method, path, body } = step.request
        const [bare, query] = path.split('?')
        sent.push(JSON.stringify([path, body]))
        const endpoint = endpointOf(data.problem, step.request)
        const send = { method, path: known(bare, ids), caller: endpoint.called_by[0] }
        if (query) send.query = Object.fromEntries(new URLSearchParams(known(query, ids)))
        if (body) send.body = JSON.parse(known(JSON.stringify(body), ids))
        const reply = await judge.sendBrowser({ data, canvas, files, runtime, endpoint: `${endpoint.method} ${endpoint.path}`, send, reset: first })
        first = false
        const answer = reply.trace?.response
        assert.equal(answer?.status_code, step.response.status, `${method} ${path}: ${JSON.stringify(reply).slice(0, 800)}`)
        same(step.response.body, answer.body, { ids, sent })
      }
    }
  })

  // Why the rendered page: what a reader sees is counted, not what a file holds. The limit (S24) is for the words outside the folds; the
  // Constraints fold starts open in HLD, so the count with it is printed beside
  test(`${slug}: the words above the folds are within the limit`, async (t) => {
    const { default: description } = await STATEMENTS[slug]()
    const problem = { number: 1, slug, title: description.title, difficulty: 'easy', topics: ['x'], related: { problems: [] }, description }
    const html = renderToStaticMarkup(createElement(Description, { problem, mode: 'hld' }))
    const words = (markup) => markup.replace(/<[^>]+>/g, ' ').replace(/&#x27;|&quot;|&amp;|&lt;|&gt;/g, "'").split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length
    const fold = /<details class="fold"( open="")?>(<summary>.*?<\/summary>).*?<\/details>/gs
    const outside = words(html.replace(fold, ''))
    const seen = words(html.replace(fold, (whole, open, title) => (open ? whole : title)))
    const limit = description.endpoints.length >= 4 ? 350 : 250
    t.diagnostic(`${outside} words above the folds, limit ${limit}; ${seen} with the fold that starts open`)
    assert.ok(outside <= limit, `${outside} words, limit ${limit}`)
    for (const rule of description.sheet.rules) assert.ok(rule.split(/\s+/).length <= 20, rule)
    assert.match(html, /class="estimates"/)
  })
}

// Why: a typed example that the description does not allow must stop the build, not reach a reader
test('the build refuses a wrong example and an empty rule list', () => {
  const problemYaml = readFileSync(join(base, 'url-shortener/problem.yaml'), 'utf8')
  const spec = YAML.parse(problemYaml)
  const good = briefOf({ apiDir: findApi(), slug: 'url-shortener', problemYaml, parseYaml: (text) => YAML.parse(text) })
  const refused = (change, why) => {
    const sheet = structuredClone(good)
    change(sheet)
    assert.throws(() => checkBrief('x', sheet, spec, shapeProblems), why)
  }
  refused((s) => (s.rules = []), /rules is empty/)
  refused((s) => (s.examples[0].request.body.ttl = 1), /body has no field "ttl"/)
  refused((s) => delete s.examples[0].request.body.url, /body lacks "url"/)
  refused((s) => (s.examples[0].request.body.alias = 'a-b'), /alias does not match/)
  refused((s) => (s.examples[0].response.status = 200), /answers no 200/)
  refused((s) => (s.examples[0].response.body.id = 'x'), /has no field "id"/)
  refused((s) => (s.examples[2].response.body.error = 'taken'), /alias_taken/)
  refused((s) => (s.examples[1].request.path = '/link/diwali'), /no endpoint/)
  refused((s) => (s.examples[1].sample = 1), /unknown key "sample"/)
  refused((s) => s.examples.push(s.examples[1]), /1 to 4/)
  assert.equal(briefOf({ apiDir: findApi(), slug: 'paste-bin', problemYaml, parseYaml: YAML.parse }), undefined)
})
