// Why: a cloud service must be drawn and saved as the plain part it fills, judged by its own limits where the judge has them, and must be findable among 188
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { register } from 'node:module'
import { isDeepStrictEqual } from 'node:util'
import { findApi } from '../dev/data.mjs'

register(`data:text/javascript,export const resolve=(s,c,n)=>n(s.startsWith('@renovate/')?new URL(s.slice(10),'${new URL('../../frontend/src/', import.meta.url)}').href:s,c)`)
const { catalog } = await import('../src/canvas/catalog.js')
const { createEditor } = await import('../src/canvas/editor.js')
const { addAt, setServes, setSize } = await import('../src/canvas/actions.js')
const { setZone } = await import('../src/canvas/zones.js')
const { opened } = await import('../src/canvas/start.js')
const { describer } = await import('../src/canvas/describe.js')
const { GROUPS, GROUP_OF, CHOICES, sectionsOf } = await import('../src/canvas/groups.js')
const { search } = await import('../src/canvas/find.js')
const { shortName } = await import('../src/canvas/names.js')
const { makeLoader } = await import('../src/canvas/details.js')
const { readCloud, saveCloud } = await import('../src/layout.js')
const { setNodeLabel, toSaveable } = await import('../../frontend/src/canvas/doc.js')
const { SIZE_PROPS, CODE_BLOCKS, toDesign } = await import('../../frontend/src/judge2/hld/design.js')
const { default: details } = await import('../src/data/services.js')
const judge = await import('../src/data/judge.js')
const { makeHandler } = await import('../src/judge/handle.js')
const { PROBLEMS } = await import('../src/data/problems.js')
const { SOLUTIONS } = await import('../src/data/solutions.js')
const { STATEMENTS } = await import('../src/data/statements.js')

const plain = catalog.components.filter((c) => !c.provider)
const services = catalog.components.filter((c) => c.provider)
const callers = [{ id: 'app', name: 'App' }]
const look = (node) => {
  const { shape, colour, layers, partitions } = describer({ v: 1, nodes: [node], groups: [], edges: [] }, { catalog })(node)
  return { shape, colour, layers, partitions }
}

test('there are 153 services, each with its words and a plain part behind it', () => {
  assert.equal(services.length, 153)
  assert.deepEqual(Object.keys(details), services.map((s) => s.id))
  for (const s of services) {
    assert.equal(catalog.byId.get(catalog.blockOf(s.id)).provider, null, s.id)
    assert.equal(catalog.roleOf(s.id), catalog.roleOf(s.block), s.id)
    assert.deepEqual(catalog.propsOf(s.id), catalog.propsOf(s.block), s.id)
    assert.equal(catalog.fileKind(s.id), catalog.fileKind(s.block), s.id)
  }
})

// Why through the editor and back: this is the way of a real part, and toSaveable cuts whatever the catalog does not vouch for
test('every service is added, saved and opened again with its sizes, zone, label and serves', () => {
  for (const { id, block } of services) {
    const editor = createEditor({ workspace: { doc: null, version: 0 }, catalog, callers, save: async () => ({ version: 1 }), timers: { setTimeout: () => 1, clearTimeout: () => {} } })
    const part = addAt(editor, id, { pos: [10, 0], callers })
    assert.ok(part, id)
    const props = {}
    for (const key of Object.keys(SIZE_PROPS[block] ?? {})) {
      const def = catalog.propsOf(id).find((p) => p.key === key)
      if (!def) continue
      props[key] = def.default === def.max ? def.max - 1 : def.default + 1
      setSize(editor, part, def, props[key])
    }
    setZone(editor, part, 'new')
    editor.commit((doc) => setNodeLabel(doc, part, 'Mine'))
    if (CODE_BLOCKS.includes(block)) setServes(editor, part, ['GET /x'])

    const saved = toSaveable(editor.getState().doc, catalog)
    const back = opened(JSON.parse(JSON.stringify(saved)), callers, catalog)
    const node = back.nodes.find((n) => n.id === part)
    assert.equal(node?.component, id)
    assert.equal(node.label, 'Mine', id)
    assert.ok(back.groups.some((g) => g.id === node.parent), id)
    assert.deepEqual(node.props ?? {}, props, id)
    assert.deepEqual(node.serves, CODE_BLOCKS.includes(block) ? ['GET /x'] : undefined, id)
    assert.deepEqual(look(node), look({ ...node, component: block }), id)
  }
})

// Why the judge's own table: a service listed there has limits of its own (backend/judge2/hld/services.yaml), any other is only a name
const ownLimits = new Set([...readFileSync(`${findApi()}/backend/judge2/hld/services.yaml`, 'utf8').matchAll(/^  ((?:aws|gcp|azure)\.[a-z0-9-]+):/gm)].map((m) => m[1]))

// Why the whole result for a service without a row: not one number, test or sentence may differ from its block.
// Why the same verdict for one with a row: its numbers may differ, but our own solution must stay right on it
test('the judge gives a service its own limits, and any other the result of its plain part', async (t) => {
  const handle = makeHandler({ judge, texts: async (slug) => (await import(`../src/data/judge/${slug}.js`)).default })
  const loaded = await Promise.all(
    PROBLEMS.map(async ({ slug }) => {
      const [{ default: solution }, { default: description }] = await Promise.all([SOLUTIONS[slug](), STATEMENTS[slug]()])
      return { slug, doc: solution.doc, endpoints: description.endpoints }
    }),
  )
  // the smallest solutions are judged fastest
  loaded.sort((a, b) => a.doc.nodes.length - b.doc.nodes.length)
  // Why a small drawing: a block that no solution uses is put behind a server in an ordinary problem
  const small = (block) => {
    const base = loaded.find((p) => p.slug === 'url-shortener')
    const server = base.doc.nodes.find((n) => catalog.blockOf(n.component) === 'server')
    const extra = { id: 'extra', component: block, pos: [40, 0, 40] }
    return { ...base, doc: { ...base.doc, nodes: [...base.doc.nodes, extra], edges: [...base.doc.edges, { from: server.id, to: extra.id }] } }
  }
  // the result repeats the design it judged, so the one allowed difference, a part's kind, is taken out
  const unnamed = (value) => JSON.parse(JSON.stringify(value, (key, v) => (key === 'kind' || key === 'name' ? undefined : v)))
  const run = async ({ slug, doc, endpoints }) => unnamed((await handle({ slug, design: toDesign(doc, catalog, { endpoints }), mode: 'run' })).result)
  const bases = new Map()
  let invented = 0
  let changed = 0
  for (const { id, block } of services) {
    if (!bases.has(block)) {
      const problem = loaded.find((p) => p.doc.nodes.some((n) => n.component === block))
      if (!problem) invented += 1
      const chosen = problem ?? small(block)
      bases.set(block, { chosen, result: await run(chosen) })
    }
    const { chosen, result } = bases.get(block)
    const swapped = { ...chosen.doc, nodes: chosen.doc.nodes.map((n) => (n.component === block ? { ...n, component: id } : n)) }
    assert.ok(swapped.nodes.some((n) => n.component === id), id)
    const own = await run({ ...chosen, doc: swapped })
    if (!ownLimits.has(id)) assert.deepEqual(own, result, id)
    else {
      assert.equal(own.verdict, result.verdict, id)
      if (!isDeepStrictEqual(own, result)) changed += 1
    }
  }
  // Why: with none changed, the browser's judge would be running without the table
  assert.ok(changed > 0, 'no service was judged by its own limits')
  t.diagnostic(`${bases.size} blocks, ${invented} of them in a small drawing`)
})

test('every plain part is in exactly one group, and each choice lists its own', () => {
  assert.deepEqual(Object.keys(GROUP_OF).sort(), plain.map((c) => c.id).sort())
  for (const group of Object.values(GROUP_OF)) assert.ok(GROUPS.includes(group), group)
  const ids = (choice) => sectionsOf(choice).flatMap((s) => s.parts.map((p) => p.id))
  assert.equal(sectionsOf('plain')[0].title, 'Common')
  assert.equal(sectionsOf('plain')[0].parts.length, 10)
  assert.deepEqual(ids('plain').sort(), plain.map((c) => c.id).sort())
  for (const [choice] of CHOICES.slice(1)) {
    assert.equal(ids(choice)[0], 'client')
    assert.deepEqual(ids(choice).slice(1).sort(), services.filter((s) => s.provider === choice).map((s) => s.id).sort())
    assert.ok(sectionsOf(choice).every((s) => s.parts.length))
  }
})

test('search finds by name, other names, maker and block', () => {
  const ids = (query, choice = 'plain', known = details) => search(query, choice, known).map((p) => p.id)
  assert.equal(search('  ', 'aws', details), null)
  assert.equal(ids('s3')[0], 'aws.s3')
  assert.ok(ids('object storage').includes('aws.s3'))
  assert.ok(ids('aws cache').includes('aws.elasticache'))
  assert.ok(ids('aws cache').every((id) => id.startsWith('aws.')))
  for (const maker of ['aws', 'amazon']) assert.ok(services.filter((s) => s.provider === 'aws').every((s) => ids(maker).includes(s.id)), maker)
  // only the clouds of flags.js are offered: in the side bar, by name and by maker
  assert.deepEqual(CHOICES.map(([id]) => id), ['plain', 'aws'])
  for (const query of ['blob', 'bigtable', 'azure', 'microsoft', 'google cloud', 'dns', 'storage', 'a']) assert.ok(ids(query).every((id) => !/^(azure|gcp)\./.test(id)), query)
  assert.deepEqual(ids('cáche'), ids('cache'))
  assert.deepEqual(ids('zzzz'), [])
  // the title itself first, then the chosen cloud before the plain parts and the others
  assert.equal(ids('cache')[0], 'cache')
  const word = (choice) => ids('elastic', choice).findIndex((id) => id.startsWith('aws.'))
  assert.equal(word('aws'), 0)
  // before the other names arrive, titles alone are searched
  assert.deepEqual(ids('hosted zone', 'plain', null), [])
  assert.ok(ids('hosted zone').includes('aws.route-53'))
  assert.ok(ids('dynamodb', 'plain', null).includes('aws.dynamodb'))
})

test('short names drop the maker only where the rest is clear and unique', () => {
  const short = (id) => shortName(catalog.byId.get(id))
  assert.equal(short('aws.kinesis-data-streams'), 'Kinesis Data Streams')
  assert.equal(short('aws.s3'), 'S3')
  assert.equal(short('gcp.cloud-armor'), 'Cloud Armor')
  for (const id of ['aws.batch', 'azure.batch', 'azure.dns', 'azure.files', 'azure.monitor', 'azure.sql-database', 'aws.managed-grafana', 'azure.managed-grafana']) assert.equal(short(id), catalog.byId.get(id).title, id)
  assert.equal(shortName(catalog.byId.get('cache')), 'Cache')
  const names = catalog.components.map((c) => shortName(c).toLowerCase())
  // the one pair the content itself names alike is told apart by nothing else
  assert.equal(new Set(names).size, new Set(catalog.components.map((c) => c.title.toLowerCase())).size)
})

test("the drawing writes the short name, and the reader's own label as written", () => {
  const say = (extra) => {
    const node = { id: 'n1', component: 'aws.s3', pos: [0, 0, 0], ...extra }
    const { title, short } = describer({ v: 1, nodes: [node], groups: [], edges: [] }, { catalog })(node)
    return [title, short]
  }
  assert.deepEqual(say(), ['Amazon S3', 'S3'])
  assert.deepEqual(say({ label: 'Amazon S3' }), ['Amazon S3', 'Amazon S3'])
})

test('a failed load of the words is tried again', async () => {
  let tries = 0
  const loader = makeLoader(async () => {
    tries += 1
    if (tries === 1) throw new Error('offline')
    return { default: 'words' }
  })
  await loader.load()
  assert.equal(loader.get(), null)
  await loader.load()
  await loader.load()
  assert.deepEqual([loader.get(), tries], ['words', 2])
})

// Why a stand-in: Node has no localStorage, and the value found there is untrusted
test('the chosen cloud is remembered, and an unknown value means plain', () => {
  const kept = new Map()
  globalThis.localStorage = { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, v) }
  assert.equal(readCloud(), 'plain')
  for (const [choice] of CHOICES) {
    saveCloud(choice)
    assert.equal(readCloud(), choice)
  }
  saveCloud('oracle')
  assert.equal(readCloud(), 'plain')
  delete globalThis.localStorage
})
