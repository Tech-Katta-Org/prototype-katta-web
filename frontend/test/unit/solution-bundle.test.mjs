// What the Solution tab's chunks hold (dev/judge-bundle.mjs writeSolutions): the one design solution.yaml names and nothing else of the problem. The rules
// run on a small made-up problem, so they hold against any API commit; the last test runs on the real solutions when the checkout has them.
import test, { after } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { writeSolutions } from '../../dev/judge-bundle.mjs'
import { API_DIR, hasApi, skipNoApi } from '../helpers.mjs'

// the fixture is judged by the API's own loader, which the checkout must have
const skipNoLoader = skipNoApi || (existsSync(path.join(API_DIR, 'backend/judge2/lld/calibrate/designs.js')) ? false : 'the API checkout has no design loader')

const tmp = mkdtempSync(path.join(tmpdir(), 'solutions-'))
after(() => rmSync(tmp, { recursive: true, force: true }))

// Writes { 'a/b.yaml': text } under `dir`
const put = (dir, files) => {
  for (const [rel, text] of Object.entries(files)) {
    mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true })
    writeFileSync(path.join(dir, rel), text)
  }
}
// a fresh content folder and output folder; the package.json lets Node import the generated modules
let n = 0
const fixture = (design = 'named') => {
  const root = path.join(tmp, String((n += 1)))
  const base = path.join(root, 'content')
  const outDir = path.join(root, 'out')
  put(root, { 'package.json': '{"type":"module"}' })
  put(base, {
    'demo/lld/solution.yaml': `design: ${design}\ntitle: T\nsummary: S\nhow: [h]\nwhy: [w]\ntradeoffs: [t]\nextra: SECRET-EXTRA\n`,
    'demo/lld/lld.yaml': 'outside_service:\n  file: "public: outside text"\n',
    'demo/lld/calibration.yaml': [
      'drawing:',
      '  parts: [{ id: app, kind: client, caller: user }, { id: api, kind: server }, { id: push, kind: external-service }]',
      '  arrows: [[app, api]]',
      '  files: { push.yaml: "# SECRET-PLACEHOLDER in any wording\\n" }',
      '  optional: []',
      'expected: { wrong/x: SECRET-EXPECTED }',
    ].join('\n'),
    'demo/lld/designs/correct/named/api.py': 'print("named")\n',
    'demo/lld/designs/correct/named/README': 'SECRET-README\n',
    'demo/lld/designs/correct/named/drawing.yaml': '# SECRET-DRAWING\napi: { copies: 3 }\n',
    'demo/lld/designs/correct/other/api.py': 'SECRET-OTHER\n',
    'demo/lld/designs/wrong/x/api.py': 'SECRET-WRONG\n',
    'demo/lld/tests.hidden.yaml': 'SECRET-HIDDEN\n',
    // a problem with no solution.yaml is left out
    'bare/lld/lld.yaml': 'version: 1\n',
  })
  return { base, outDir }
}
const load = async (outDir, file) => (await import(pathToFileURL(path.join(outDir, file)).href)).default

test('only the named design and the five public texts ship, and a problem without solution.yaml is left out', { skip: skipNoLoader }, async () => {
  const { base, outDir } = fixture()
  assert.deepEqual(writeSolutions(API_DIR, { base, outDir }), ['demo'])
  assert.deepEqual(readdirSync(outDir).sort(), ['demo.js', 'index.js'])
  const text = readFileSync(path.join(outDir, 'demo.js'), 'utf8')
  assert.doesNotMatch(text, /SECRET|named"\s*:|"design"/)
  assert.deepEqual(await load(outDir, 'demo.js'), {
    title: 'T', summary: 'S', how: ['h'], why: ['w'], tradeoffs: ['t'],
    canvas: { parts: [{ id: 'app', kind: 'client', caller: 'user' }, { id: 'api', kind: 'server', sizes: { copies: 3 } }, { id: 'push', kind: 'external-service' }], arrows: [{ from: 'app', to: 'api' }] },
    // the outside service's placeholder is replaced by the problem's own text, as the code screen shows it
    files: { 'push.yaml': 'public: outside text', 'api.py': 'print("named")\n' },
  })
  const index = await load(outDir, 'index.js')
  assert.deepEqual(Object.keys(index), ['demo'])
  assert.equal((await index.demo()).default.title, 'T')
})

// Why: a solution withdrawn upstream must leave the next build
test('the module of a problem that has no solution any more is removed', { skip: skipNoLoader }, () => {
  const { base, outDir } = fixture()
  writeSolutions(API_DIR, { base, outDir })
  rmSync(path.join(base, 'demo/lld/solution.yaml'))
  assert.deepEqual(writeSolutions(API_DIR, { base, outDir }), [])
  assert.deepEqual(readdirSync(outDir), ['index.js'])
})

// Why a throw: a typo, or a path out of designs/correct, must never ship a wrong answer
test('a solution.yaml that names a missing design, or a wrong one by path, fails the build', { skip: skipNoLoader }, () => {
  for (const name of ['nothing', '../wrong/x']) {
    const { base, outDir } = fixture(name)
    assert.throws(() => writeSolutions(API_DIR, { base, outDir }), /not in designs\/correct/)
  }
})

const problems = path.join(API_DIR, 'content/problems2')
const real = hasApi ? readdirSync(problems).filter((s) => existsSync(path.join(problems, s, 'lld/solution.yaml'))) : []
const skipNoSolutions = real.length ? false : 'the API checkout (see .api-ref) has no lld/solution.yaml yet; skipping'

test('each real chunk is its named design: no other design\'s own lines, hidden test, README or expected verdict', { skip: skipNoSolutions }, async () => {
  const root = path.join(tmp, 'real')
  put(root, { 'package.json': '{"type":"module"}' })
  const outDir = path.join(root, 'out')
  assert.deepEqual(writeSolutions(API_DIR, { outDir }), [...real].sort())
  const YAML = createRequire(path.join(API_DIR, 'backend/package.json'))('yaml')
  // long lines only: short ones and imports are in any code and prove nothing
  const linesOf = (text) => text.split('\n').map((l) => l.trim()).filter((l) => l.length >= 48 && !/^(from|import) /.test(l))
  for (const slug of real) {
    const lld = path.join(problems, slug, 'lld')
    const name = YAML.parse(readFileSync(path.join(lld, 'solution.yaml'), 'utf8')).design
    const value = await load(outDir, `${slug}.js`)
    assert.deepEqual(Object.keys(value).sort(), ['canvas', 'files', 'how', 'summary', 'title', 'tradeoffs', 'why'])
    const shipped = Object.values(value.files).join('\n')
    // what the named design itself holds, and the problem's public files, may be shared with another design
    const dir = (d) => path.join(lld, 'designs', d)
    const read = (d) => readdirSync(dir(d)).filter((f) => f !== 'README' && f !== 'drawing.yaml').map((f) => readFileSync(path.join(dir(d), f), 'utf8')).join('\n')
    const allowed = read(`correct/${name}`) + readFileSync(path.join(lld, 'lld.yaml'), 'utf8') + readFileSync(path.join(lld, 'calibration.yaml'), 'utf8')
    const secret = ['correct', 'wrong'].flatMap((g) => readdirSync(dir(g)).map((d) => `${g}/${d}`)).filter((d) => d !== `correct/${name}`).map(read)
    secret.push(readFileSync(path.join(lld, 'tests.hidden.yaml'), 'utf8'), readFileSync(path.join(dir(`correct/${name}`), 'README'), 'utf8'))
    for (const text of secret) for (const line of linesOf(text)) if (!allowed.includes(line)) assert.ok(!shipped.includes(line), `${slug} ships: ${line}`)
    const all = JSON.stringify(value)
    assert.ok(!all.includes('wrong/') && !all.includes(`correct/${name}`), `${slug}: names a design folder`)
  }
})
