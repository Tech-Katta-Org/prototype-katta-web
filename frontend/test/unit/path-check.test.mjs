// The live path checks (K5): every judged problem's starting design reads ✓ for every function, with a route that starts at its caller, and a design with
// one arrow taken away reads ✗ with a short reason and the part where the path stops. Why the API checkout's own core: the rows must follow the very rules
// the design-only judge uses, so the test runs those rules, not a copy.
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
import { debounce, functionPaths } from '../../src/problem/pathCheck.js'
import { API_DIR, skipNoApi } from '../helpers.mjs'

// Why loaded lazily inside each test: without the API checkout the tests are skipped, and a top-level require would fail first
const setup = () => {
  const require = createRequire(path.join(API_DIR, 'backend/package.json'))
  const { loadComponents } = require(path.join(API_DIR, 'backend/services/componentStore.js'))
  const loaded = loadComponents(path.join(API_DIR, 'content/components.json'))
  const core = { ...require(path.join(API_DIR, 'backend/judge/core/parts.js')), ...require(path.join(API_DIR, 'backend/judge/core/hld.js')) }
  const catalog = buildCatalog(loaded.data)
  const judges = path.join(API_DIR, 'content/judges')
  const slugs = readdirSync(path.join(API_DIR, 'content/problems')).filter((f) => f.endsWith('.json') && existsSync(path.join(judges, f)))
  const judgeOf = (f) => JSON.parse(readFileSync(path.join(judges, f), 'utf8'))
  return { lookup: loaded.lookup, core, catalog, slugs, judgeOf }
}

// The rows for one editor document, the way the page asks for them
const rowsOf = (env, judge, doc) => {
  const roles = roleTitles(judge)
  return functionPaths({ judge, canvas: d.toSaveable(doc, env.catalog), lookup: env.lookup, core: env.core, names: partNames(doc, env.catalog, roles), clientTitles: roles })
}

// Intent: the untouched starting design of every judged problem carries every function, so a reader's first look at the table is all ✓
test('every judged problem\'s starting design reads ✓ for every function (needs API_DIR)', { skip: skipNoApi }, () => {
  const env = setup()
  assert.ok(env.slugs.length > 0)
  for (const f of env.slugs) {
    const judge = env.judgeOf(f)
    const rows = rowsOf(env, judge, wiredDoc(judge, env.catalog))
    assert.equal(rows.length, judge.functions.length, f)
    for (const r of rows) {
      assert.equal(r.ok, true, `${f} ${r.name}: ${r.reason}`)
      const caller = roleTitles(judge).get(judge.functions.find((x) => x.name === r.name).client)
      assert.ok(r.route.startsWith(`${caller} → `), `${f} ${r.name}: ${r.route}`)
      assert.ok(r.route.includes('Server') || r.route.includes('server'), `${f} ${r.name} reaches a server: ${r.route}`)
      assert.ok(r.edges.length >= 2, `${f} ${r.name}: the route has arrows to light`)
    }
  }
})

// Intent: the order-status wired design's route reads as the reader's names, end to end through the database
test('a route is written in the canvas names (needs API_DIR)', { skip: skipNoApi }, () => {
  const env = setup()
  const judge = env.judgeOf('order-status-updates.json')
  const rows = rowsOf(env, judge, wiredDoc(judge, env.catalog))
  assert.ok(rows.some((r) => /^Customer app → Load balancer → App server → SQL database$/.test(r.route)), rows.map((r) => r.route).join(' | '))
})

// Intent: taking away the arrows out of one caller makes that caller's functions ✗ with one plain reason naming it, and the row points at that part
test('a broken design reads ✗ with a reason and where the path stops (needs API_DIR)', { skip: skipNoApi }, () => {
  const env = setup()
  const judge = env.judgeOf('order-status-updates.json')
  const kit = wiredDoc(judge, env.catalog)
  const courier = kit.nodes.find((n) => n.app === 'courier_app')
  const broken = { ...kit, edges: kit.edges.filter((e) => e.from !== courier.id) }
  const rows = rowsOf(env, judge, broken)
  const bad = rows.filter((r) => !r.ok)
  assert.ok(bad.length > 0)
  for (const r of bad) {
    assert.equal(r.reason, 'no arrow from Courier app to a server')
    assert.equal(r.stopAt, courier.id)
  }
  assert.ok(rows.some((r) => r.ok), 'the customer app\'s functions still reach their server')
  // and with the database gone, the server is where the path stops
  const db = kit.nodes.find((n) => n.component === 'sql-database')
  const noDb = d.removeNode(kit, db.id).doc
  const r2 = rowsOf(env, judge, noDb).find((r) => !r.ok)
  assert.match(r2.reason, /^App server has no arrow to a database$/)
})

// Intent: no judge file or no canvas gives no rows rather than throwing, so a page without a judge simply has no Path column
test('functionPaths gives no rows without a judge, canvas or core', () => {
  assert.deepEqual(functionPaths({ judge: null }), [])
  assert.deepEqual(functionPaths({ judge: { functions: [{ name: 'a' }] }, canvas: null }), [])
})

// Intent: a burst of calls runs once, with the last arguments, after the quiet time
test('debounce runs once with the last arguments', async () => {
  const got = []
  const f = debounce((x) => got.push(x), 20)
  f(1)
  f(2)
  f(3)
  await new Promise((r) => setTimeout(r, 50))
  assert.deepEqual(got, [3])
})
