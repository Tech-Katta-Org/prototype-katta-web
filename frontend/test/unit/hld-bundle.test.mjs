// The HLD judge's browser bundle (dev/judge-bundle.mjs): what reaches the browser, and what must never reach it (21-JUDGE-REWRITE.md sections 3.3 and 8,
// 22-HLD-JUDGE-PLAN.md section 8). Needs the API checkout to build the bundle; every test skips without it, as the other bundle tests do.
import test, { before } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { pathToFileURL, fileURLToPath } from 'node:url'
import { bundleJudge, problemsData } from '../../dev/judge-bundle.mjs'
import { API_DIR, hasApi, skipNoApi } from '../helpers.mjs'

const here = path.dirname(fileURLToPath(import.meta.url))
const frontend = path.join(here, '../..')
const hldVendor = path.join(frontend, 'src/judge2/hld/vendor')
const problemsDir = path.join(API_DIR, 'content/problems2')

// Why one build for the file: bundling takes a few seconds and every case reads the same output
before(async () => {
  if (hasApi) await bundleJudge({ dir: API_DIR })
})

// Every file under `dir`, as absolute paths, in a fixed order
const walk = (dir) =>
  readdirSync(dir, { withFileTypes: true })
    .sort((a, b) => (a.name < b.name ? -1 : 1))
    .flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]))

// The helper the leak tests below stand on: the files whose text appears in `output`, whole or as the JSON string the data module writes.
// Why both forms: problems.js holds each text as a JSON string (newlines and quotes escaped), so a raw comparison alone would miss a leak there.
const leakedFiles = (output, files) => files.filter((f) => {
  const text = readFileSync(f, 'utf8').trim()
  return text.length > 0 && (output.includes(text) || output.includes(JSON.stringify(text).slice(1, -1)))
})

// The files no browser may get: every problem's hidden tests and every calibration design (they are the answers)
const secretFiles = () =>
  walk(problemsDir).filter((f) => f.endsWith('tests.hidden.yaml') || f.includes(`${path.sep}designs${path.sep}`))

// Intent: the leak check itself works, so the tests below cannot pass by checking nothing
test('the leak check names a file whose text is in the output, raw or as JSON', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'hld-leak-'))
  const secret = path.join(dir, 'tests.hidden.yaml')
  writeFileSync(secret, 'tests:\n  - id: "secret-one"\n')
  assert.deepEqual(leakedFiles(`export default {"x":${JSON.stringify(readFileSync(secret, 'utf8'))}}`, [secret]), [secret])
  assert.deepEqual(leakedFiles(`/* ${readFileSync(secret, 'utf8')} */`, [secret]), [secret])
  assert.deepEqual(leakedFiles('export default {}', [secret]), [])
})

// Intent: a problem folder with a hidden test file and a calibration design gives the browser only the three public texts, whatever else sits in the folder
test('the data copier takes only the three public files of a problem folder', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'hld-api-'))
  const base = path.join(dir, 'content/problems2/demo')
  mkdirSync(path.join(base, 'hld/designs/correct'), { recursive: true })
  for (const [rel, text] of [['problem.yaml', 'slug: demo\n'], ['hld/hld.yaml', 'version: 1\n'], ['hld/tests.visible.yaml', 'tests: []\n'], ['hld/tests.hidden.yaml', 'SECRET-HIDDEN\n'], ['hld/designs/correct/a.yaml', 'SECRET-DESIGN\n'], ['lld/model.py', 'SECRET-MODEL\n']]) {
    mkdirSync(path.dirname(path.join(base, rel)), { recursive: true })
    writeFileSync(path.join(base, rel), text)
  }
  writeFileSync(path.join(dir, 'content/problems2/problem.schema.json'), '{}')
  const data = problemsData(dir)
  assert.deepEqual(Object.keys(data), ['demo'])
  assert.deepEqual(data.demo, { problemYaml: 'slug: demo\n', hldYaml: 'version: 1\n', visibleTestsYaml: 'tests: []\n' })
  assert.doesNotMatch(JSON.stringify(data), /SECRET/)
})

test('a problem folder without hld/hld.yaml fails the build instead of shipping a page that cannot judge', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'hld-api-'))
  mkdirSync(path.join(dir, 'content/problems2/demo'), { recursive: true })
  writeFileSync(path.join(dir, 'content/problems2/demo/problem.yaml'), 'slug: demo\n')
  assert.throws(() => problemsData(dir), /demo\/hld\/hld\.yaml is missing/)
})

// Intent: the data module has exactly the problems of content/problems2/ and, per problem, exactly the three public texts, equal to the files
test('the vendor data holds the public texts of every problem and nothing else', { skip: skipNoApi }, async () => {
  const data = (await import(pathToFileURL(path.join(hldVendor, 'problems.js')).href)).default
  const slugs = readdirSync(problemsDir, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name).sort()
  assert.deepEqual(Object.keys(data), slugs)
  for (const slug of slugs) {
    assert.deepEqual(Object.keys(data[slug]).sort(), ['hldYaml', 'problemYaml', 'visibleTestsYaml'])
    assert.equal(data[slug].problemYaml, readFileSync(path.join(problemsDir, slug, 'problem.yaml'), 'utf8'))
    assert.equal(data[slug].hldYaml, readFileSync(path.join(problemsDir, slug, 'hld/hld.yaml'), 'utf8'))
    assert.equal(data[slug].visibleTestsYaml, readFileSync(path.join(problemsDir, slug, 'hld/tests.visible.yaml'), 'utf8'))
  }
})

// Intent: the one test the plan asks for: a hidden test file or a calibration design in the vendor output fails the build's tests
test('no hidden test file and no calibration design reaches the vendor output', { skip: skipNoApi }, () => {
  const secrets = secretFiles()
  assert.ok(secrets.length > 0, 'the API checkout has hidden files to check against')
  const outputs = readdirSync(hldVendor).filter((f) => !f.startsWith('.'))
  assert.deepEqual(outputs.sort(), ['hld-judge.js', 'problems.js'], 'the vendor folder holds only the two generated modules')
  for (const f of outputs) {
    const leaked = leakedFiles(readFileSync(path.join(hldVendor, f), 'utf8'), secrets)
    assert.deepEqual(leaked.map((p) => path.relative(problemsDir, p)), [], `${f} must not contain hidden files`)
  }
})

// Intent: the two judges stay decoupled (21 section 8): the HLD bundle is its own module with none of the old judge in it, and the old bundle has none of the HLD judge
test('the HLD bundle is separate from the old judge core', { skip: skipNoApi }, () => {
  const hld = readFileSync(path.join(hldVendor, 'hld-judge.js'), 'utf8')
  const core = readFileSync(path.join(frontend, 'src/judge/vendor/judge-core.js'), 'utf8')
  assert.match(hld, /export \{[^}]*\brunHld\b/)
  assert.doesNotMatch(hld, /createInProcessHost|ScenarioRunner|PYODIDE_OPTIONS|loadPyodide/, 'no old judge host or runner in the HLD bundle')
  assert.doesNotMatch(core, /\brunHld\b|judge2/, 'no HLD judge in the old bundle')
})

// The files a CommonJS file names with require('./x') or require('../x'), resolved to the files they mean
const requiresOf = (file) => {
  const out = []
  for (const m of readFileSync(file, 'utf8').matchAll(/require\(\s*['"]([^'"]+)['"]\s*\)/g)) out.push(m[1])
  return out
}
const resolveRequire = (from, spec) => {
  const base = path.resolve(path.dirname(from), spec)
  return [base, `${base}.js`, path.join(base, 'index.js')].find((p) => existsSync(p) && !readdirSafe(p)) || null
}
const readdirSafe = (p) => {
  try {
    return readdirSync(p).length >= 0
  } catch {
    return null
  }
}

// Intent: what the browser entry pulls in from the API stays inside backend/judge2/hld, takes only the `yaml` package from outside, and never uses Node's file system
test('the HLD browser entry imports nothing from the old judge or the LLD judge', { skip: skipNoApi }, () => {
  const hldRoot = path.join(API_DIR, 'backend/judge2/hld') + path.sep
  const seen = new Set()
  const outside = new Set()
  const walkGraph = (file) => {
    if (seen.has(file)) return
    seen.add(file)
    for (const spec of requiresOf(file)) {
      if (!spec.startsWith('.')) {
        outside.add(spec)
        continue
      }
      const target = resolveRequire(file, spec)
      assert.ok(target, `${path.relative(API_DIR, file)} requires ${spec}, which does not exist`)
      assert.ok(target.startsWith(hldRoot), `${path.relative(API_DIR, file)} requires ${path.relative(API_DIR, target)}, outside judge2/hld`)
      assert.doesNotMatch(target, /judge2[\\/]lld|backend[\\/]judge[\\/]/)
      walkGraph(target)
    }
  }
  walkGraph(path.join(hldRoot, 'browser.js'))
  assert.ok(seen.size > 10, 'the walk reached the judge, not just the entry')
  assert.deepEqual([...outside].sort(), ['yaml'])
})

// Intent: our own HLD browser code obeys the same rule: it imports nothing of src/judge/ (the old judge) and nothing named lld
test('the HLD frontend code imports nothing from the old judge or the LLD screens', () => {
  const dir = path.join(frontend, 'src/judge2/hld')
  const files = walk(dir).filter((f) => /\.jsx?$/.test(f) && !f.includes(`${path.sep}vendor${path.sep}`))
  assert.ok(files.length > 0)
  for (const f of files) {
    const text = readFileSync(f, 'utf8')
    for (const m of text.matchAll(/(?:from|import)\s*\(?\s*['"]([^'"]+)['"]/g)) {
      const spec = m[1]
      if (!spec.startsWith('.')) continue
      const target = path.resolve(path.dirname(f), spec)
      assert.ok(!target.startsWith(path.join(frontend, 'src/judge') + path.sep), `${path.relative(frontend, f)} imports ${spec} (old judge)`)
      assert.doesNotMatch(spec, /lld/i, `${path.relative(frontend, f)} imports ${spec} (LLD)`)
    }
  }
})

// Intent: the bundle really runs a drawing in the browser's form (public texts in, a verdict out), so Run for HLD (H8 part 2) has a judge that works
test('the HLD bundle judges a drawing from the public texts alone', { skip: skipNoApi }, async () => {
  const mod = await import(pathToFileURL(path.join(hldVendor, 'hld-judge.js')).href)
  const data = (await import(pathToFileURL(path.join(hldVendor, 'problems.js')).href)).default['url-shortener']
  const design = readFileSync(path.join(problemsDir, 'url-shortener/hld/designs/correct/cdn-sql-cache.yaml'), 'utf8')
  const result = await mod.runHld({ ...data, design })
  assert.equal(result.verdict, 'design_accepted')
  // the page reads problem.yaml with the same parser
  assert.equal(mod.parseYaml(data.problemYaml, 'problem.yaml').slug, 'url-shortener')
})
