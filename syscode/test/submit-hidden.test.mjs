// Why this file: while sign-in is off Submit judges every test here, so the hidden ones must run, stay hidden when they fail, and be fetched only then
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { findApi } from '../dev/data.mjs'
import { makeHandler } from '../src/judge/handle.js'
import './alias.mjs'
import { fakeStorage, useStorage } from './fake-storage.mjs'

const api = findApi()
const base = join(api, 'content/problems2')
const apiRequire = createRequire(join(api, 'backend/package.json'))
const judge = await import('../../frontend/src/judge2/lld/vendor/lld-judge.js')
const { default: runtimeFiles } = await import('../../frontend/src/judge2/lld/vendor/lld-runtime.js')
const { LLD } = await import('../src/data/lld.js')
const { LLD_HIDDEN } = await import('../src/data/lld-hidden.js')
const { loadPyodide } = await import('../node_modules/pyodide/pyodide.mjs')

const reference = (slug) => {
  const { design } = apiRequire('yaml').parse(readFileSync(join(base, slug, 'lld/solution.yaml'), 'utf8'))
  return apiRequire('./judge2/lld/calibrate/designs.js').loadDesigns(slug, { root: base }).design(`correct/${design}`)
}

test('a Submit in the browser runs the hidden tests too, names each test, and a failed hidden one gives its title only', async () => {
  const runtime = await judge.createBrowserRuntime(await loadPyodide({ env: { ...judge.PYODIDE_ENV }, stdout: () => {}, stderr: () => {} }), runtimeFiles)
  const { default: data } = await LLD['url-shortener']()
  const { default: hidden } = await LLD_HIDDEN['url-shortener']()
  assert.ok(hidden.hidden.length > 0 && hidden.model && hidden.hidden.every((row) => !('catches' in row)))
  const { canvas, files } = reference('url-shortener')
  const steps = []
  const good = await judge.submitBrowser({ data, hidden, canvas, files, runtime, onStep: (s) => steps.push(s) })
  assert.equal(good.verdict, 'Accepted')
  const hiddenRows = good.results.filter((t) => t.visibility === 'hidden')
  assert.ok(hiddenRows.length >= hidden.hidden.filter((row) => !row.retired).length)
  assert.deepEqual(steps.map((s) => s.done), steps.map((_, i) => i))
  assert.ok(steps.every((s) => s.total === steps.length && s.title))

  // Why every handler broken: the hidden tests then fail too, and what is told of them can be checked
  const name = Object.keys(files).find((f) => /@router\./.test(files[f]))
  const broken = { ...files, [name]: files[name].replace(/(\n@router\.[^\n]*\n(?:@[^\n]*\n)*def [^\n]*:\n)/g, '$1    raise TypeError("kept-secret")\n') }
  const bad = await judge.submitBrowser({ data, hidden, canvas, files: broken, runtime })
  const failed = bad.results.filter((t) => t.visibility === 'hidden' && t.status === 'fail')
  assert.ok(failed.length > 0)
  for (const t of failed) {
    assert.equal(t.summary, t.title)
    assert.equal('details' in t || 'traces' in t, false)
  }
})

test('an HLD Submit judges the hidden tests with their own file; a Run and a lesson never ask for it', async () => {
  const asked = []
  const fake = { runHld: async (i) => ({ run: true, i }), submitHld: async (i) => ({ hidden: i.hiddenTestsYaml }), bandResult: (r) => r, briefOf: () => null }
  const handle = makeHandler({ judge: fake, texts: async () => ({ problemYaml: 'p' }), hidden: async (slug) => (asked.push(slug), 'rows') })
  assert.equal((await handle({ slug: 'a', design: {}, mode: 'run' })).result.run, true)
  assert.equal((await handle({ slug: 'lesson:x', design: {}, mode: 'submit', files: {} })).result.run, true)
  assert.deepEqual(asked, [])
  assert.equal((await handle({ slug: 'a', design: {}, mode: 'submit' })).result.hidden, 'rows')
  assert.deepEqual(asked, ['a'])
})

test('the HLD judge of the browser runs hidden tests on a Submit', async () => {
  const site = await import('../src/data/judge.js')
  const { default: files } = await import('../src/data/judge/url-shortener.js')
  const { default: hiddenTestsYaml } = await import('../src/data/judge-hidden/url-shortener.js')
  const design = { parts: [{ id: 'n1', kind: 'client', caller: 'app' }], arrows: [] }
  const [run, submit] = [await site.runHld({ ...files, design }), await site.submitHld({ ...files, hiddenTestsYaml, design })]
  assert.ok(submit.tests.length > run.tests.length)
  assert.ok(submit.tests.filter((t) => t.shown === 'hidden').every((t) => t.details === null))
})

test('local Submit for LLD hands the run the problem’s hidden tests', async () => {
  useStorage(((storage) => () => storage)(fakeStorage()))
  const local = await import('../src/backend/local.js')
  local.useJudge(async () => ({ result: { verdict: 'design_accepted', tests: [], testsVersion: 1 }, brief: {} }))
  const drawing = { parts: [{ id: 'n1', kind: 'client', caller: 'app' }], arrows: [] }
  await local.submitHld('url-shortener', drawing)
  let got
  await local.submitLld('url-shortener', { drawing }, { run: async (hidden) => ((got = hidden), { verdict: 'Accepted', testsVersion: 1, results: [] }) })
  assert.ok(got.hidden.length > 0 && got.model)
  assert.equal(local.HIDDEN_TESTS, true)
})
