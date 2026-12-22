// The canvas -> HLD judge input (src/judge2/hld/design.js, 22-HLD-JUDGE-PLAN.md H8 part 2). The strongest check is a round trip on the API's own calibration
// drawings: each is turned into a canvas, converted back, and judged by the real HLD judge, so the converter is proved by the verdicts the judge's authors expect.
// It needs the API checkout (the drawings, components.json and the built judge); those cases skip without it, as the bundle tests do.
import test, { before } from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { bundleJudge } from '../../dev/judge-bundle.mjs'
import { buildCatalog } from '../../src/canvas/catalog.js'
import { normalise, toSaveable } from '../../src/canvas/doc.js'
import { OLD_CALLERS, migrateCallers } from '../../src/judge2/hld/callerMove.js'
import { CODE_BLOCKS, FRONT_BLOCKS, SIZE_PROPS, defaultServes, toDesign, zoneNames } from '../../src/judge2/hld/design.js'
import { API_DIR, hasApi, skipNoApi } from '../helpers.mjs'

// Why listed by name too: the tests below run over what the build bundled, so a problem that lost its new files would otherwise just drop out unnoticed
const ALL_PROBLEMS = [
  'url-shortener', 'paste-bin', 'rate-limiter', 'news-feed', 'notification-sender', 'image-serving', 'leaderboard', 'ticket-booking', 'chat-message-store', 'ind-vs-pak-live-score',
  'order-status-updates', 'restaurant-search',
]
// Why bundled here and not in before(): a test per problem is declared below, so the list must be there first. Without the API checkout those tests skip, by name.
if (hasApi) await bundleJudge({ dir: API_DIR })
// every problem the page can open: each must have a drawing the canvas can express
const PROBLEMS = hasApi ? Object.keys((await import(pathToFileURL(path.resolve('src/judge2/hld/vendor/problems.js')).href)).default) : ALL_PROBLEMS
// Why a function of the slug: the round trip runs for every bundled problem
const dirOf = (slug) => path.join(API_DIR, 'content/problems2', slug)
let judge
let data
let catalog
// slug -> the problem's endpoints as the page hands them to the converter
const endpointsOf = new Map()
// slug -> the caller ids of its problem.yaml
const callersOf = new Map()

before(async () => {
  if (!hasApi) return
  judge = await import(pathToFileURL(path.resolve('src/judge2/hld/vendor/hld-judge.js')).href)
  data = JSON.parse(readFileSync(path.join(API_DIR, 'content/components.json'), 'utf8'))
  catalog = buildCatalog(data)
  for (const slug of PROBLEMS) {
    const spec = judge.parseYaml(readFileSync(path.join(dirOf(slug), 'problem.yaml'), 'utf8'), 'problem.yaml')
    callersOf.set(slug, spec.callers.map((c) => c.id))
    endpointsOf.set(slug, spec.endpoints.map((e) => ({ key: `${e.method} ${e.path}`, calledById: e.called_by })))
  }
})

// ---- the canvas of a calibration drawing ----

// The reverse of the converter, for the test only: a drawing becomes a canvas document (parts as nodes, each zone as a zone box, sizes as settings, and each server's or
// function's Serves list on its node, where the page keeps it). Nothing else carries the lists: a converter that read them from anywhere but the canvas would fail here.
// Why here and not in the page: the page never turns a drawing into a canvas.
const canvasOf = (design, cat) => {
  const nodes = []
  const groups = []
  const zoneIds = new Map()
  design.parts.forEach((p, i) => {
    const node = { id: p.id, component: p.kind === 'client' ? 'client' : p.kind, pos: [i * 8, 0, 0] }
    if (p.kind === 'client') node.app = p.caller
    if (p.zone) {
      if (!zoneIds.has(p.zone)) {
        zoneIds.set(p.zone, `g${zoneIds.size + 1}`)
        groups.push({ id: zoneIds.get(p.zone), kind: 'zone', label: p.zone, pos: [0, 0, 0], size: [20, 12] })
      }
      node.parent = zoneIds.get(p.zone)
    }
    const block = p.kind === 'client' ? 'client' : cat.blockOf(p.kind)
    const props = {}
    for (const [prop, size] of Object.entries(SIZE_PROPS[block] || {})) if (p.sizes && p.sizes[size] !== undefined) props[prop] = p.sizes[size]
    if (Object.keys(props).length) node.props = props
    if (p.serves) node.serves = [...p.serves]
    nodes.push(node)
  })
  return { v: 1, nodes, groups, edges: design.arrows.map((a) => ({ ...a })) }
}

const designsIn = (slug, folder) => readdirSync(path.join(dirOf(slug), 'hld/designs', folder)).sort().map((f) => ({ file: `${slug}: ${folder}/${f}`, design: judge.parseYaml(readFileSync(path.join(dirOf(slug), 'hld/designs', folder, f), 'utf8'), f) }))

const run = (slug, design) => judge.runHld({
  problemYaml: readFileSync(path.join(dirOf(slug), 'problem.yaml'), 'utf8'),
  hldYaml: readFileSync(path.join(dirOf(slug), 'hld/hld.yaml'), 'utf8'),
  visibleTestsYaml: readFileSync(path.join(dirOf(slug), 'hld/tests.visible.yaml'), 'utf8'),
  design,
})

// Intent: the one pair of tables here must say what the judge's own capacity file says, so a kind that changes there fails this test and not a reader's Run
test('the code and front kinds are the ones the judge routes by', { skip: skipNoApi }, () => {
  const cap = judge.parseYaml(readFileSync(path.join(API_DIR, 'backend/judge2/hld/capacity.yaml'), 'utf8'), 'capacity.yaml')
  const byRoute = (route) => Object.values(cap.kinds).filter((k) => k.route === route).map((k) => k.canvas_kind).sort()
  assert.deepEqual([...CODE_BLOCKS].sort(), byRoute('code'))
  assert.deepEqual([...FRONT_BLOCKS].sort(), byRoute('front'))
})

// Intent: a size is only sent for a kind that reads it (the judge warns about a size with no effect), and every target is a size the judge knows
test('every size mapping goes to a size its kind reads', { skip: skipNoApi }, () => {
  const cap = judge.parseYaml(readFileSync(path.join(API_DIR, 'backend/judge2/hld/capacity.yaml'), 'utf8'), 'capacity.yaml')
  const reads = { one: [], copies: ['copies'], nodes: ['nodes'], shards: ['shards'], shards_with_replicas: ['replicas', 'shards'], search_units: ['replicas', 'shards'] }
  for (const [block, map] of Object.entries(SIZE_PROPS)) {
    const kind = Object.values(cap.kinds).find((k) => k.canvas_kind === block)
    assert.ok(kind, `${block} has a capacity row`)
    for (const size of Object.values(map)) assert.ok(reads[kind.units_from].includes(size), `${block} reads ${size}`)
  }
})

// Intent: the component list names every setting the table reads, or says plainly that it is not there yet (so the gap is visible in this test, not in a Run)
test('every setting the table reads exists on the canvas, among them the balancer\'s nodes and the CDN\'s and function\'s copies', { skip: skipNoApi }, () => {
  const missing = []
  for (const [block, map] of Object.entries(SIZE_PROPS)) {
    for (const prop of Object.keys(map)) if (!catalog.propsOf(block).some((d) => d.key === prop && d.kind === 'int')) missing.push(`${block}.${prop}`)
  }
  assert.deepEqual(missing, [])
  for (const [block, prop] of [['load-balancer', 'nodes'], ['cdn', 'copies'], ['function', 'copies']]) assert.equal(SIZE_PROPS[block][prop], prop, `${block}.${prop} is a size of the same name`)
})

// Why one test per problem and not one loop inside a test: a failure then names the problem in the test's own title
// Why: every problem page uses the new judge and has no other one to fall back to, so a problem without its new files would be a page that cannot Run
test('all twelve problems are bundled for the new judge', { skip: skipNoApi }, () => {
  assert.deepEqual(ALL_PROBLEMS.filter((s) => !PROBLEMS.includes(s)), [])
})

for (const slug of PROBLEMS) {
  // Intent: each calibration drawing, drawn on a canvas and converted back, is judged exactly as the drawing itself is: the same verdict and the same status for every
  // visible test. Why both and not only the expected verdicts: a hidden test (H-G13) is not in a Run, so comparing with the original is what proves nothing was lost.
  test(`${slug}: every calibration drawing is judged the same through the canvas`, { skip: skipNoApi }, async () => {
    const statuses = (r) => ({ verdict: r.verdict, tests: r.tests.map((t) => `${t.id}:${t.status}`) })
    for (const { file, design } of [...designsIn(slug, 'correct'), ...designsIn(slug, 'wrong')]) {
      const converted = await run(slug, toDesign(canvasOf(design, catalog), catalog, { endpoints: endpointsOf.get(slug) }))
      const { expect, why, must_fail: mustFail, ...plain } = design // eslint-disable-line no-unused-vars
      const original = await run(slug, plain)
      assert.deepEqual(statuses(converted), statuses(original), file)
      // a wrong drawing may fail only in a hidden test, which a Run does not have; so only a correct one is held to a verdict
      if (expect === 'correct') assert.equal(converted.verdict, 'design_accepted', `${file}: ${JSON.stringify(converted.designErrors)}`)
    }
  })

  // Intent: the gate for a problem on the page (H9, H10). Each correct drawing, rebuilt as a canvas and nothing more (parts with their settings and Serves lists on the nodes, no side input), saved
  // and read back the way the workspace does, is Design Accepted. Why the save step: a list or size that toSaveable dropped would pass the unsaved canvas and fail a reader.
  test(`${slug}: every correct drawing, built from canvas nodes alone, is Design Accepted`, { skip: skipNoApi }, async () => {
    const correct = designsIn(slug, 'correct')
    assert.ok(correct.length > 0, 'the problem has correct drawings')
    for (const { file, design } of correct) {
      const saved = normalise(JSON.parse(JSON.stringify(toSaveable(canvasOf(design, catalog), catalog))))
      const result = await run(slug, toDesign(saved, catalog, { endpoints: endpointsOf.get(slug) }))
      assert.equal(result.verdict, 'design_accepted', `${file}: ${JSON.stringify(result.designErrors)}`)
      // every size the drawing states (the balancer's nodes, the CDN's and function's copies among them) reached the judge's input as stated
      const sent = new Map(toDesign(saved, catalog, { endpoints: endpointsOf.get(slug) }).parts.map((p) => [p.id, p]))
      for (const p of design.parts) for (const [size, n] of Object.entries(p.sizes || {})) assert.equal(sent.get(p.id).sizes[size], n, `${file}: ${p.id} ${size}`)
    }
  })
}

// Why per slug of the table: a returning reader's drawing has the old judge's caller ids and, being older than the new page, no Serves lists. After the rename it must
// pass: the lists then come from the arrows alone, which works only if the Client parts match the problem's callers.
for (const [slug, table] of Object.entries(OLD_CALLERS)) {
  test(`${slug}: a correct drawing with the old caller ids is Design Accepted after the rename`, { skip: skipNoApi }, async () => {
    const callers = callersOf.get(slug)
    // why: a target the problem.yaml does not name would leave the reader's parts unmatched
    for (const target of Object.values(table)) assert.ok(callers.includes(target), `${target} is a caller of ${slug}`)
    const oldIdOf = new Map(Object.entries(table).map(([from, to]) => [to, from]))
    for (const { file, design } of designsIn(slug, 'correct')) {
      const old = canvasOf(design, catalog)
      for (const n of old.nodes) {
        if (n.app) n.app = oldIdOf.get(n.app)
        delete n.serves
      }
      const saved = normalise(JSON.parse(JSON.stringify(toSaveable(old, catalog))))
      const opts = { endpoints: endpointsOf.get(slug) }
      // why: without the rename it must fail, or this test would prove nothing
      assert.equal((await run(slug, toDesign(saved, catalog, opts))).verdict, 'design_error', `${file}: without the rename`)
      const result = await run(slug, toDesign(migrateCallers(saved, slug, callers), catalog, opts))
      assert.equal(result.verdict, 'design_accepted', `${file}: ${JSON.stringify(result.designErrors)}`)
    }
  })
}

// Intent: the converted drawing has the judged content and nothing else (no positions, no labels, no ids of the canvas's own invention)
test('a converted part has only the judge\'s fields', { skip: skipNoApi }, () => {
  const { design } = designsIn('url-shortener', 'correct')[0]
  const out = toDesign(canvasOf(design, catalog), catalog, { endpoints: endpointsOf.get('url-shortener') })
  for (const p of out.parts) assert.ok(Object.keys(p).every((k) => ['id', 'kind', 'zone', 'sizes', 'caller', 'serves'].includes(k)), JSON.stringify(p))
  assert.deepEqual(out.arrows, design.arrows)
})

// ---- the rules, on small canvases ----

const node = (id, component, extra = {}) => ({ id, component, pos: [0, 0, 0], ...extra })
const eps = [{ key: 'GET /a', calledById: ['web'] }, { key: 'POST /b', calledById: ['ops'] }]

// Intent: the starting Serves lists follow the arrows through the front parts only, one list per reached server, in the problem's order
test('a server starts serving what its callers reach through front parts', { skip: skipNoApi }, () => {
  const doc = {
    v: 1,
    nodes: [node('c1', 'client', { app: 'web' }), node('c2', 'client', { app: 'ops' }), node('lb1', 'load-balancer'), node('s1', 'server'), node('s2', 'server'), node('s3', 'server'), node('db', 'sql-database')],
    groups: [],
    edges: [{ from: 'c1', to: 'lb1' }, { from: 'c2', to: 'lb1' }, { from: 'lb1', to: 's1' }, { from: 'c2', to: 's2' }, { from: 's1', to: 's3' }, { from: 's1', to: 'db' }],
  }
  const starting = defaultServes(doc, catalog, eps)
  assert.deepEqual(starting.get('s1'), ['GET /a', 'POST /b'], 'through the balancer, both callers')
  assert.deepEqual(starting.get('s2'), ['POST /b'], 'straight from the second caller')
  assert.equal(starting.has('s3'), false, 'a server behind a server is not reached by a caller')
  assert.equal(starting.has('db'), false, 'only servers and functions serve')
})

// Intent: the reader's list wins over the starting one even when it is empty, so unticking everything really serves nothing
test('an own Serves list, even an empty one, replaces the starting list', { skip: skipNoApi }, () => {
  const doc = {
    v: 1,
    nodes: [node('c1', 'client', { app: 'web' }), node('s1', 'server', { serves: [] }), node('s2', 'server', { serves: ['GET /a', 'GET /gone'] }), node('s3', 'server')],
    groups: [],
    edges: [{ from: 'c1', to: 's1' }, { from: 'c1', to: 's2' }, { from: 'c1', to: 's3' }],
  }
  const out = toDesign(doc, catalog, { endpoints: eps })
  assert.deepEqual(out.parts.find((p) => p.id === 's1').serves, [])
  assert.deepEqual(out.parts.find((p) => p.id === 's2').serves, ['GET /a'], 'an endpoint the problem no longer has is dropped')
  assert.deepEqual(out.parts.find((p) => p.id === 's3').serves, ['GET /a'], 'a part with no list of its own gets the starting list')
})

// Intent: only a server or function has a Serves list (the judge refuses it on any other part)
test('only servers and functions carry serves', { skip: skipNoApi }, () => {
  const doc = { v: 1, nodes: [node('c1', 'client', { app: 'web' }), node('s1', 'server'), node('f1', 'function'), node('w1', 'worker'), node('db', 'sql-database')], groups: [], edges: [] }
  const out = toDesign(doc, catalog, { endpoints: eps })
  assert.deepEqual(out.parts.filter((p) => 'serves' in p).map((p) => p.id), ['s1', 'f1'])
})

// Intent: a setting at its default is not saved, yet it still counts (two servers is what the card shows), and a set one wins
test('sizes come from the settings, with the card\'s defaults for the ones never touched', { skip: skipNoApi }, () => {
  const doc = {
    v: 1,
    nodes: [node('s1', 'server'), node('s2', 'server', { props: { instances: 7 } }), node('db', 'sql-database', { props: { replicas: 2 } }), node('k', 'key-value-store', { props: { partitions: 4 } }), node('lb1', 'load-balancer')],
    groups: [],
    edges: [],
  }
  const by = Object.fromEntries(toDesign(doc, catalog).parts.map((p) => [p.id, p]))
  assert.deepEqual(by.s1.sizes, { copies: 2 })
  assert.deepEqual(by.s2.sizes, { copies: 7 })
  assert.deepEqual(by.db.sizes, { replicas: 2 })
  assert.deepEqual(by.k.sizes, { shards: 4 })
  // the balancer's nodes are a setting of the component list now, so an untouched balancer has the setting's default as its size
  assert.deepEqual(by.lb1.sizes, { nodes: catalog.propsOf('load-balancer').find((x) => x.key === 'nodes').default })
})

// Intent: the canvas offers "Shards" on a SQL and a document database, so the judge must get them; one shard is left out, as before shards counted
test('a split database sends its shards, a database in one piece sends none', { skip: skipNoApi }, () => {
  const doc = { v: 1, nodes: [node('a', 'sql-database', { props: { shards: 5, replicas: 1 } }), node('b', 'document-database', { props: { shards: 3 } }), node('c', 'sql-database')], groups: [], edges: [] }
  const by = Object.fromEntries(toDesign(doc, catalog).parts.map((p) => [p.id, p]))
  assert.deepEqual(by.a.sizes, { shards: 5, replicas: 1 })
  assert.equal(by.b.sizes.shards, 3)
  assert.equal(by.c.sizes.shards, undefined)
})

// A small catalog that has the three settings api #146 added next to the older ones, with the defaults chosen here so the test needs no API checkout: it is the
// mapping in design.js that is under test, and the real component list is checked against the same table by the test above.
const intProp = (key, def, max = 1000) => ({ key, title: key, kind: 'int', min: 1, max, default: def })
const sizeCat = buildCatalog({
  categories: [{ id: 'x', title: 'X' }],
  providers: [],
  components: [
    { id: 'client', title: 'Client', category: 'x', provider: null, block: null, role: 'source', props: [] },
    { id: 'load-balancer', title: 'Load balancer', category: 'x', provider: null, block: null, role: 'proxy', props: [intProp('nodes', 2)] },
    { id: 'cdn', title: 'CDN', category: 'x', provider: null, block: null, role: 'proxy', props: [{ key: 'ttl', title: 'ttl', kind: 'int', min: 1, max: 9, default: 3 }, intProp('copies', 1)] },
    { id: 'function', title: 'Function', category: 'x', provider: null, block: null, role: 'compute', props: [intProp('copies', 1)] },
    { id: 'server', title: 'Server', category: 'x', provider: null, block: null, role: 'compute', props: [intProp('instances', 2)] },
    { id: 'sql-database', title: 'SQL database', category: 'x', provider: null, block: null, role: 'store', props: [intProp('replicas', 0)] },
    { id: 'old-balancer', title: 'Old balancer', category: 'x', provider: null, block: null, role: 'proxy', props: [] },
  ],
})

// Intent: the three sizes the judge's capacity file takes from the new settings reach its input under the judge's names: a balancer's `nodes`, a CDN's and a function's
// `copies`. An untouched part sends the setting's default (it is not in the saved canvas), a set one wins, and no other setting of the part is sent as a size.
test('a balancer\'s nodes and a CDN\'s and function\'s copies become sizes', () => {
  const doc = {
    v: 1,
    nodes: [
      node('lb1', 'load-balancer'), node('lb2', 'load-balancer', { props: { nodes: 5 } }),
      node('cd1', 'cdn'), node('cd2', 'cdn', { props: { copies: 4, ttl: 9 } }),
      node('fn1', 'function'), node('fn2', 'function', { props: { copies: 6 } }),
      node('db', 'sql-database'),
    ],
    groups: [],
    edges: [],
  }
  const by = Object.fromEntries(toDesign(doc, sizeCat).parts.map((p) => [p.id, p.sizes]))
  assert.deepEqual(by, { lb1: { nodes: 2 }, lb2: { nodes: 5 }, cd1: { copies: 1 }, cd2: { copies: 4 }, fn1: { copies: 1 }, fn2: { copies: 6 }, db: { replicas: 0 } })
})

// Intent: a size is only sent when the canvas's setting is a whole number the kind has; a part whose catalog entry lacks the setting (an older list) sends none, and the
// judge reads 1, instead of the page inventing a figure
test('a size the catalog does not carry, or a value that is not whole, is not sent', () => {
  const doc = { v: 1, nodes: [node('lb1', 'old-balancer'), node('lb2', 'load-balancer', { props: { nodes: 2.5 } }), node('c1', 'client')], groups: [], edges: [] }
  const parts = toDesign(doc, sizeCat).parts
  assert.equal('sizes' in parts.find((p) => p.id === 'lb1'), false)
  assert.equal('sizes' in parts.find((p) => p.id === 'lb2'), false)
  assert.equal('sizes' in parts.find((p) => p.id === 'c1'), false)
})

// Intent: a zone box names the zone of what is inside it, at any depth; a part outside every zone is regional (no zone)
test('zones come from the nearest zone box', { skip: skipNoApi }, () => {
  const groups = [
    { id: 'r1', kind: 'region', label: 'Mumbai', pos: [0, 0, 0], size: [40, 30] },
    { id: 'za', kind: 'zone', label: 'Zone A', parent: 'r1', pos: [0, 0, 0], size: [10, 10] },
    { id: 'sn', kind: 'subnet', parent: 'za', pos: [0, 0, 0], size: [5, 5] },
    { id: 'zb', kind: 'zone', label: 'Zone B', pos: [0, 0, 0], size: [10, 10] },
  ]
  const doc = { v: 1, nodes: [node('a', 'server', { parent: 'sn' }), node('b', 'server', { parent: 'zb' }), node('c', 'server', { parent: 'r1' }), node('d', 'server')], groups, edges: [] }
  const zone = Object.fromEntries(toDesign(doc, catalog).parts.map((p) => [p.id, p.zone]))
  assert.deepEqual(zone, { a: 'zone-a', b: 'zone-b', c: undefined, d: undefined })
})

// Intent: two boxes with one label are two zones, and a label the judge's pattern would refuse still makes a valid name
test('zone names are unique and valid', () => {
  const names = zoneNames([
    { id: 'g1', kind: 'zone', label: 'Zone A' },
    { id: 'g2', kind: 'zone', label: 'zone a' },
    { id: 'g3', kind: 'zone', label: '1st' },
    { id: 'g4', kind: 'zone' },
    { id: 'g5', kind: 'region', label: 'Not a zone' },
  ])
  assert.deepEqual([...names.values()], ['zone-a', 'zone-a-2', 'zone-1st', 'g4'])
  assert.ok([...names.values()].every((n) => /^[a-z][a-z0-9_-]*$/.test(n)))
  assert.equal(names.has('g5'), false)
})

// Intent: what the judge could not read is left for it to say: a client with no caller keeps no `caller`, a part the catalog does not know is not judged, and an
// arrow to a missing part is not sent
test('odd canvases still convert, and the judge is left to name what is wrong', { skip: skipNoApi }, () => {
  const doc = { v: 1, nodes: [node('c1', 'client'), node('x', 'no-such-thing'), node('s1', 'server')], groups: [], edges: [{ from: 'c1', to: 's1' }, { from: 'c1', to: 'x' }, { from: 's1', to: 's1' }] }
  const out = toDesign(doc, catalog, { endpoints: eps })
  assert.deepEqual(out.parts.find((p) => p.id === 'c1'), { id: 'c1', kind: 'client' })
  assert.equal(out.parts.some((p) => p.id === 'x'), false)
  assert.deepEqual(out.arrows, [{ from: 'c1', to: 's1' }])
})

// Intent: a converted empty canvas is something the judge reads (and refuses with its own words), not an exception on the page
test('an empty canvas converts to an empty drawing', { skip: skipNoApi }, async () => {
  const out = toDesign({ v: 1, nodes: [], groups: [], edges: [] }, catalog, { endpoints: eps })
  assert.deepEqual(out, { parts: [], arrows: [] })
  const result = await run('url-shortener', out)
  assert.equal(result.verdict, 'design_error')
})

// Intent: the same canvas always makes the same input, and a camera move or a label change does not (the judged content is only what the judge reads)
test('the input does not depend on labels or positions', { skip: skipNoApi }, () => {
  const a = { v: 1, nodes: [node('c1', 'client', { app: 'web' }), node('s1', 'server')], groups: [], edges: [{ from: 'c1', to: 's1' }] }
  const b = { ...a, view: { target: [1, 2, 3], dist: 9, yaw: 0, pitch: 90 }, nodes: a.nodes.map((n) => ({ ...n, pos: [50, 0, 50], label: 'renamed' })) }
  assert.deepEqual(toDesign(a, catalog, { endpoints: eps }), toDesign(b, catalog, { endpoints: eps }))
})
