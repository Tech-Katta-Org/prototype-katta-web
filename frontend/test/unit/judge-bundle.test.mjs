// The same design gets the same verdict from the judge core bundled for the browser as from the API repo's Node build (FRONTEND.md 11, JUDGE.md 8.4).
// Why: Run and Submit are meant to be one judge (JUDGE.md 5). The expected results in the fixture were produced by the API's own core in Node; this test bundles the
// core the way the site does (dev/judge-bundle.mjs), runs it on Pyodide in Node with the lookup built from the bundled component data, and compares whole results.
// Needs the API checkout only to build the bundle (the fixture is a copy, so nothing is imported from the API's tests).
import test, { before } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { pathToFileURL, fileURLToPath } from 'node:url'
import { bundleJudge } from '../../dev/judge-bundle.mjs'
import { API_DIR, hasApi, skipNoApi } from '../helpers.mjs'

const here = path.dirname(fileURLToPath(import.meta.url))
const fixture = JSON.parse(readFileSync(path.join(here, '../fixtures/judge-order-status.json'), 'utf8'))
const pyodideDir = path.join(here, '../../node_modules/pyodide')
const vendor = path.join(here, '../../src/judge/vendor')

let core
let host
let lookup

// Why one setup for the file: loading Pyodide takes about two seconds, and every case runs in a fresh world anyway (JUDGE.md 5.3)
before(async () => {
  if (!hasApi) return
  await bundleJudge({ dir: API_DIR })
  core = await import(pathToFileURL(path.join(vendor, 'judge-core.js')).href)
  const { loadPyodide } = await import(pathToFileURL(path.join(pyodideDir, 'pyodide.mjs')).href)
  const py = await loadPyodide({ indexURL: pyodideDir + path.sep, ...core.PYODIDE_OPTIONS })
  host = core.createInProcessHost(py)
  const { buildLookup } = await import('../../src/judge/lookup.js')
  lookup = buildLookup(JSON.parse(readFileSync(path.join(vendor, 'components.json'), 'utf8')))
})

// Intent: one test per design, so a drift names the design that drifted, and the whole result is compared (verdict, tests, hints, scale figures, errors), not just the verdict
for (const c of fixture.cases) {
  test(`browser bundle gives the Node core's result for "${c.id}" (${c.expected.verdict})`, { skip: skipNoApi, timeout: 120000 }, async () => {
    const got = await core.judgeDesign(host, { judge: structuredClone(fixture.judge), canvas: structuredClone(c.canvas), files: structuredClone(c.files), mode: 'run', lookup })
    assert.deepEqual(JSON.parse(JSON.stringify(got)), c.expected)
  })
}

// Intent: the fixture really covers the verdicts the console draws differently, so it cannot shrink to the easy ones without this noticing
test('the fixture covers an accepted design and each kind of failure', () => {
  const verdicts = new Set(fixture.cases.map((c) => c.expected.verdict))
  for (const v of ['Accepted', 'Wrong Answer', 'Runtime Error', 'Not Fault Tolerant', 'Wiring Error', 'Design Accepted', 'Compile Error']) assert.ok(verdicts.has(v), `missing ${v}`)
})
