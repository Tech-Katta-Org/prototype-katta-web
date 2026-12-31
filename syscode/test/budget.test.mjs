import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'
import { buildSite } from '../dev/build.mjs'
import { findApi } from '../dev/data.mjs'
import { MAX_FILES, safeName } from '../dev/release.mjs'
import { SIGN_IN } from '../src/flags.js'
import { leaked, lldSecrets } from './lld-secrets.mjs'

// the plan's limit for the JavaScript of the first view, compressed
const LIMIT = 150 * 1024

// Why one real build: it judges today's code, and the hosted layout is checked on the same output
test('the build has the hosted layout and a small first view', async (t) => {
  const dist = mkdtempSync(join(tmpdir(), 'syscode-build-'))
  t.after(() => rmSync(dist, { recursive: true, force: true }))
  // Why given while sign-in is off: the live build is given both (scripts/site-deploy.sh), and the switch alone must keep them out
  if (SIGN_IN) {
    delete process.env.VITE_API_URL
    delete process.env.VITE_CONTESTS
  } else Object.assign(process.env, { VITE_API_URL: 'https://syscode-api.katta.cc', VITE_CONTESTS: '1' })
  const out = await buildSite(dist)

  // Why: deep links are answered from the root copy, and headers only work from the root
  assert.equal(readFileSync(join(dist, 'index.html'), 'utf8'), readFileSync(join(out, 'index.html'), 'utf8'))
  assert.match(readFileSync(join(dist, '_headers'), 'utf8'), /^\/\*\n {2}X-Robots-Tag: noindex\n\n\/p\/syscode\/assets\/\*\n {2}Cache-Control: public, max-age=0, must-revalidate\n\n\/p\/syscode\/pyodide\/\*\n {2}Cache-Control: public, max-age=3600\n$/)
  assert.ok(existsSync(join(out, 'favicon.svg')))
  // the next release keeps exactly what this list names, so it must name every asset and pass the same check
  const listed = JSON.parse(readFileSync(join(out, 'assets.json'), 'utf8')).assets
  assert.deepEqual(listed.filter((name) => !safeName(name)), [])
  assert.deepEqual(listed.sort(), readdirSync(join(out, 'assets')).map((name) => `assets/${name}`).sort())
  assert.ok(listed.length < MAX_FILES, `${listed.length} assets`)
  // the guard must run before the script and style it watches
  const html = readFileSync(join(dist, 'index.html'), 'utf8')
  assert.ok(html.indexOf('data-guard') > 0 && html.indexOf('data-guard') < html.indexOf('/assets/'))
  // the worker of LLD mode loads Python from here
  assert.ok(existsSync(join(out, 'pyodide/pyodide.asm.wasm')))

  // Why ids and reasons: a hidden test in the build would let a design be tuned to it. Titles can be ordinary words of a statement, so they are not searched.
  const problems = join(findApi(), 'content/problems2')
  const secret = readdirSync(problems, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && existsSync(join(problems, entry.name, 'hld/tests.hidden.yaml')))
    .flatMap((entry) => [...readFileSync(join(problems, entry.name, 'hld/tests.hidden.yaml'), 'utf8').matchAll(/^(?:- id| {2}why): +([^>|\n]{8,})$/gm)].map((m) => m[1].trim()))
  assert.ok(secret.length > 50, `${secret.length} hidden texts found`)
  // Why set apart: the hidden tests are chunks of their own, fetched only at a Submit while sign-in is off; every other file must be free of them
  const isHidden = (file) => /(^|\/)hidden-[^/]*\.js$/.test(file)
  assert.ok(listed.filter(isHidden).length > 100, `${listed.filter(isHidden).length} chunks of hidden tests`)
  const shipped = readdirSync(dist, { recursive: true }).filter((file) => /\.(js|html|css|json)$/.test(file) && !isHidden(file)).map((file) => readFileSync(join(dist, file), 'utf8')).join('\n')
  assert.deepEqual(secret.filter((text) => shipped.includes(text)), [])
  // the same for LLD: lld/tests.hidden.yaml
  assert.deepEqual(leaked(lldSecrets(findApi()), shipped), [])
  assert.ok(!shipped.includes('"catches":'))

  // Why: without VITE_API_URL nothing may know an API or Google
  for (const address of ['accounts.google.com', '/v1/auth', '/v1/me', 'renovate-api', '/v1/contests']) assert.ok(!shipped.includes(address), address)
  // the problem and Build pages ask the judge without an account, through one shared file; no other may know the API
  // Why eight characters: that is the hash of a file name, and it may hold a '-' itself
  const knows = listed.filter((file) => file.endsWith('.js') && readFileSync(join(out, file), 'utf8').includes('syscode-api'))
  assert.deepEqual(knows.map((file) => file.replace(/-.{8}\.js$/, '')), ['assets/useRun'])
  // Why the address and the chunks too: without the flag there is no tab ('/contest' is its link) and no contest code to open
  assert.ok(!shipped.includes('/contest'))
  assert.deepEqual(Object.keys(JSON.parse(readFileSync(join(out, '.vite', 'manifest.json'), 'utf8'))).filter((key) => key.startsWith('src/contest/')), [])

  // Why the walk: the first view is the entry and everything it imports statically; later chunks do not count
  const manifest = JSON.parse(readFileSync(join(out, '.vite', 'manifest.json'), 'utf8'))
  const first = new Set()
  const add = (key) => {
    if (first.has(key)) return
    first.add(key)
    manifest[key].imports?.forEach(add)
  }
  add('index.html')
  const bytes = [...first].reduce((sum, key) => sum + gzipSync(readFileSync(join(out, manifest[key].file))).length, 0)
  // Why imports and not dynamicImports: a static one would download the hidden tests before any Submit
  for (const [key, chunk] of Object.entries(manifest)) assert.ok(!(chunk.imports ?? []).some((to) => isHidden(manifest[to].file)), key)
  t.diagnostic(`first view JavaScript: ${(bytes / 1024).toFixed(1)} KB gzipped`)
  assert.ok(bytes < LIMIT, `${bytes} bytes`)
  // Why: LLD mode's screen and its editor are chunks of their own, for readers who open that mode
  // Why the first two are gone: only a contest still opens the old code screen, and a build without contests must not carry it
  for (const source of ['src/code/CodeScreen.jsx', 'src/code/Workbench.jsx']) assert.equal(manifest[source], undefined, source)
  for (const source of ['src/code/Editor.jsx']) {
    assert.ok(manifest[source]?.isDynamicEntry, `${source} is a chunk of its own`)
    assert.ok(!first.has(source), source)
  }
  // Why by name and by content: LLD's data, judge and Python are for readers who open that mode, and a static import would pull them into every visit
  for (const key of first) {
    assert.doesNotMatch(key, /lld/i)
    assert.doesNotMatch(readFileSync(join(out, manifest[key].file), 'utf8'), /loadPyodide|katta\/|"demands":|demands:\{|cm-content|lld\/own\//, key)
  }
  // Why the walk from the code screen: a reader of Python must download nothing of C++, and only a chosen language may bring its editor and tools
  const python = new Set()
  const walk = (key) => {
    if (python.has(key)) return
    python.add(key)
    manifest[key].imports?.forEach(walk)
  }
  walk('src/code/Editor.jsx')
  for (const key of python) assert.doesNotMatch(`${key} ${manifest[key].name}`, /cpp/i)
  // Why both cloud files: the list of services comes with the problem page and their words only when asked for, never with the first view
  const holding = (text) => Object.keys(manifest).filter((key) => manifest[key].file.endsWith('.js') && readFileSync(join(out, manifest[key].file), 'utf8').includes(text))
  for (const text of ['aws.kinesis-data-streams', 'https://aws.amazon.com/route53/']) {
    const found = holding(text)
    assert.ok(found.length > 0, text)
    assert.deepEqual(found.filter((key) => first.has(key)), [], text)
  }
  // and the words are a file of their own, which the problem page does not import outright
  assert.ok(manifest['src/data/services.js']?.isDynamicEntry)
})
