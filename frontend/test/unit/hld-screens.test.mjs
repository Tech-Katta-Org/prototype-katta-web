// The new HLD judge's screens (22-HLD-JUDGE-PLAN.md H8 part 2): the result screen for a Run and a Submit, the words of a refused Submit, Go for LLD, the Submit calls
// against a stubbed fetch, the one-time move of the old Serves lists and the starting canvas. The result screen is JSX, so it is loaded through Vite's server-side loader and drawn to
// static HTML; its inputs are the real judge's results for the URL shortener's calibration drawings (the API checkout is needed, those cases skip without it).
import test, { before, after } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import react from '@vitejs/plugin-react'
import { createServer } from 'vite'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import * as api from '../../src/api.js'
import { bundleJudge } from '../../dev/judge-bundle.mjs'
import { buildCatalog } from '../../src/canvas/catalog.js'
import { callerFile, describeProblem } from '../../src/judge2/hld/describe.js'
import { toDesign } from '../../src/judge2/hld/design.js'
import { clearServes, migrateServes, readServes, servesKey } from '../../src/judge2/hld/servesStore.js'
import { SUBMIT_LIMITS_TEXT, submitErrorText } from '../../src/judge2/hld/submitText.js'
import { CHECKING, CHECK_FAILED, FINISH_FIRST, LLD_COMING, STAGES, busiestText, countText, groupByStage, headroomText, lldNote, percent, stageStates, toneOf, whyOf } from '../../src/judge2/hld/view.js'
import { kitDoc } from '../../src/problem/kit.js'
import { API_DIR, hasApi, skipNoApi } from '../helpers.mjs'

const problemDir = path.join(API_DIR, 'content/problems2/url-shortener')
let server
let HldResult
let judge
let catalog
let spec
let bandResult

before(async () => {
  server = await createServer({ configFile: false, plugins: [react()], server: { middlewareMode: true }, appType: 'custom', logLevel: 'silent', optimizeDeps: { noDiscovery: true, include: [] } })
  ;({ HldResult } = await server.ssrLoadModule('/src/judge2/hld/HldResult.jsx'))
  if (!hasApi) return
  await bundleJudge({ dir: API_DIR })
  judge = await import(pathToFileURL(path.resolve('src/judge2/hld/vendor/hld-judge.js')).href)
  catalog = buildCatalog(JSON.parse(readFileSync(path.join(API_DIR, 'content/components.json'), 'utf8')))
  spec = describeProblem(judge.parseYaml(readFileSync(path.join(problemDir, 'problem.yaml'), 'utf8'), 'problem.yaml'))
  // the server's own banding, so the Submit view below is what the route sends
  bandResult = createRequire(import.meta.url)(path.join(API_DIR, 'backend/judge2/hld/submit/band.js')).bandResult
})
after(async () => server && server.close())

// A real Run of a calibration drawing, as the page would send it: the parts get the canvas's own ids (n1, n2, ...), so the judge's sentences name n-ids and the screen
// must swap them for the reader's names; the canvas has the same parts, labelled the way a reader would
const runOf = async (file) => {
  const design = judge.parseYaml(readFileSync(path.join(problemDir, 'hld/designs', file), 'utf8'), file)
  const id = new Map(design.parts.map((p, i) => [p.id, `n${i + 1}`]))
  const parts = design.parts.map((p) => ({ ...p, id: id.get(p.id) }))
  const arrows = design.arrows.map((a) => ({ from: id.get(a.from), to: id.get(a.to) }))
  const result = await judge.runHld({
    problemYaml: readFileSync(path.join(problemDir, 'problem.yaml'), 'utf8'),
    hldYaml: readFileSync(path.join(problemDir, 'hld/hld.yaml'), 'utf8'),
    visibleTestsYaml: readFileSync(path.join(problemDir, 'hld/tests.visible.yaml'), 'utf8'),
    design: { parts, arrows },
  })
  const doc = { v: 1, nodes: parts.map((p, i) => ({ id: p.id, component: p.kind === 'client' ? 'client' : p.kind, pos: [i, 0, 0], label: p.name })), groups: [], edges: [] }
  return { result, doc }
}
const html = (props) => renderToStaticMarkup(createElement(HldResult, { onSelect() {}, ...props }))

// ---- the result screen ----

// Intent: a result kept while the reader edits names its parts as they were sent. Deleting one must not show its id or renumber the others, and only parts still on
// the canvas are buttons (an id given to a new part of another kind is not the old part)
test('a kept result is named from the canvas it was sent with, in the Run, Submit and stored views', { skip: skipNoApi }, async () => {
  const { HldRunPane, HldResultTab } = await server.ssrLoadModule('/src/judge2/hld/HldPanes.jsx')
  const { result, doc } = await runOf('correct/cdn-sql-cache.yaml')
  const node = (id, component) => ({ id, component, pos: [0, 0, 0] })
  // two unnamed servers, so their names are numbered
  const servers = doc.nodes.filter((n) => n.component === 'server').map((n) => n.id)
  assert.ok(servers.length >= 2, 'the drawing has two servers')
  const sent = { ...doc, nodes: doc.nodes.map((n) => (servers.includes(n.id) ? node(n.id, 'server') : n)) }
  const live = { ...sent, nodes: sent.nodes.filter((n) => n.id !== servers[0]) }
  const reused = { ...live, nodes: [...live.nodes, node(servers[0], 'cache')] }
  const check = (h) => {
    assert.match(h, />App server 1</)
    assert.match(h, />App server 2</)
    assert.doesNotMatch(h, /<button type="button" class="loc">App server 1</, 'the deleted part is not a link')
    assert.match(h, /<button type="button" class="loc">App server 2</)
  }
  const props = { catalog, onSelect() {} }
  for (const now of [live, reused]) check(renderToStaticMarkup(createElement(HldRunPane, { ...props, run: { phase: 'done', result, doc: sent }, doc: now })))
  const banded = bandResult(result)
  check(renderToStaticMarkup(createElement(HldResultTab, { ...props, signedIn: true, doc: live, hld: { submit: { phase: 'done', result: banded, doc: sent } } })))
  const stored = { submit: { phase: 'idle' }, latest: { state: 'ready', result: banded }, latestDoc: sent }
  check(renderToStaticMarkup(createElement(HldResultTab, { ...props, signedIn: true, doc: live, hld: stored })))
  // a stored result first read after the part was gone has no name to keep: it says what the part was, not its id
  const after = renderToStaticMarkup(createElement(HldResultTab, { ...props, signedIn: true, doc: live, hld: { ...stored, latestDoc: live } }))
  assert.match(after, />App server \(removed\)</)
  assert.doesNotMatch(after, new RegExp(`>${servers[0]}<`))
})

// Intent: a part link pressed while Connect is on must end the tool, or the link pans nothing now and the camera jumps when the tool is left
test('a new part link switches the Connect tool back to select, once', async () => {
  const { useTool } = await server.ssrLoadModule('/src/problem/useTool.js')
  const { useState } = await import('react')
  const seen = []
  // one server render plays the steps: choose Connect, then a link arrives, then Connect is chosen again with the same link still held
  const Steps = () => {
    const [step, setStep] = useState(0)
    const [focus, setFocus] = useState(null)
    const [tool, setTool] = useTool(focus)
    if (step === 0) {
      setTool('connect')
      setStep(1)
    } else if (step === 1 && tool === 'connect') {
      seen.push(tool)
      setFocus({ id: 'n1', n: 1 })
      setStep(2)
    } else if (step === 2 && tool === 'select') {
      seen.push(tool)
      setTool('connect')
      setStep(3)
    } else if (step === 3 && tool === 'connect') {
      seen.push(tool)
      setStep(4)
    }
    return null
  }
  renderToStaticMarkup(createElement(Steps))
  assert.deepEqual(seen, ['connect', 'select', 'connect'])
})

// Intent: an accepted Run says so in the verdict colour, shows every stage, the exact busy figures labelled as estimates, and does not claim HLD is done
test('an accepted Run shows the verdict, the stages and exact estimates', { skip: skipNoApi }, async () => {
  const { result, doc } = await runOf('correct/cdn-sql-cache.yaml')
  const h = html({ result, doc, catalog })
  assert.match(h, /tone-ok/)
  // a Run's verdict must not read like a Submit's (B6)
  assert.match(h, />Visible tests passed</)
  assert.doesNotMatch(h, />Design Accepted</)
  assert.match(h, /Run for HLD: the visible tests/)
  assert.match(h, /Nothing was saved/)
  assert.match(h, /Estimates from the judge&#x27;s model/)
  assert.match(h, /12 %/, 'the exact busy share of a server group')
  assert.match(h, /Submit for HLD to run the hidden ones/)
  assert.doesNotMatch(h, /HLD is done\./)
  for (const [, title] of STAGES) assert.match(h, new RegExp(`${title} <span`))
  assert.match(h, /37 ms against the 100 ms target/)
})

// Intent: a failed Run names the failing test and why, in the reader's own part names (not the canvas ids), and the part is a button that selects it
test('a failed Run says why, with the parts by their names', { skip: skipNoApi }, async () => {
  const { result, doc } = await runOf('wrong/one-cache-node.yaml')
  const h = html({ result, doc, catalog })
  assert.match(h, /tone-warn/)
  assert.match(h, />Not Fault Tolerant</)
  assert.match(h, /t-failed/)
  assert.match(h, /Failed: One unit down, A part dies at the peak\./)
  assert.match(h, /<li>Losing all of Link cache: Nothing is left to do the work of Link cache;/, 'the judge says n-ids; the screen says the reader\'s names, one weak part a line')
  assert.doesNotMatch(h, /100000 %/, 'a part that is gone is not a percentage')
  assert.doesNotMatch(h, /\bn\d+\b/, 'no canvas id is left in the text')
  assert.match(h, /<button type="button" class="loc">Link cache<\/button>/, 'the part table names the cache by its canvas label and selects it')
})

// Intent: a drawing the judge cannot accept lists every problem under "To fix", once (the shape tests do not repeat it), with a button to the part
test('a Design Error lists what to fix once', { skip: skipNoApi }, async () => {
  const { result, doc } = await runOf('wrong/marketing-no-arrow.yaml')
  const h = html({ result, doc, catalog })
  assert.match(h, /tone-bad/)
  assert.match(h, /data-testid="hld2-errors"/)
  assert.match(h, /Marketing tool has no arrow going out of it/)
  assert.equal((h.match(/has no arrow going out of it, so its requests go nowhere/g) || []).length, 1, 'said once')
  assert.match(h, /<button type="button" class="loc">/, 'the part is a button')
  assert.doesNotMatch(h, /At the peak/, 'a drawing that failed to load has no numbers')
})

// Intent: a Submit shows bands and never the exact figures, says it was saved and that every test ran, and marks the hidden tests
test('a Submit shows bands, not figures, and says its hidden tests are hidden', { skip: skipNoApi }, async () => {
  const { result, doc } = await runOf('correct/cdn-sql-cache.yaml')
  const submitted = bandResult({
    ...result,
    mode: 'submit',
    complete: true,
    tests: [...result.tests, { id: 'H-G08', title: 'Rush hour', layer: 'generic', shown: 'hidden', stage: 'rush', status: 'pass', verdict: null, summary: 'Rush hour: passed.', details: null }],
  })
  const h = html({ result: submitted, submitted: true, doc, catalog })
  assert.match(h, /Submit for HLD: every test/)
  assert.match(h, /under 70 %/)
  assert.doesNotMatch(h, /12 %/, 'no exact busy share')
  assert.doesNotMatch(h, / ms against /, 'no measured time')
  assert.match(h, /within the target of 100 ms/)
  assert.match(h, /Rush hour<\/?[^>]*>?[\s\S]*\(hidden\)/)
  assert.match(h, /The design passed every test\. HLD is done\./)
  assert.match(h, /tests passed/)
  assert.doesNotMatch(h, /visible tests passed/)
})

// ---- the pure rules ----

// Intent: a Run names the busiest part, and only an accepted and almost idle design is told that smaller sizes may pass
test('the busiest part line of a Run', () => {
  const nameOf = (id) => ({ a: 'App server', b: 'Link cache' })[id]
  const run = (verdict, ...busy) => busiestText({ verdict, parts: busy.map((x, i) => ({ id: 'ab'[i], busy: x, over: x > 1 })) }, false, nameOf)
  const idle = ' Every part is almost idle, so smaller sizes may pass too and cost less.'
  assert.equal(run('design_accepted', 0.23, 0.1), 'Busiest part at the peak: App server, 23 % busy.')
  assert.equal(run('design_accepted', 0.01, 0.03), `Busiest part at the peak: Link cache, 3 % busy.${idle}`)
  // under 1 % is never "0 %"
  assert.equal(run('design_accepted', 0.001), `Busiest part at the peak: App server, under 1 % busy.${idle}`)
  // the edge itself is not idle, and a design that failed is not told to shrink
  assert.equal(run('design_accepted', 0.04), 'Busiest part at the peak: App server, 4 % busy.')
  assert.equal(run('not_fault_tolerant', 0.02), 'Busiest part at the peak: App server, 2 % busy.')
  // a part without a figure is left out; no parts or an overloaded part gives no line
  assert.equal(run('design_accepted', undefined, 0.23), 'Busiest part at the peak: Link cache, 23 % busy.')
  // and with one left out, nothing is said about every part
  assert.equal(run('design_accepted', undefined, 0.02), 'Busiest part at the peak: Link cache, 2 % busy.')
  assert.equal(run('design_accepted', undefined), '')
  assert.equal(run('design_accepted'), '')
  assert.equal(run('doesnt_scale', 0.2, 1.3), '')
})

// Intent: Submit never shows a figure: the hint comes only when it is accepted and every part is in the lowest band
test('the busiest part line of a Submit', () => {
  const sub = (verdict, ...bands) => busiestText({ verdict, parts: bands.map((band) => ({ id: 'a', band, over: false })) }, true, () => 'App server')
  assert.equal(sub('design_accepted', 'under 4 %', 'under 4 %'), 'Every part is under 4 % busy at the peak, so smaller sizes may pass too and cost less.')
  assert.equal(sub('design_accepted', 'under 4 %', 'under 70 %'), '')
  assert.equal(sub('not_fault_tolerant', 'under 4 %'), '')
  assert.equal(sub('design_accepted'), '')
})

// Intent: the line is on the screen, with the reader's name for the part
test('the result screen shows the busiest part', () => {
  const result = { verdict: 'design_accepted', verdictTitle: 'Design Accepted', tests: [], endpoints: [], parts: [{ id: 'n1', kind: 'server', units: 1, busy: 0.23, over: false }] }
  const doc = { nodes: [{ id: 'n1', component: 'server', label: 'App server' }], edges: [], groups: [] }
  assert.match(html({ result, doc }), /data-testid="hld2-busiest">Busiest part at the peak: App server, 23 % busy\.</)
})

// Intent: a stage that failed is marked even when an earlier stage decided the verdict, a stage with nothing run is "not run"
test('stage states come from the tests, not from the verdict', () => {
  const r = { tests: [{ stage: 'shape', status: 'pass' }, { stage: 'load', status: 'fail' }, { stage: 'load', status: 'pass' }, { stage: 'chaos', status: 'skip' }] }
  const s = stageStates(r)
  assert.equal(s.get('shape'), 'pass')
  assert.equal(s.get('load'), 'fail')
  assert.equal(s.get('chaos'), 'none')
  assert.equal(s.get('rush'), 'none')
})

test('the count leaves out skipped tests and says visible for a Run only', () => {
  const r = { tests: [{ status: 'pass' }, { status: 'pass' }, { status: 'fail' }, { status: 'skip' }] }
  assert.equal(countText(r, false), '2 of 3 visible tests passed')
  assert.equal(countText(r, true), '2 of 3 tests passed')
  assert.equal(countText({ tests: [] }, false), '')
})

test('a test says why only when it did not pass, in the judge\'s own words first', () => {
  assert.equal(whyOf({ status: 'pass', summary: 'x: passed.' }), '')
  assert.equal(whyOf({ status: 'fail', summary: 'T: failed. Short.', details: { text: 'Long, with numbers.' } }), 'Long, with numbers.')
  assert.equal(whyOf({ status: 'fail', summary: 'T: failed. Safe words.', details: null }), 'T: failed. Safe words.')
  assert.equal(whyOf({ status: 'skip', summary: 'T: skipped. Not run.' }), 'T: skipped. Not run.')
})

test('tests group by stage in the judge\'s order, and a percentage never prints thousands', () => {
  const g = groupByStage({ tests: [{ id: 'a', stage: 'chaos' }, { id: 'b', stage: 'shape' }, { id: 'c', stage: 'shape' }] })
  assert.deepEqual(g.map((x) => [x.id, x.tests.length]), [['shape', 2], ['chaos', 1]])
  assert.equal(percent(0.1155), '12 %')
  assert.equal(percent(1000), 'over 999 %')
})

test('every verdict has a tone, and the headroom line is only for a result that has the numbers', () => {
  assert.deepEqual(['design_accepted', 'design_error', 'doesnt_scale', 'not_fault_tolerant'].map((verdict) => toneOf({ verdict })), ['ok', 'bad', 'warn', 'warn'])
  assert.equal(toneOf({ verdict: 'other' }), 'neutral')
  assert.equal(headroomText({ tests: [] }), '')
  assert.match(headroomText({ tests: [{ id: 'H-G09', details: { data: { breakingMultiplier: 8.653846154, required: 2 } } }] }), /about 8\.7 × the peak; the problem asks for 2 ×/)
})

// ---- Go for LLD (D2) ----

// Intent: before a passed Submit for HLD it says "Finish the HLD first", also signed out and while nothing was read; after a pass it says LLD is coming; a slow or failed
// read never claims either
test('Go for LLD says to finish the HLD until a Submit has passed', () => {
  assert.match(FINISH_FIRST, /^Finish the HLD first/)
  assert.equal(lldNote({ state: 'idle' }), FINISH_FIRST)
  assert.equal(lldNote({ state: 'ready', hldDone: false }), FINISH_FIRST)
  assert.equal(lldNote({ state: 'ready', hldDone: true }), LLD_COMING)
  assert.equal(lldNote({ state: 'loading' }), CHECKING)
  assert.equal(lldNote({ state: 'error' }), CHECK_FAILED)
})

// ---- Submit, against a stubbed fetch ----

const stubFetch = (status, body, headers = {}) => {
  const calls = []
  api.configure({
    fetch: async (url, init) => {
      calls.push({ url, init })
      return { status, statusText: 'x', json: async () => body, headers: { get: (k) => headers[k] ?? null } }
    },
  })
  return calls
}

// Intent: Submit sends the drawing (not a saved workspace) as JSON with the cookie, to the route the API serves, and Go for LLD reads the newest from the sibling route
test('Submit for HLD posts the drawing to its own route and the newest is read from /latest', async () => {
  const design = { parts: [{ id: 'a', kind: 'client', caller: 'customer' }], arrows: [] }
  let calls = stubFetch(200, { submission: { id: '1', passed: true }, hldDone: true, result: { verdict: 'design_accepted' } })
  const res = await api.postHldSubmission('url-shortener', design)
  assert.equal(res.hldDone, true)
  assert.equal(calls[0].url, '/v1/me/problems/url-shortener/hld/submissions')
  assert.equal(calls[0].init.method, 'POST')
  assert.equal(calls[0].init.credentials, 'include')
  assert.deepEqual(JSON.parse(calls[0].init.body), { design })
  calls = stubFetch(200, { hldDone: false, submission: null, result: null })
  const latest = await api.getHldLatest('url-shortener')
  assert.equal(calls[0].url, '/v1/me/problems/url-shortener/hld/submissions/latest')
  assert.equal(calls[0].init.method, 'GET')
  assert.equal(latest.hldDone, false)
  api.configure({ fetch: (...a) => globalThis.fetch(...a) })
})

// Intent: every answer the Submit route can give has its own plain sentence, and the limits are named
test('each refusal of Submit for HLD is said plainly', async () => {
  const text = async (status, body, headers) => {
    stubFetch(status, body, headers)
    try {
      await api.postHldSubmission('p', {})
    } catch (err) {
      return submitErrorText(err)
    }
    return null
  }
  assert.match(await text(429, { error: 'submission_pending' }, { 'Retry-After': '2' }), /still being judged.*Try again in 2 seconds/)
  const limit = await text(429, { error: 'too_many_requests' }, { 'Retry-After': '31' })
  assert.match(limit, /Too many Submits/)
  assert.ok(limit.includes(SUBMIT_LIMITS_TEXT))
  assert.match(limit, /10 a minute and 100 a day/)
  assert.match(limit, /31 seconds/)
  assert.match(await text(503, { error: 'judge_busy' }, { 'Retry-After': '5' }), /judge is busy.*5 seconds.*Nothing was submitted/)
  assert.match(await text(500, { error: 'judge_error' }), /could not finish.*did not count against your limits/)
  assert.match(await text(401, { error: 'Unauthorized' }), /Sign in again/)
  assert.match(await text(400, { error: 'design must be an object with parts and arrows' }), /did not accept this drawing: design must be an object/)
  assert.match(await text(404, { error: 'Problem not found' }), /not available for this problem/)
  assert.match(submitErrorText({ status: 0, error: 'x' }), /Could not reach the server, so nothing was submitted/)
  api.configure({ fetch: (...a) => globalThis.fetch(...a) })
})

// ---- the Serves lists' one-time move off this browser ----

// A catalog with a server, a function, a worker and a database, which is all the move looks at (the real list has the same blocks)
const moveCat = buildCatalog({
  categories: [{ id: 'x', title: 'X' }],
  providers: [{ id: 'aws', title: 'AWS' }],
  components: [
    { id: 'server', title: 'Server', category: 'x', provider: null, block: null, role: 'compute', props: [] },
    { id: 'function', title: 'Function', category: 'x', provider: null, block: null, role: 'compute', props: [] },
    { id: 'worker', title: 'Worker', category: 'x', provider: null, block: null, role: 'compute', props: [] },
    { id: 'sql-database', title: 'SQL database', category: 'x', provider: null, block: null, role: 'store', props: [] },
    { id: 'aws.ec2', title: 'EC2', category: 'x', provider: 'aws', block: 'server', props: undefined },
  ],
})
const memStorage = () => {
  const mem = new Map()
  return { mem, getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, v), removeItem: (k) => mem.delete(k) }
}
const moveDoc = () => ({
  v: 1,
  nodes: [['s1', 'server'], ['f1', 'function'], ['w1', 'worker'], ['db', 'sql-database'], ['e1', 'aws.ec2'], ['x1', 'no-such-part']].map(([id, component]) => ({ id, component, pos: [0, 0, 0] })),
  groups: [],
  edges: [],
})

// Intent: an older visit's lists are read back as written, per problem and per account, and clearing removes only that key
test('an older Serves list is read per account and problem, and cleared once moved', () => {
  const storage = memStorage()
  const key = servesKey('p', 'u1')
  storage.setItem(key, JSON.stringify({ n1: ['GET /a'], n2: [] }))
  assert.deepEqual(readServes(storage, 'p', 'u1'), { n1: ['GET /a'], n2: [] })
  assert.deepEqual(readServes(storage, 'p', 'u2'), {}, 'another account')
  assert.deepEqual(readServes(storage, 'q', 'u1'), {}, 'another problem')
  assert.notEqual(servesKey('p', null), servesKey('p', 'u1'), 'the signed-out draft has its own key')
  storage.setItem(servesKey('p', 'u2'), '{}')
  assert.equal(clearServes(storage, 'p', 'u1'), true)
  assert.deepEqual([...storage.mem.keys()], [servesKey('p', 'u2')], 'only this account and problem is cleared')
  assert.deepEqual(readServes(storage, 'p', 'u1'), {})
})

// Intent: storage that throws, or holds junk, never breaks the page: there is just nothing to move (and clearing says it could not)
test('Serves storage survives a blocked or corrupt store', () => {
  const blocked = { getItem() { throw new Error('blocked') }, setItem() { throw new Error('full') }, removeItem() { throw new Error('blocked') } }
  assert.deepEqual(readServes(blocked, 'p', 'u'), {})
  assert.equal(clearServes(blocked, 'p', 'u'), false)
  const junk = { getItem: () => '{"n1": "not a list", "n2": [1], "n3": ["GET /a", "GET /a"]}' }
  assert.deepEqual(readServes(junk, 'p', 'u'), { n3: ['GET /a'] })
  assert.deepEqual(readServes({ getItem: () => 'not json' }, 'p', 'u'), {})
  assert.deepEqual(readServes({ getItem: () => '[1]' }, 'p', 'u'), {})
})

// Intent: the old lists land on the servers and functions that have them, an empty list included; nothing else is touched, and the input document is not changed
test('migrateServes puts the old lists on servers and functions, empty lists too', () => {
  const doc = moveDoc()
  const out = migrateServes(doc, moveCat, { s1: ['GET /a'], f1: [], e1: ['POST /b'], w1: ['GET /a'], db: ['GET /a'], x1: ['GET /a'], gone: ['GET /a'] })
  const by = Object.fromEntries(out.nodes.map((n) => [n.id, n.serves]))
  assert.deepEqual(by, { s1: ['GET /a'], f1: [], w1: undefined, db: undefined, e1: ['POST /b'], x1: undefined })
  assert.equal(out.nodes.find((n) => n.id === 'w1'), doc.nodes[2], 'a part that gets nothing is the same object')
  assert.equal(doc.nodes[0].serves, undefined, 'the old document is untouched')
  assert.equal(out.groups, doc.groups)
  assert.equal(out.edges, doc.edges)
  assert.deepEqual(migrateServes(doc, moveCat, { s1: ['GET /a'] }).nodes[0].serves, ['GET /a'])
})

// Intent: a list the node already has is newer than the browser's copy, so a second move (storage refused to clear, or a second device) never overwrites it
test('migrateServes never overwrites a list the part already has', () => {
  const doc = moveDoc()
  doc.nodes[0] = { ...doc.nodes[0], serves: ['POST /new'] }
  doc.nodes[1] = { ...doc.nodes[1], serves: [] }
  const out = migrateServes(doc, moveCat, { s1: ['GET /old'], f1: ['GET /old'] })
  assert.equal(out, doc, 'nothing moved, so the very same document comes back and the page records no edit')
  const again = migrateServes(migrateServes(moveDoc(), moveCat, { s1: ['GET /a'] }), moveCat, { s1: ['GET /other'] })
  assert.deepEqual(again.nodes[0].serves, ['GET /a'], 'moving twice keeps the first')
})

// Intent: with nothing to move, the same document comes back (no edit, no autosave), and the moved list is its own copy, not the map's array
test('migrateServes returns the same document when nothing moves', () => {
  const doc = moveDoc()
  assert.equal(migrateServes(doc, moveCat, {}), doc)
  assert.equal(migrateServes(doc, moveCat, { db: ['GET /a'], gone: ['GET /a'] }), doc)
  const map = { s1: ['GET /a'] }
  const out = migrateServes(doc, moveCat, map)
  assert.notEqual(out.nodes[0].serves, map.s1)
  assert.equal(migrateServes({ ...doc, nodes: [] }, moveCat, map).nodes.length, 0)
})

// ---- the starting canvas ----

// Intent: the problem opens with its callers only, one Client per caller of the description, each set to that caller's id (A problem opens with its callers only, 2026-12-19)
test('the starting canvas has one client per caller of the description', { skip: skipNoApi }, () => {
  const file = callerFile(spec)
  assert.deepEqual(file.clients, [{ id: 'customer', title: "Customer's phone" }, { id: 'marketing', title: 'Marketing tool' }])
  const doc = kitDoc(file, catalog)
  assert.deepEqual(doc.nodes.map((n) => [n.component, n.app]), [['client', 'customer'], ['client', 'marketing']])
  assert.equal(doc.edges.length, 0)
  // the stand-in must never make the old code screen offer itself, and must hide the old per-client traffic settings
  assert.ok(file.functions.every((f) => !f.http))
  assert.equal(typeof file.traffic, 'object')
  // and the starting canvas is judgeable: the judge reads it and names what is missing instead of failing
  const out = toDesign(doc, catalog, { endpoints: spec.endpoints })
  assert.deepEqual(out.parts, [{ id: 'n1', kind: 'client', caller: 'customer' }, { id: 'n2', kind: 'client', caller: 'marketing' }])
})

// Why (first-user test): after a Submit the Run's pane still told the reader to Submit
test('a Run says to Submit only until this design has been submitted', () => {
  const result = { verdict: 'design_accepted', verdictTitle: 'Design Accepted', tests: [], parts: [], endpoints: [] }
  const doc = { nodes: [], edges: [], groups: [] }
  assert.match(html({ result, doc }), /Submit for HLD to run the hidden ones/)
  const after = html({ result, doc, sentSince: true })
  assert.match(after, /The design passed the visible tests\./)
  assert.doesNotMatch(after, /Submit for HLD to run/)
})
