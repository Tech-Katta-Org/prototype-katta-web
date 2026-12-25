// What a first-time reader of a system design problem ran into (2026-12-22): the targets said up front, what one unit of a part can do, the problem's caps in the
// size boxes, stage marks that do not tick what did not run, fits that keep clear of the part card, numbered part names, and passes of this judge in the lists.
import test, { before } from 'node:test'
import assert from 'node:assert/strict'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { readFileSync } from 'node:fs'
import { bundleJudge } from '../../dev/judge-bundle.mjs'
import { clearanceShift, fitMove, freeArea } from '../../src/canvas/clearance.js'
import { toLabels } from '../../src/canvas/scene3d.js'
import { buildCatalog } from '../../src/canvas/catalog.js'
import { recentPasses } from '../../src/dashboard.js'
import { callerFile, describeProblem } from '../../src/judge2/hld/describe.js'
import { unitLine } from '../../src/judge2/hld/unitText.js'
import { stageStates } from '../../src/judge2/hld/view.js'
import { sizeCapFor } from '../../src/problem/caps.js'
import { partNames } from '../../src/problem/names.js'
import { API_DIR, hasApi, skipNoApi } from '../helpers.mjs'

let judge
before(async () => {
  if (!hasApi) return
  await bundleJudge({ dir: API_DIR })
  judge = await import(pathToFileURL(path.resolve('src/judge2/hld/vendor/hld-judge.js')).href)
})
const files = (slug) => ({
  problemYaml: readFileSync(path.join(API_DIR, `content/problems2/${slug}/problem.yaml`), 'utf8'),
  hldYaml: readFileSync(path.join(API_DIR, `content/problems2/${slug}/hld/hld.yaml`), 'utf8'),
})

// why: the description states the numbers the judge uses, so they must be read from the judge's own rows, a problem's own settings included
test('the judged targets are the judge\'s own, with a problem\'s own busy day', { skip: skipNoApi }, async () => {
  assert.deepEqual(await judge.judgedTargets(files('url-shortener')), { headroom: 2, busyDay: true, busy: 3, partDown: true, zoneDown: true })
  assert.equal((await judge.judgedTargets(files('restaurant-search'))).busy, 2.5)
})

// why: the card says what one unit can do, with the primary's writes said apart because replicas never raise them
test('a part\'s unit line comes from the capacity table and marks estimates', { skip: skipNoApi }, async () => {
  const rates = judge.unitRates()
  assert.equal(unitLine('sql-database', rates['sql-database']), 'One node: about 5,000 reads a second (estimate), about 100 text searches a second (estimate). Only the primary writes (one per shard): about 1,000 writes a second (estimate). One shard holds at most 32 TiB of data.')
  assert.match(unitLine('key-value-store', rates['key-value-store']), /^One partition: about 3,000 reads a second, about 1,000 writes a second \(estimate\)\.$/)
  assert.equal(unitLine('client', rates.client), '')
})

// why: "Nodes" of a wide-column store are shards to the judge and of a cache are nodes, so the cap must follow the block
test('a size box takes the cap of the size the judge counts for that block', () => {
  const judgeFile = callerFile({ slug: 's', callers: [], caps: { copies: 64, replicas: 5, nodes: 16, shards: 32, parts: 40 } })
  assert.equal(sizeCapFor(judgeFile, 'server', 'instances'), 64)
  assert.equal(sizeCapFor(judgeFile, 'cache', 'nodes'), 16)
  assert.equal(sizeCapFor(judgeFile, 'wide-column-database', 'nodes'), 32)
  assert.equal(sizeCapFor(judgeFile, 'sql-database', 'shards'), 32)
  assert.equal(sizeCapFor(judgeFile, 'server', 'maxInstances'), null)
  assert.equal(sizeCapFor(null, 'server', 'instances'), null)
})

// why: a stage was ticked when its own test never ran (a Design Error skips it, and Run has no hidden test)
test('a stage whose own test did not run is not a tick, and a Run says the hidden stages come on Submit', () => {
  const tests = [
    { id: 'H-G09', stage: 'headroom', status: 'skip' }, { id: 'H-S-x-01', stage: 'headroom', status: 'pass' },
    { id: 'H-S-x-02', stage: 'rush', status: 'pass' }, { id: 'H-G06', stage: 'load', status: 'pass' },
  ]
  const run = stageStates({ mode: 'run', tests })
  assert.deepEqual([run.get('headroom'), run.get('rush'), run.get('zone_down'), run.get('load')], ['none', 'later', 'later', 'pass'])
})

// why: a fit or a pan must aim at what the card leaves free, on a desktop (a column) and a phone (a sheet)
test('a fit keeps clear of the card, zooming out only as far as it must', () => {
  const stage = { w: 1000, h: 600 }
  const column = { x: 700, y: 0, w: 300, h: 600 }
  assert.deepEqual(freeArea(column, stage), { x: 0, y: 0, w: 700, h: 600 })
  assert.deepEqual(freeArea({ x: 0, y: 400, w: 1000, h: 200 }, stage), { x: 0, y: 0, w: 1000, h: 400 })
  assert.deepEqual(freeArea(null, stage), { x: 0, y: 0, w: 1000, h: 600 })
  assert.equal(fitMove({ x0: 100, y0: 100, x1: 600, y1: 500 }, freeArea(column, stage), stage, 40), null)
  const move = fitMove({ x0: 100, y0: 200, x1: 900, y1: 400 }, freeArea(column, stage), stage, 40)
  assert.ok(move.factor > 1)
  // the box, zoomed about the stage's middle and moved, sits inside the free area and so is clear of the card
  const at = (x) => stage.w / 2 + (x - stage.w / 2) / move.factor + move.dx
  assert.ok(at(100) >= 39.999 && at(900) <= 660.001)
  assert.deepEqual(clearanceShift({ x0: at(100), x1: at(900), y0: 0, y1: 1 }, column, stage, 16), [0, 0])
})

// why: results call the second unnamed server "App server 2", so the canvas must not draw one pill reading "App server ×2"
test('parts that share a name are drawn with the numbered names the results use', { skip: skipNoApi }, () => {
  const catalog = buildCatalog(JSON.parse(readFileSync(path.join(API_DIR, 'content/components.json'), 'utf8')))
  const doc = { v: 1, nodes: [{ id: 'n1', component: 'server', pos: [0, 0, 0] }, { id: 'n2', component: 'server', pos: [8, 0, 0] }], groups: [], edges: [] }
  const labels = toLabels(doc, catalog, null, null, partNames(doc, catalog, null))
  assert.deepEqual(Object.values(labels).map((l) => l[2]), ['App server 1', 'App server 2'])
})

// why: uniform traffic read as "the most popular 100 % of keys take 100 % of the reads"
test('a skew no hotter than even is told apart, and a tiny share is not 0 %', () => {
  const base = { slug: 's', callers: [], endpoints: [] }
  assert.equal(describeProblem({ ...base, key_skew: { top_fraction: 1, top_share: 1 } }).skew.even, true)
  const hot = describeProblem({ ...base, key_skew: { top_fraction: 0.000025, top_share: 0.9 } }).skew
  assert.deepEqual([hot.even, hot.topPercent], [false, '0.0025 %'])
})

// why: a pass of this judge must show on the Dashboard and Profile next to the old judge's, newest first
test('recent passes hold both judges\', newest first', () => {
  const problems = [{ slug: 'a', title: 'A' }, { slug: 'b', title: 'B' }]
  const old = [{ id: 1, at: '2026-12-01T00:00:00Z', problem: { slug: 'a', title: 'A' } }]
  const rows = recentPasses(old, { b: '2026-12-02T00:00:00Z', gone: '2026-12-03T00:00:00Z' }, problems, 5)
  assert.deepEqual(rows.map((r) => [r.problem.slug, r.old]), [['b', false], ['a', true]])
  assert.deepEqual(recentPasses(undefined, undefined, undefined, 5), [])
})
