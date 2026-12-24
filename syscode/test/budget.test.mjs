import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'
import { buildSite } from '../dev/build.mjs'

// the plan's limit for the JavaScript of the first view, compressed
const LIMIT = 150 * 1024

// Why one real build: it judges today's code, and the hosted layout is checked on the same output
test('the build has the hosted layout and a small first view', async (t) => {
  const dist = mkdtempSync(join(tmpdir(), 'syscode-build-'))
  t.after(() => rmSync(dist, { recursive: true, force: true }))
  const out = await buildSite(dist)

  // Why: deep links are answered from the root copy, and headers only work from the root
  assert.equal(readFileSync(join(dist, 'index.html'), 'utf8'), readFileSync(join(out, 'index.html'), 'utf8'))
  assert.match(readFileSync(join(dist, '_headers'), 'utf8'), /^\/\*\n {2}X-Robots-Tag: noindex\n\n\/p\/syscode\/assets\/\*\n {2}Cache-Control: public, max-age=3600\n$/)
  assert.ok(existsSync(join(out, 'favicon.svg')))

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
  t.diagnostic(`first view JavaScript: ${(bytes / 1024).toFixed(1)} KB gzipped`)
  assert.ok(bytes < LIMIT, `${bytes} bytes`)
})
