// What the LLD code screen ships to the browser (dev/judge-bundle.mjs), and what must never be in it: the hidden tests, the behaviour model, the reference
// designs and the calibration drawings; the one design the Solution tab may ship is in its own chunks, tested by solution-bundle.test.mjs (21-JUDGE-REWRITE.md sections 3.3 and 8). The build tests skip without the API checkout, as the other bundle tests do.
import test, { before } from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { bundleJudge } from '../../dev/judge-bundle.mjs'
import { API_DIR, hasApi, skipNoApi } from '../helpers.mjs'

const frontend = path.join(path.dirname(fileURLToPath(import.meta.url)), '../..')
const vendor = path.join(frontend, 'src/judge2/lld/vendor')
const problemsDir = path.join(API_DIR, 'content/problems2')

// Why one build for the file: bundling takes a few seconds and every case reads the same output
before(async () => {
  if (hasApi) await bundleJudge({ dir: API_DIR })
})

// Every file under `dir`, in a fixed order
const walk = (dir) =>
  readdirSync(dir, { withFileTypes: true })
    .sort((a, b) => (a.name < b.name ? -1 : 1))
    .flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]))
const load = async (name) => (await import(pathToFileURL(path.join(vendor, name)).href)).default
const outputs = () => readdirSync(vendor).filter((f) => !f.startsWith('.')).sort()

// Why line by line: a solution or the model could reach a bundle reformatted or cut, so the whole text alone would miss it. Short lines (`pass`, one import)
// and import lines are in any code and prove nothing
const LINE = 48
const linesOf = (file) => readFileSync(file, 'utf8').split('\n').map((l) => l.trim()).filter((l) => l.length >= LINE && !/^(from|import) /.test(l))

test('the vendor folder holds only the generated modules', { skip: skipNoApi }, () => {
  // lld-page.js: the notes at the top of each code file, built from the API's one source (page-entry.js)
  // lld-cpp-*.js: what only a reader of C++ loads
  assert.deepEqual(outputs(), ['lld-cpp-page.js', 'lld-cpp-run.js', 'lld-cpp-runtime.js', 'lld-judge.js', 'lld-page.js', 'lld-problems.js', 'lld-runtime.js'])
})

test('no hidden test, model, solution or drawing of any problem is in what the browser gets', { skip: skipNoApi }, () => {
  const all = walk(problemsDir).filter((f) => f.includes(`${path.sep}lld${path.sep}`))
  const secret = all.filter((f) => /tests\.hidden\.yaml$|model\.py$|[\\/]designs[\\/]/.test(f))
  assert.ok(secret.some((f) => f.endsWith('model.py')) && secret.some((f) => f.endsWith('tests.hidden.yaml')) && secret.some((f) => f.includes('designs')), 'the checkout has each kind to check against')
  // the text as the files are, and as a JSON string (the data modules write strings that way)
  const shipped = outputs().map((f) => readFileSync(path.join(vendor, f), 'utf8')).join('\n')
  const has = (text) => shipped.includes(text) || shipped.includes(JSON.stringify(text).slice(1, -1))
  const published = walk(problemsDir).filter((f) => !secret.includes(f) && f.endsWith('.yaml')).map((f) => readFileSync(f, 'utf8')).join('\n')
  const leaked = []
  for (const file of secret) for (const line of linesOf(file)) if (!published.includes(line) && has(line)) leaked.push(`${path.relative(problemsDir, file)}: ${line}`)
  assert.deepEqual(leaked, [])
})

// Why on the data too: it is written from parsed YAML, so no line of a file would be found in it
test('the problem data is made from the three public files of each problem with a code part, without the calibration notes', { skip: skipNoApi }, async () => {
  const data = await load('lld-problems.js')
  const YAML = createRequire(path.join(API_DIR, 'backend/package.json'))('yaml')
  assert.ok(data['url-shortener'])
  for (const [slug, p] of Object.entries(data)) {
    assert.deepEqual(Object.keys(p).sort(), ['demands', 'lld', 'problem', 'visible'])
    assert.equal(p.lld.generic?.catches, undefined)
    assert.ok(p.visible.every((row) => !('catches' in row)))
    const hidden = YAML.parse(readFileSync(path.join(problemsDir, slug, 'lld/tests.hidden.yaml'), 'utf8')) || []
    const text = JSON.stringify(p)
    for (const row of hidden) assert.ok(!text.includes(`"${row.id}"`), `${slug}: hidden row ${row.id}`)
    for (const design of readdirSync(path.join(problemsDir, slug, 'lld/designs/wrong'))) assert.ok(!text.includes(design), `${slug}: names the wrong design ${design}`)
  }
})

// Why: the page loads the judge and its Python only through the worker, so a reader who never opens the code screen never downloads them
test('only the worker imports the judge and its runtime, and the code screen shares no judge code', () => {
  const src = path.join(frontend, 'src')
  const files = walk(src).filter((f) => /\.jsx?$/.test(f) && !f.includes(`${path.sep}vendor${path.sep}`))
  const importing = (name) => files.filter((f) => new RegExp(`(from|import)\\s*\\(?\\s*'[^']*vendor/${name}'`).test(readFileSync(f, 'utf8'))).map((f) => path.relative(src, f).split(path.sep).join('/'))
  assert.deepEqual(importing('lld-judge.js'), ['judge2/lld/worker.js'])
  assert.deepEqual(importing('lld-runtime.js'), ['judge2/lld/worker.js'])
  for (const f of files.filter((f) => f.includes(`judge2${path.sep}lld${path.sep}`))) {
    for (const m of readFileSync(f, 'utf8').matchAll(/(?:from|import)\s*\(?\s*['"](\.[^'"]+)['"]/g)) {
      const target = path.relative(src, path.resolve(path.dirname(f), m[1])).split(path.sep).join('/')
      assert.doesNotMatch(target, /^judge\/|^judge2\/hld\//, `${path.relative(src, f)} imports ${m[1]}`)
    }
  }
})

// Why: the unit tests run the bundle under Node, which has globals a worker does not. A new use of one must add its stand-in (shims/) before it ships
test('the bundled judge uses no Node global that the worker lacks', { skip: skipNoApi }, () => {
  const judge = readFileSync(path.join(vendor, 'lld-judge.js'), 'utf8')
  // Why those lines are left out: a command-line start guarded by `require.main === module`, which is never true in a bundle
  const code = judge.split('\n').filter((l) => !l.includes('require.main === module')).join('\n')
  const used = new Set([...code.matchAll(/\b(Buffer\.\w+|process\.\w+|setImmediate|__filename)\b/g)].map((m) => m[1]))
  assert.deepEqual([...used], ['Buffer.byteLength'])
  assert.match(judge, /globalThis\.Buffer = \{ byteLength/)
})
