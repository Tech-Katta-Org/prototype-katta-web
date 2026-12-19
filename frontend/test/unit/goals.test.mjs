// The goals rail (K6): before any Run every judged problem's starting design reads ✓ for its paths and ○ "Run to check" for the rest; a real Design
// Accepted reads all ✓; the starting design's real Doesn't Scale reads ✗ on the load goal naming the part that broke. Why the API checkout's own judge core
// and public judge files: the rail reads the very results Run gives and the very file the page is sent, so the test runs those, not hand-made copies.
import test from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'
import * as d from '../../src/canvas/doc.js'
import { buildCatalog } from '../../src/canvas/catalog.js'
import { roleTitles } from '../../src/problem/kit.js'
import { wiredDoc } from '../wired-design.mjs'
import { partNames } from '../../src/problem/names.js'
import { functionPaths } from '../../src/problem/pathCheck.js'
import { MET, UNCHECKED, UNMET, goalsOf } from '../../src/problem/goals.js'
import { API_DIR, skipNoApi } from '../helpers.mjs'

// Why loaded lazily inside each test: without the API checkout the tests are skipped, and a top-level require would fail first
const setup = () => {
  const require = createRequire(path.join(API_DIR, 'backend/package.json'))
  const { loadComponents } = require(path.join(API_DIR, 'backend/services/componentStore.js'))
  const { publicJudge } = require(path.join(API_DIR, 'backend/models/Judge.js'))
  const { judgeHld } = require(path.join(API_DIR, 'backend/judge/core/hld.js'))
  const loaded = loadComponents(path.join(API_DIR, 'content/components.json'))
  const core = { ...require(path.join(API_DIR, 'backend/judge/core/parts.js')), ...require(path.join(API_DIR, 'backend/judge/core/hld.js')) }
  const catalog = buildCatalog(loaded.data)
  const judges = path.join(API_DIR, 'content/judges')
  const slugs = readdirSync(path.join(API_DIR, 'content/problems')).filter((f) => f.endsWith('.json') && existsSync(path.join(judges, f))).map((f) => f.replace(/\.json$/, ''))
  // the file as the page gets it (GET /problems/:slug/judge), so `tests.visible` is the shape the rail reads
  const judgeOf = (slug) => publicJudge(JSON.parse(readFileSync(path.join(judges, `${slug}.json`), 'utf8')))
  const solutionOf = (slug) => {
    const f = path.join(API_DIR, 'content/solutions', `${slug}.json`)
    return existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : null
  }
  return { lookup: loaded.lookup, core, catalog, slugs, judgeOf, solutionOf, judgeHld }
}

// The rail for one editor document and result, the way the page asks for it
const railOf = (env, judge, doc, result) => {
  const roles = roleTitles(judge)
  const names = partNames(doc, env.catalog, roles)
  const paths = functionPaths({ judge, canvas: d.toSaveable(doc, env.catalog), lookup: env.lookup, core: env.core, names, clientTitles: roles })
  return goalsOf({ judge, paths, result, names, roles })
}
// A design-only Run of a saveable canvas, as the page's Run does for a design with no code
const hldRun = (env, judge, canvas) => env.judgeHld({ judge, canvas, lookup: env.lookup, mode: 'run', visible: judge.tests.visible.filter((t) => Array.isArray(t.steps)) })

// Intent: a first look at any judged problem shows its paths met (the wired design carries every function) and every measured goal waiting for a Run
test('every judged problem\'s starting design: path ✓, the rest ○ before a Run (needs API_DIR)', { skip: skipNoApi }, () => {
  const env = setup()
  assert.ok(env.slugs.length > 0)
  for (const slug of env.slugs) {
    const judge = env.judgeOf(slug)
    const rows = railOf(env, judge, wiredDoc(judge, env.catalog), null)
    assert.equal(rows[0].id, 'paths', slug)
    assert.equal(rows[0].state, MET, `${slug}: ${rows[0].reason}`)
    assert.ok(rows.some((r) => r.id.startsWith('latency-')), `${slug} has a latency goal`)
    assert.ok(rows.some((r) => r.id === 'scale'), `${slug} has a load goal`)
    for (const r of rows.slice(1)) {
      assert.equal(r.state, UNCHECKED, `${slug} ${r.id}`)
      assert.equal(r.reason, 'Run to check', `${slug} ${r.id}`)
    }
  }
})

// Intent: the words carry the judge file's own figures, so "2x the peak" reads as the requests a second the reader must hold
test('the goals are worded from the judge file\'s figures (needs API_DIR)', { skip: skipNoApi }, () => {
  const env = setup()
  const judge = env.judgeOf('order-status-updates')
  const rows = railOf(env, judge, wiredDoc(judge, env.catalog), null)
  const labels = rows.map((r) => r.label)
  assert.ok(labels.includes('Reads within 200 ms'), labels.join(' | '))
  assert.ok(labels.includes('Writes within 500 ms'), labels.join(' | '))
  assert.ok(labels.includes(`Holds 2x the peak: ${(2 * judge.traffic.peakRps).toLocaleString('en-US')} requests a second`), labels.join(' | '))
  // order status has a generic chaos test, so it has the fault goal
  assert.ok(labels.includes('Keeps working when one part fails'))
})

// Intent: a solution that passes every test reads ✓ on every goal
test('a Design Accepted result reads all ✓ (needs API_DIR)', { skip: skipNoApi }, () => {
  const env = setup()
  let checked = 0
  for (const slug of env.slugs) {
    const sol = env.solutionOf(slug)
    if (!sol) continue
    const judge = env.judgeOf(slug)
    const result = hldRun(env, judge, sol.canvas)
    if (result.verdict !== 'Design Accepted') continue
    const doc = d.normalise(sol.canvas)
    const rows = railOf(env, judge, doc, result)
    for (const r of rows) assert.equal(r.state, MET, `${slug} ${r.id}: ${r.reason}`)
    checked++
  }
  assert.ok(checked > 0, 'at least one solution is Design Accepted')
})

// Intent: the starting design's real Doesn't Scale marks the load goal ✗, says why in the canvas names, and points at the part that broke
test('a Doesn\'t Scale result: the 2x goal ✗ naming the part (needs API_DIR)', { skip: skipNoApi }, () => {
  const env = setup()
  const judge = env.judgeOf('leaderboard')
  const kit = wiredDoc(judge, env.catalog)
  const result = hldRun(env, judge, d.toSaveable(kit, env.catalog))
  assert.equal(result.verdict, "Doesn't Scale")
  const rows = railOf(env, judge, kit, result)
  const scale = rows.find((r) => r.id === 'scale')
  assert.equal(scale.state, UNMET)
  assert.equal(scale.part, result.parts[0])
  const name = partNames(kit, env.catalog, roleTitles(judge)).get(result.parts[0])
  assert.equal(scale.partName, name)
  assert.ok(scale.reason.includes(name), scale.reason)
  assert.ok(!/\bn\d+\b/.test(scale.reason), `no raw ids: ${scale.reason}`)
  // the fault test never ran, so it waits; the paths are still met
  assert.equal(rows.find((r) => r.id === 'fault').state, UNCHECKED)
  assert.equal(rows[0].state, MET)
})

// A small judge file in the public shape, so the code-judge and fault cases need no API checkout
const tiny = {
  functions: [
    { name: 'get', client: 'app', latencyMs: 100, hld: { read: 1 } },
    { name: 'put', client: 'app', latencyMs: 200, hld: { write: 1 } },
  ],
  clients: [{ id: 'app', title: 'App' }],
  traffic: { peakRps: 1000 },
  tests: { visible: [{ id: 'peak', kind: 'load' }, { id: 'headroom', kind: 'stress', minHeadroom: 2 }, { id: 'one-down', kind: 'failure' }], hidden: [] },
}
const okPaths = [{ name: 'get', ok: true }, { name: 'put', ok: true }]
const scaleOf = (overrides = {}) => ({
  tests: [
    { id: 'peak', kind: 'load', status: 'passed', functions: [{ name: 'get', targetMs: 100, within: true, latencyMs: 30 }, { name: 'put', targetMs: 200, within: true, latencyMs: 40 }] },
    { id: 'headroom', kind: 'stress', status: 'passed', headroom: 3.2 },
    { id: 'one-down', kind: 'failure', status: 'passed' },
  ].map((t) => ({ ...t, ...(overrides[t.id] || {}) })),
})

// Intent: a code-judged Accepted reads ✓ on every goal, with no API checkout
test('an Accepted result reads all ✓', () => {
  const rows = goalsOf({ judge: tiny, paths: okPaths, result: { verdict: 'Accepted', stage: 'done', scale: scaleOf() } })
  assert.deepEqual(rows.map((r) => r.state), [MET, MET, MET, MET, MET])
  assert.deepEqual(rows.map((r) => r.label), ['Every function has a path from its caller to what it needs', 'Reads within 100 ms', 'Writes within 200 ms', 'Holds 2x the peak: 2,000 requests a second', 'Keeps working when one part fails'])
})

// Intent: Not Fault Tolerant marks only the fault goal ✗ and points at the part the judge names, in the reader's name
test('a Not Fault Tolerant result: the fault goal ✗ naming the part', () => {
  const result = { verdict: 'Not Fault Tolerant', stage: 'scale', message: 'with n3 down, get fails', parts: ['n3'], scale: scaleOf({ 'one-down': { status: 'failed', message: 'with n3 down, get fails' } }) }
  const names = new Map([['n3', 'SQL database']])
  const rows = goalsOf({ judge: tiny, paths: okPaths, result, names })
  const fault = rows.find((r) => r.id === 'fault')
  assert.equal(fault.state, UNMET)
  assert.equal(fault.reason, 'with SQL database down, get fails')
  assert.equal(fault.part, 'n3')
  assert.equal(rows.find((r) => r.id === 'scale').state, MET)
})

// Intent: a function over its target marks its latency goal ✗ with the measured figure
test('a latency over its target reads ✗ with the figure', () => {
  const result = { verdict: "Doesn't Scale", stage: 'scale', message: 'get is too slow', parts: [], scale: scaleOf({ peak: { status: 'failed', functions: [{ name: 'get', targetMs: 100, within: false, latencyMs: 340 }, { name: 'put', targetMs: 200, within: true, latencyMs: 40 }] } }) }
  const rows = goalsOf({ judge: tiny, paths: okPaths, result })
  assert.equal(rows.find((r) => r.id === 'latency-reads-100').reason, 'get takes 340 ms')
  assert.equal(rows.find((r) => r.id === 'latency-writes-200').state, MET)
  // no part named, so the load goal's link opens the result
  assert.equal(rows.find((r) => r.id === 'scale').toResult, true)
})

// Intent: a broken path reads ✗ with the path check's own reason and the part to select; no fault test means no fault goal; no judge means no rail
test('path ✗ from the live checks, and goals only where the judge has them', () => {
  const judge = { ...tiny, tests: { visible: [{ id: 'peak', kind: 'load' }], hidden: [] } }
  const rows = goalsOf({ judge, paths: [{ name: 'get', ok: false, reason: 'no arrow from App to a server', stopAt: 'n1' }, { name: 'put', ok: true }], names: new Map([['n1', 'App']]) })
  assert.equal(rows[0].state, UNMET)
  assert.equal(rows[0].reason, 'get: no arrow from App to a server')
  assert.equal(rows[0].part, 'n1')
  assert.equal(rows.find((r) => r.id === 'scale').label, 'Holds the peak: 1,000 requests a second')
  assert.ok(!rows.some((r) => r.id === 'fault'))
  assert.deepEqual(goalsOf({ judge: null }), [])
  // the core still loading: the path goal says so instead of guessing
  assert.equal(goalsOf({ judge: tiny, paths: [] })[0].reason, 'Checking the canvas')
})
