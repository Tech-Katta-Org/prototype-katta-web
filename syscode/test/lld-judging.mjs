// Why this file: the engine syscode generates must pass our correct code for every problem, as renovate's does. Shared by several test files, because Node
// runs files side by side and all problems in one would take minutes.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { findApi } from '../dev/data.mjs'

const base = join(findApi(), 'content/problems2')
const apiRequire = createRequire(join(findApi(), 'backend/package.json'))
const YAML = apiRequire('yaml')
const { loadDesigns } = apiRequire('./judge2/lld/calibrate/designs.js')

const judge = await import('../../frontend/src/judge2/lld/vendor/lld-judge.js')
const { default: runtimeFiles } = await import('../../frontend/src/judge2/lld/vendor/lld-runtime.js')
const { PROBLEMS } = await import('../src/data/problems.js')
const { LLD } = await import('../src/data/lld.js')
// Why by path: syscode's own installed package, the one the site serves
const { loadPyodide } = await import('../node_modules/pyodide/pyodide.mjs')

// `share` of `shares`: every problem falls in exactly one, taken in turn so that no file gets all the slow ones
export function lldShare(share, shares) {
  // Why once per file: starting Python takes seconds, and each Run builds a fresh world of its own
  let started
  const python = () => (started ??= loadPyodide({ env: { ...judge.PYODIDE_ENV }, stdout: () => {}, stderr: () => {} }).then((py) => judge.createBrowserRuntime(py, runtimeFiles)))
  for (const slug of PROBLEMS.map((p) => p.slug).filter((_, i) => i % shares === share)) {
    test(`${slug}: the LLD judge passes our code`, async () => {
      const { default: data } = await LLD[slug]()
      // Why the design solution.yaml names: it is the code the reader will be shown
      const { design } = YAML.parse(readFileSync(join(base, slug, 'lld/solution.yaml'), 'utf8'))
      const { canvas, files } = loadDesigns(slug, { root: base }).design(`correct/${design}`)
      const result = await judge.runBrowser({ data, canvas, files, runtime: await python() })
      assert.equal(result.verdict, 'Accepted', JSON.stringify(result).slice(0, 2000))
    })
  }
}
