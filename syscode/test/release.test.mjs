// Why: a deploy must never serve a page whose files are not there, nor keep anything but the previous release's own assets
import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { LIST, finish, prepare, safeName, wait } from '../dev/release.mjs'

const BASE = '/p/syscode/'
const SITE = 'https://site.test'
const page = (v) => `<script type="module" crossorigin src="${BASE}assets/index-${v}.js"></script><link rel="stylesheet" href="${BASE}assets/index-${v}.css">`
const TYPES = { js: 'text/javascript', css: 'text/css', json: 'application/json' }

// Why like the Worker: an unknown address is answered with the page, status 200
const site = (files, asked = []) => async (url) => {
  const path = url.slice(SITE.length + BASE.length).split('?')[0]
  asked.push(path)
  const body = path in files ? files[path] : files['']
  return new Response(body, { headers: { 'content-type': path in files ? (TYPES[path.split('.').pop()] ?? 'text/html') : 'text/html' } })
}

// Why a real folder: the script's work is moving files
function folder(t) {
  const root = mkdtempSync(join(tmpdir(), 'syscode-release-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  const dist = join(root, 'dist')
  const out = join(dist, BASE)
  mkdirSync(join(out, 'assets'), { recursive: true })
  writeFileSync(join(dist, 'index.html'), page('new'))
  writeFileSync(join(out, 'index.html'), page('new'))
  writeFileSync(join(out, LIST), JSON.stringify({ assets: ['assets/index-new.js', 'assets/index-new.css'] }))
  writeFileSync(join(out, 'assets/index-new.js'), 'new')
  const read = (file) => readFileSync(join(out, file), 'utf8')
  return { dist, out, read, stash: join(root, 'stash') }
}

const live = (assets) => ({
  '': page('old'),
  [LIST]: JSON.stringify({ assets }),
  'assets/index-old.js': 'old script',
  'assets/index-old.css': 'old style',
  'assets/lazy-old.js': 'old lazy',
})

test('only plain names in assets/ pass', () => {
  assert.ok(safeName('assets/index-Ab_1.js'))
  for (const name of ['assets/../x', 'assets/a/b.js', 'assets/.hidden', 'pyodide/pyodide.mjs', '/assets/a.js', 'assets/a..js', 'assets/a b.js', 'assets/%2e%2e', 7]) assert.ok(!safeName(name), String(name))
})

test('the previous page and files go up first, then the new page, and only one release is kept', async (t) => {
  const { dist, out, stash, read } = folder(t)
  const warnings = []
  const asked = []
  const files = live(['assets/index-old.js', 'assets/lazy-old.js', 'assets/gone.js', 'assets/../../evil', 'pyodide/x.mjs'])
  await prepare({ dist, stash, site: SITE, get: site(files, asked), warn: (w) => warnings.push(w) })
  assert.equal(read('index.html'), page('old'))
  assert.equal(readFileSync(join(dist, 'index.html'), 'utf8'), page('old'))
  assert.equal(read('assets/lazy-old.js'), 'old lazy')
  assert.equal(read('assets/index-new.js'), 'new')
  // the served list is the served page's, so a release that stops here loses nothing next time
  assert.deepEqual(JSON.parse(read(LIST)).assets, ['assets/index-old.js', 'assets/index-old.css', 'assets/lazy-old.js'])
  assert.ok(!existsSync(join(out, 'assets/gone.js')))
  assert.equal(warnings.length, 3)
  assert.ok(!asked.some((path) => path.includes('evil') || path.startsWith('pyodide')))
  finish({ dist, stash })
  assert.equal(read('index.html'), page('new'))
  assert.equal(readFileSync(join(dist, 'index.html'), 'utf8'), page('new'))
  assert.deepEqual(JSON.parse(read(LIST)).assets, ['assets/index-new.js', 'assets/index-new.css'])
  assert.equal(read('assets/lazy-old.js'), 'old lazy')
})

// Why: the previous page loads files its HTML does not name, so without the list it would be put back incomplete
test('with no list yet, the release goes up in one step with the new page', async (t) => {
  const { dist, stash, read } = folder(t)
  const { [LIST]: _, ...files } = live([])
  const warnings = []
  await prepare({ dist, stash, site: SITE, get: site(files), warn: (w) => warnings.push(w) })
  assert.equal(read('index.html'), page('new'))
  assert.match(warnings[0], /no usable/)
})

test('a previous page that cannot be kept whole, or none, leaves the new release as built', async (t) => {
  const { 'assets/index-old.js': _, ...broken } = live([])
  for (const files of [broken, { '': 'not ours' }]) {
    const { dist, stash, read } = folder(t)
    await prepare({ dist, stash, site: SITE, get: site(files), warn: () => {} })
    finish({ dist, stash })
    assert.equal(read('index.html'), page('new'))
  }
})

test('a silent live site stops the release', async (t) => {
  const { dist, stash } = folder(t)
  const get = async () => new Response('', { status: 503 })
  await assert.rejects(prepare({ dist, stash, site: SITE, get, sleep: async () => {} }), /503/)
})

test('waiting needs good answers in a row, and gives up at the limit', async (t) => {
  const { dist, stash } = folder(t)
  // ready, lost again once, then ready for good
  const answers = [true, false, true, true, true]
  let probes = 0
  const get = async (url) => {
    const ready = url.includes('.css') || answers[probes++]
    return new Response('x', { headers: { 'content-type': ready ? TYPES[url.split('?')[0].split('.').pop()] : 'text/html' } })
  }
  await wait({ dist, stash, site: SITE, get, sleep: async () => {}, inARow: 3 })
  assert.equal(probes, 5)
  const html = async () => new Response('x', { headers: { 'content-type': 'text/html' } })
  await assert.rejects(wait({ dist, stash, site: SITE, get: html, sleep: async () => {}, tries: 4 }), /still not served/)
})
