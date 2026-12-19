// The Estimate block (K8): every part on the starting design of two judged problems gets a load and a capacity from the core's own scale model, the figures
// grow with the traffic, and a row reads in words. Why the API checkout's own core: the estimate must be the scale tests' maths, so the test runs that maths.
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
import { DEFAULT_HEADROOM, estimateLoads, estimateText, headroomOf } from '../../src/problem/estimate.js'
import { API_DIR, skipNoApi } from '../helpers.mjs'

// Why lazily: without the API checkout the tests are skipped, and a top-level require would fail first
const setup = () => {
  const require = createRequire(path.join(API_DIR, 'backend/package.json'))
  const { loadComponents } = require(path.join(API_DIR, 'backend/services/componentStore.js'))
  const loaded = loadComponents(path.join(API_DIR, 'content/components.json'))
  const core = ['parts', 'hld', 'scale', 'profiles', 'simModel'].reduce((o, f) => ({ ...o, ...require(path.join(API_DIR, `backend/judge/core/${f}.js`)) }), {})
  const judges = path.join(API_DIR, 'content/judges')
  const slugs = readdirSync(path.join(API_DIR, 'content/problems')).filter((f) => f.endsWith('.json') && existsSync(path.join(judges, f)))
  return { lookup: loaded.lookup, core, catalog: buildCatalog(loaded.data), slugs, judgeOf: (f) => JSON.parse(readFileSync(path.join(judges, f), 'utf8')) }
}

const rowsOf = (env, judge, mult) => {
  const doc = wiredDoc(judge, env.catalog)
  return estimateLoads({ judge, canvas: d.toSaveable(doc, env.catalog), lookup: env.lookup, core: env.core, names: partNames(doc, env.catalog, roleTitles(judge)), mult })
}

// Intent: two judged problems' starting designs each show at least one loaded part with a name, a load and a status, and doubling traffic doubles the load
test('estimate gives each loaded part of two starting designs a load, a capacity and a status (needs API_DIR)', { skip: skipNoApi }, () => {
  const env = setup()
  const picked = env.slugs.filter((f) => env.judgeOf(f).traffic).slice(0, 2)
  assert.equal(picked.length, 2)
  for (const f of picked) {
    const judge = env.judgeOf(f)
    const at1 = rowsOf(env, judge, 1)
    const at2 = rowsOf(env, judge, 2)
    assert.ok(at1.length > 0, f)
    for (const r of at2) {
      assert.ok(r.name && r.load > 0, `${f} ${r.id}`)
      assert.ok(['ok', 'hot', 'overloaded'].includes(r.status), `${f} ${r.id} ${r.status}`)
      const one = at1.find((x) => x.id === r.id)
      // the loads are linear in the traffic (scale.js: rate = a + m b), so twice the peak is at least the peak's load and at most twice it
      if (one) assert.ok(r.load >= one.load - 1e-9 && r.load <= 2 * one.load + 1e-9, `${f} ${r.id}`)
    }
    assert.match(estimateText(at2[0]), /: ~[\d,]+ req\/s of (no limit|[\d,]+) → (fits|busy|over)$/)
  }
})

// Intent: the default traffic is the problem's headroom figure (what the stress test asks), else 2 x the peak
test('headroomOf reads generic.scale.headroom, else the default', () => {
  assert.equal(headroomOf({}), DEFAULT_HEADROOM)
  assert.equal(headroomOf({ generic: { scale: { headroom: 3 } } }), 3)
  assert.equal(headroomOf({ generic: { scale: false } }), DEFAULT_HEADROOM)
})

// Intent: no core or no traffic gives no rows rather than an error, so a Description without them still renders
test('estimateLoads returns no rows without a core or traffic', () => {
  assert.deepEqual(estimateLoads({ judge: { functions: [] }, canvas: {}, lookup: new Map(), core: null }), [])
  assert.deepEqual(estimateLoads({ judge: {}, canvas: {}, lookup: new Map(), core: {} }), [])
})
