// The performance budgets of FRONTEND.md 10, checked on every CI run: the first view's gzipped JavaScript stays under 150 KB, and the problem page, the editor, the 3D engine and the
// Vim keys stay lazy chunks. The checks (dev/budgets.mjs) are pure, so the first group proves they catch a violation on a made-up manifest; the second builds the real site (a second
// or two with Vite) into a temporary folder and applies them to what it produced. The deploy workflow is not touched: this runs in its existing `npm test` step.
import test, { before, after } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { gzipSync } from 'node:zlib'
import { build } from 'vite'
import { bundleJudge } from '../../dev/judge-bundle.mjs'
import { FIRST_VIEW_BUDGET_KB, MUST_STAY_LAZY, checkBudgets, firstViewFiles } from '../../dev/budgets.mjs'
import { API_DIR, hasApi, skipNoApi } from '../helpers.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')

// a manifest in Vite's shape: an entry that imports one shared chunk statically, and the four lazy chunks as dynamic entries
const manifestOf = (over = {}) => ({
  'index.html': { file: 'assets/index.js', isEntry: true, imports: ['_shared.js'], dynamicImports: [...MUST_STAY_LAZY] },
  '_shared.js': { file: 'assets/shared.js' },
  ...Object.fromEntries(MUST_STAY_LAZY.map((k, i) => [k, { file: `assets/lazy${i}.js`, isDynamicEntry: true, imports: ['index.html'] }])),
  ...over,
})
const kb = (sizes) => (file) => sizes[file] ?? 1

// Intent: the first view is the entry and its static imports only; a lazy chunk the entry merely imports dynamically is not counted
test('the first view is the entry and what it imports statically, not the lazy chunks', () => {
  const files = firstViewFiles(manifestOf())
  assert.deepEqual([...files].sort(), ['assets/index.js', 'assets/shared.js'])
})

test('a first view over the budget is reported with its size', () => {
  const { problems } = checkBudgets(manifestOf(), kb({ 'assets/index.js': FIRST_VIEW_BUDGET_KB, 'assets/shared.js': 5 }))
  assert.equal(problems.length, 1)
  assert.match(problems[0], /over the 150 KB budget/)
})

test('a first view at the budget passes', () => {
  assert.deepEqual(checkBudgets(manifestOf(), kb({ 'assets/index.js': 100, 'assets/shared.js': 50 })).problems, [])
})

// Intent: importing a heavy chunk statically (a plain `import` of the editor in the page) turns it from a dynamic entry into a first-view file, and that must fail
test('a lazy chunk pulled into the first view, or no longer lazy, is reported', () => {
  const pulled = manifestOf({ 'index.html': { file: 'assets/index.js', isEntry: true, imports: ['_shared.js', 'src/world/world.js'] } })
  assert.ok(checkBudgets(pulled, kb({})).problems.some((p) => /src\/world\/world\.js is downloaded with the first view/.test(p)))
  const merged = manifestOf({ 'src/problem/Editor.jsx': { file: 'assets/editor.js', imports: ['index.html'] } })
  assert.ok(checkBudgets(merged, kb({})).problems.some((p) => /Editor\.jsx is not a lazy chunk/.test(p)))
})

test('a lazy chunk missing from the build is reported, not silently passed', () => {
  const m = manifestOf()
  delete m['src/problem/ProblemPage.jsx']
  assert.ok(checkBudgets(m, kb({})).problems.some((p) => /ProblemPage\.jsx is not a chunk of the build/.test(p)))
})

// ---- the real build ----

let dir
let manifest
before(async () => {
  if (!hasApi) return
  // the build imports the judge bundle (gitignored), which is made from the API checkout exactly as `npm run build` does
  await bundleJudge({ dir: API_DIR })
  dir = mkdtempSync(path.join(tmpdir(), 'tk-budgets-'))
  // Why publicDir false: the budgets only look at JavaScript chunks, and copying public/ (Pyodide, about 15 MB) into the output raced with other tests that
  // rewrite public/pyodide (ENOENT on python_stdlib.zip). Without it this build never reads that folder, so it cannot race, and it is faster.
  await build({ root, logLevel: 'silent', publicDir: false, build: { outDir: dir, emptyOutDir: true, manifest: true, reportCompressedSize: false } })
  manifest = JSON.parse(readFileSync(path.join(dir, '.vite/manifest.json'), 'utf8'))
})
after(() => dir && rmSync(dir, { recursive: true, force: true }))

// Intent: the numbers of FRONTEND.md 10 hold for the site as built today; this is the check that fails CI when a change breaks them
test('the built site meets the first-view budget and keeps its heavy chunks lazy', { skip: skipNoApi }, () => {
  const gzipKb = (file) => gzipSync(readFileSync(path.join(dir, file))).length / 1024
  const { problems, firstViewKb } = checkBudgets(manifest, gzipKb)
  assert.deepEqual(problems, [])
  assert.ok(firstViewKb > 10, 'the first view was measured (not an empty set)')
})
