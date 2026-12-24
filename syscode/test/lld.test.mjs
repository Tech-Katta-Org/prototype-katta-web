// Why this file: LLD mode's data and engine are generated at build time, so what they hold, and what they must never hold, is checked on the output
import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { findApi } from '../dev/data.mjs'
import { LLD as LLD_DIR, buildLld } from '../dev/lld.mjs'
import { leaked, lldSecrets } from './lld-secrets.mjs'

const { LLD } = await import('../src/data/lld.js')
const { PROBLEMS } = await import('../src/data/problems.js')
const read = (path) => readFileSync(fileURLToPath(new URL(path, import.meta.url)), 'utf8')

// Why against the list too: a listed problem without data would open a code screen that cannot run
test('every listed problem has its LLD data', async () => {
  const slugs = PROBLEMS.map((p) => p.slug)
  assert.ok(slugs.length >= 69, `${slugs.length} problems`)
  assert.deepEqual(Object.keys(LLD), slugs)
  for (const slug of slugs) {
    const { default: data } = await LLD[slug]()
    assert.ok(data.problem && data.lld && data.visible.length && data.demands, slug)
  }
})

// Why: a hidden test, or the name of a wrong design a test catches, would let code be written to pass the check instead of the problem
test('no hidden LLD test and no catches note is in the generated files', () => {
  const secrets = lldSecrets(findApi())
  assert.ok(secrets.length > 300, `${secrets.length} hidden texts found`)
  const files = [
    '../src/data/lld.js',
    ...readdirSync(LLD_DIR).map((file) => `../src/data/lld/${file}`),
    ...['lld-judge.js', 'lld-page.js', 'lld-runtime.js'].map((file) => `../../frontend/src/judge2/lld/vendor/${file}`),
  ]
  const shipped = files.map(read).join('\n')
  assert.deepEqual(leaked(secrets, shipped), [])
  // Why the data only: the judge's own code may use the word, the problems' data must not have the key
  assert.doesNotMatch(files.filter((file) => file.startsWith('../src/data/')).map(read).join('\n'), /"catches":/)
})

// Why: Python's version decides what the reader's code does, so syscode and renovate must not judge with different ones
test('syscode pins the same Pyodide as renovate', () => {
  const [mine, theirs] = ['../package.json', '../../frontend/package.json'].map((path) => JSON.parse(read(path)).devDependencies.pyodide)
  assert.equal(mine, theirs)
})

// Why temporary folders: the real output is in use by test files running beside this one
test('the LLD build stops on a problem without data and removes files that are no longer listed', async (t) => {
  const tmp = mkdtempSync(join(tmpdir(), 'syscode-lld-'))
  t.after(() => rmSync(tmp, { recursive: true, force: true }))
  const out = join(tmp, 'lld')
  const options = { apiDir: findApi(), out, pyodide: join(tmp, 'pyodide') }
  await assert.rejects(buildLld({ ...options, slugs: ['rate-limiter', 'no-such-problem'] }), /No LLD data for: no-such-problem/)
  await buildLld({ ...options, slugs: ['rate-limiter'] })
  writeFileSync(join(out, 'withdrawn.js'), '')
  await buildLld({ ...options, slugs: ['rate-limiter'] })
  assert.deepEqual(readdirSync(out), ['rate-limiter.js'])
  assert.ok(readdirSync(options.pyodide).includes('pyodide.asm.wasm'))
})
