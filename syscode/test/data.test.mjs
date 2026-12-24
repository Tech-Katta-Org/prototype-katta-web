import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { buildCatalogData, buildData, findApi } from '../dev/data.mjs'

// Why a temp folder: the tests must not touch the generated file the other tests import
const temp = (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'syscode-data-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  return dir
}
// Why: a small content folder shows what the build refuses
const api = (t, ...problems) => {
  const dir = temp(t)
  mkdirSync(join(dir, 'content/problems'), { recursive: true })
  problems.forEach((p, i) => writeFileSync(join(dir, `content/problems/${i}.json`), JSON.stringify(p)))
  return dir
}
const good = { number: 2, slug: 'b', title: 'B', difficulty: 'easy', topics: ['x'], related: { articles: [], problems: [] }, _why: ['internal'] }

// Why: the real content must give the whole list, with nothing internal in it
test('the pinned content gives 69 problems with only the listed fields, in order', async (t) => {
  const out = join(temp(t), 'problems.mjs')
  const list = buildData({ out })
  const { PROBLEMS } = await import(pathToFileURL(out))
  assert.deepEqual(PROBLEMS, list)
  assert.equal(PROBLEMS.length, 69)
  for (const key of ['number', 'slug']) assert.equal(new Set(PROBLEMS.map((p) => p[key])).size, 69)
  for (const p of PROBLEMS) assert.deepEqual(Object.keys(p), ['number', 'slug', 'title', 'difficulty', 'topics', 'related'])
  assert.deepEqual(PROBLEMS.map((p) => p.number), PROBLEMS.map((p) => p.number).sort((a, b) => a - b))
})

// Why: a broken list must stop the build, not ship
test('duplicates, unknown levels and a missing folder are errors', (t) => {
  const out = join(temp(t), 'o.js')
  assert.equal(buildData({ apiDir: api(t, good), out })[0]._why, undefined)
  assert.throws(() => buildData({ apiDir: api(t, good, { ...good, slug: 'c' }), out }), /number 2/)
  assert.throws(() => buildData({ apiDir: api(t, good, { ...good, number: 3 }), out }), /slug b/)
  assert.throws(() => buildData({ apiDir: api(t, { ...good, difficulty: 'extreme' }), out }), /difficulty/)
  assert.throws(() => findApi(join(temp(t), 'nope')), /API_DIR/)
})

// Why: a service the drawing or the card cannot use must stop the build, and notes must not ship
test('a service needs a plain block, a known provider, its own id and an https link', (t) => {
  const block = { id: 'cache', title: 'Cache', category: 'data', provider: null, role: 'cache' }
  const service = { id: 'aws.x', title: 'X', category: 'data', provider: 'aws', block: 'cache', docs: 'https://example.com/', _why: 'internal' }
  const build = (...components) => {
    const dir = temp(t)
    mkdirSync(join(dir, 'content'))
    writeFileSync(join(dir, 'content/components.json'), JSON.stringify({ components }))
    return buildCatalogData({ apiDir: dir, out: join(dir, 'catalog.js') })
  }
  assert.doesNotMatch(JSON.stringify(build(block, service)), /internal/)
  assert.throws(() => build(block, { ...service, block: 'none' }), /not a plain part/)
  assert.throws(() => build(block, service, { ...service, id: 'aws.y', block: 'aws.x' }), /not a plain part/)
  assert.throws(() => build(block, { ...service, provider: 'oracle' }), /unknown provider/)
  assert.throws(() => build(block, service, service), /duplicate id/)
  assert.throws(() => build(block, { ...service, docs: 'http://example.com/' }), /https/)
  assert.throws(() => build(block, { ...service, docs: undefined }), /https/)
})
