import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { createRequire, register } from 'node:module'
import { join } from 'node:path'
import { toSaveable } from '../../frontend/src/canvas/doc.js'
import { toDesign } from '../../frontend/src/judge2/hld/design.js'
import { findApi } from '../dev/data.mjs'
import { kindOf } from '../src/scene/kinds.js'
import { SHAPES } from '../src/scene/shapes.js'
import { toDoc } from './design-doc.mjs'

register(`data:text/javascript,export const resolve=(s,c,n)=>n(s.startsWith('@renovate/')?new URL(s.slice(10),'${new URL('../../frontend/src/', import.meta.url)}').href:s,c)`)
const { catalog } = await import('../src/canvas/catalog.js')
const { startingDoc } = await import('../src/canvas/start.js')
const { STATEMENTS } = await import('../src/data/statements.js')
const api = findApi()

// the parts that are not a cloud's; they have a model, a name and settings of their own
const plain = catalog.components.filter((c) => c.provider === null)

test('the catalog holds the plain parts first, then the cloud services, without internal notes', () => {
  assert.equal(plain.length, 35)
  assert.equal(catalog.components.length, 188)
  assert.doesNotMatch(JSON.stringify(catalog.components), /"_/)
  assert.ok(catalog.components.slice(0, 35).every((c) => c.provider === null))
})

// Why: told apart by model, colour or name, and the common ten by model alone
test('every kind has a model', () => {
  const look = (c) => kindOf(c.id, c.category)
  // Why asked of the table itself: the builders are spread over several files
  for (const c of catalog.components) assert.equal(typeof SHAPES[look(c).shape], 'function', c.id)
  const common = ['client', 'dns', 'load-balancer', 'server', 'worker', 'cache', 'sql-database', 'key-value-store', 'queue', 'event-stream', 'object-storage']
  assert.equal(new Set(common.map((id) => look(catalog.byId.get(id)).shape)).size, common.length)
  assert.equal(new Set(plain.map((c) => `${look(c).shape} ${look(c).colour} ${c.title}`)).size, 35)
})

test("all 69 problems' starting drawings are valid as saved", async () => {
  const slugs = Object.keys(STATEMENTS)
  assert.equal(slugs.length, 69)
  for (const slug of slugs) {
    const { callers } = (await STATEMENTS[slug]()).default
    const doc = startingDoc(callers)
    assert.ok(doc.nodes.length > 0, slug)
    assert.deepEqual(toSaveable(doc, catalog), doc, slug)
  }
})

// Why: what is drawn here must be judged as the design it came from
test('every correct design survives design -> drawing -> judge input', () => {
  const YAML = createRequire(join(api, 'backend/x.js'))('yaml')
  let count = 0
  for (const slug of readdirSync(join(api, 'content/problems2'))) {
    const dir = join(api, 'content/problems2', slug, 'hld/designs/correct')
    if (!existsSync(dir)) continue
    for (const file of readdirSync(dir)) {
      const design = YAML.parse(readFileSync(join(dir, file), 'utf8'))
      const saved = toSaveable(toDoc(design, catalog), catalog)
      const keys = [...new Set(design.parts.flatMap((p) => p.serves ?? []))]
      const out = toDesign(saved, catalog, { endpoints: keys.map((key) => ({ key, calledById: [] })) })
      const where = `${slug}/${file}`
      assert.deepEqual(out.arrows, design.arrows.map(({ from, to }) => ({ from, to })), where)
      assert.equal(out.parts.length, design.parts.length, where)
      design.parts.forEach((part, i) => {
        const got = out.parts[i]
        assert.deepEqual([got.id, got.kind, got.caller, got.zone ?? null], [part.id, part.kind, part.caller, part.zone ?? null], where)
        // a size of one shard is the judge's reading of a missing one
        for (const [size, value] of Object.entries(part.sizes ?? {})) assert.equal(got.sizes?.[size] ?? (size === 'shards' ? 1 : undefined), value, `${where} ${part.id} ${size}`)
        if (part.serves) assert.deepEqual(got.serves, part.serves, where)
      })
      count += 1
    }
  }
  assert.ok(count > 100, `${count} designs`)
})

// Why: the judge calls a stream's partitions "shards", which would confuse the reader
test('a label uses the word of the setting', async () => {
  const { describer } = await import('../src/canvas/describe.js')
  const node = { id: 'n1', component: 'event-stream', pos: [0, 0, 0] }
  assert.equal(describer({ v: 1, nodes: [node], groups: [], edges: [] }, { catalog })(node).sizes, '6 partitions')
})

// Why: "App server" twice on one drawing gives a result nothing to point with
test('two parts with one name are numbered, also in a service’s short name', async () => {
  const { describer } = await import('../src/canvas/describe.js')
  const nodes = ['server', 'server', 'sql-database'].map((component, i) => ({ id: `n${i + 1}`, component, pos: [i * 10, 0, 0] }))
  const describe = describer({ v: 1, nodes, groups: [], edges: [] }, { catalog })
  assert.deepEqual(nodes.map((n) => describe(n).title), ['App server 1', 'App server 2', 'SQL database'])
  const service = catalog.components.find((c) => c.provider === 'aws')
  const pair = [1, 2].map((i) => ({ id: `n${i}`, component: service.id, pos: [i * 10, 0, 0] }))
  const short = describer({ v: 1, nodes: pair, groups: [], edges: [] }, { catalog })
  assert.ok(short(pair[0]).short.endsWith(' 1') && short(pair[1]).short.endsWith(' 2'))
})

// Why: the reader never sees an id or a five-figure percentage
test('a judge text speaks in names, also of a part deleted since', async () => {
  const { sayer } = await import('../src/problem/say.js')
  const sent = JSON.stringify({ parts: [{ id: 'n4', name: 'App server 1' }, { id: 'n5', name: 'Cache' }, { id: 'store', name: 'SQL database' }], arrows: [] })
  const { say, nameOf } = sayer(sent, [{ id: 'mobile_app', name: 'Mobile app' }, { id: 'user', name: 'Visitor' }])
  assert.equal(say('n4 is 2200 % busy. Losing all of n5 at 100,000 %.'), 'App server 1 is over 999 % busy. Losing all of Cache at over 999 %.')
  assert.equal(say('mobile_app tells the user to store it, 999 % busy, not n41.'), 'Mobile app tells the user to store it, 999 % busy, not n41.')
  assert.deepEqual([nameOf('n5'), nameOf('n9')], ['Cache', 'n9'])
})
