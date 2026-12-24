// "Use this solution" (src/solution/use.js) over every real solution: what goes on the canvas is the solution, the page's own HLD drawing and the code screen's judge
// input read it back unchanged, and it passes every HLD test as the page would save and send it. Also the rules of what is asked and kept.
import test, { after, before } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { writeSolutions } from '../../dev/judge-bundle.mjs'
import { emptyDoc, toSaveable } from '../../src/canvas/doc.js'
import { buildCatalog } from '../../src/canvas/catalog.js'
import { toDesign } from '../../src/judge2/hld/design.js'
import { judgeInput, planFiles } from '../../src/judge2/lld/model.js'
import { startingFile } from '../../src/judge2/lld/notes.js'
import { emptyFiles, normaliseFiles } from '../../src/problem/files.js'
import { kitDoc } from '../../src/problem/kit.js'
import { purgeUserRecords } from '../../src/problem/local.js'
import { KEPT_LIMIT, addKept, adoptKept, countKept, readKept, takeKept } from '../../src/problem/solution.js'
import { fromSolution, keepBeforeReplacing, nothingToLose } from '../../src/solution/use.js'
import { API_DIR, fixtureCatalog, hasApi } from '../helpers.mjs'

const problems = path.join(API_DIR, 'content/problems2')
const real = hasApi ? readdirSync(problems).filter((s) => existsSync(path.join(problems, s, 'lld/solution.yaml'))).sort() : []
const skip = real.length ? false : 'the API checkout (see .api-ref) has no lld/solution.yaml yet; skipping'

const tmp = mkdtempSync(path.join(tmpdir(), 'use-'))
after(() => rmSync(tmp, { recursive: true, force: true }))
let api
let catalog
let solutions
before(async () => {
  if (skip) return
  api = createRequire(path.join(API_DIR, 'backend/package.json'))
  catalog = buildCatalog(JSON.parse(readFileSync(path.join(API_DIR, 'content/components.json'), 'utf8')))
  writeFileSync(path.join(tmp, 'package.json'), '{"type":"module"}')
  writeSolutions(API_DIR, { outDir: tmp })
  solutions = []
  for (const slug of real) solutions.push([slug, (await import(pathToFileURL(path.join(tmp, `${slug}.js`)).href)).default])
})

// the workspace as autosave stores it and a reload reads it
const saved = (s) => {
  const { canvas, files } = fromSolution(s, catalog)
  return { canvas: toSaveable(canvas, catalog), files: normaliseFiles(files) }
}
const pairs = (arrows) => [...new Set(arrows.map((a) => `${a.from}>${a.to}`))].sort()
// the solution's arrows with the one into each worker from what it reads, which the page needs drawn
const arrowsOf = ({ parts, arrows }) => pairs([...arrows, ...parts.filter((p) => p.settings?.source).map((p) => ({ from: p.settings.source, to: p.id }))])

test('every solution comes back from the page\'s HLD drawing with the same parts, sizes, zones and arrows', { skip }, () => {
  for (const [slug, s] of solutions) {
    const { canvas } = saved(s)
    assert.equal(canvas.nodes.length, s.canvas.parts.length, slug)
    const nameOf = new Map(canvas.nodes.map((n) => [n.id, n.label]))
    const design = toDesign(canvas, catalog)
    assert.deepEqual(design.parts.map((p) => nameOf.get(p.id)), s.canvas.parts.map((p) => p.id), slug)
    s.canvas.parts.forEach((want, i) => {
      const got = design.parts[i]
      if (want.kind === 'client') return assert.equal(got.caller, want.caller, `${slug} ${want.id}`)
      assert.equal(got.kind, want.component || want.kind, `${slug} ${want.id}`)
      assert.equal(got.zone, want.zone, `${slug} ${want.id}`)
      // a size the solution leaves out reads as the setting's default, so only the named ones are compared
      for (const [size, value] of Object.entries(want.sizes || {})) {
        if (want.kind === 'cache' && size === 'replicas') continue
        // the page leaves a single shard of these two out, which the judge reads as one
        assert.equal(got.sizes?.[size] ?? (size === 'shards' ? 1 : undefined), value, `${slug} ${want.id} ${size}`)
      }
    })
    assert.deepEqual(pairs(design.arrows.map((a) => ({ from: nameOf.get(a.from), to: nameOf.get(a.to) }))), arrowsOf(s.canvas), slug)
  }
})

test('every solution passes all its HLD tests, visible and hidden, as the page would save and send it', { skip }, async () => {
  const { prepareProblem, judgeDesign } = api('./judge2/hld')
  const { createNodeStore } = api('./judge2/hld/load/nodeStore')
  const YAML = api('yaml')
  const { describeProblem } = await import('../../src/judge2/hld/describe.js')
  const failed = []
  for (const [slug, s] of solutions) {
    const spec = describeProblem(YAML.parse(readFileSync(path.join(problems, slug, 'problem.yaml'), 'utf8')))
    const design = toDesign(saved(s).canvas, catalog, { endpoints: spec.endpoints })
    const result = judgeDesign(await prepareProblem({ problem: slug, store: createNodeStore(), mode: 'submit' }), design)
    if (result.verdict !== 'design_accepted') failed.push(`${slug}: ${result.tests.filter((t) => t.status === 'fail').map((t) => t.id)}`)
  }
  assert.deepEqual(failed, [])
})

test('the code screen judges every solution\'s own canvas and files, apart from a cache\'s replicas', { skip }, () => {
  const YAML = api('yaml')
  for (const [slug, s] of solutions) {
    const { canvas, files } = saved(s)
    const outside = YAML.parse(readFileSync(path.join(problems, slug, 'lld/lld.yaml'), 'utf8')).outside_service?.file
    const plan = planFiles(canvas, catalog.blockOf, files, outside)
    assert.deepEqual([plan.unused, plan.old, plan.skipped], [[], [], []], slug)
    assert.ok(plan.parts.every((p) => p.path), `${slug}: a part has no file`)
    const input = judgeInput(plan, toDesign(canvas, catalog), files)
    assert.deepEqual(input.files, s.files, slug)
    // a client is named after its node on the canvas; the solution names it its own way
    const clientName = new Map(canvas.nodes.map((n) => [`client_${n.id}`, n.label]))
    const name = (id) => clientName.get(id) ?? id
    const byName = (list) => Object.fromEntries(list.map((p) => [p.id, p]))
    const got = byName(input.canvas.parts.map(({ file, ...p }) => ({ ...p, id: name(p.id) })))
    const want = byName(s.canvas.parts.map((p) => {
      if (p.kind === 'client') return { id: p.id, kind: p.kind, caller: p.caller }
      const { replicas, ...rest } = p.sizes || {}
      const sizes = p.kind === 'cache' ? rest : p.sizes
      // the one setting the page adds, as the server's own drawing does (api submit/drawing.js): a stream's shards are its partitions
      const settings = p.kind === 'event-stream' && sizes?.shards ? { settings: { partitions: sizes.shards } } : {}
      return { ...p, component: p.component || p.kind, ...(sizes ? { sizes } : {}), ...settings }
    }))
    assert.deepEqual(got, want, slug)
    assert.deepEqual(pairs(input.canvas.arrows.map((a) => ({ from: name(a.from), to: name(a.to) }))), arrowsOf(s.canvas), slug)
  }
})

test('zone boxes hold their own parts and do not lie on each other', { skip }, () => {
  const [, s] = solutions.find(([slug]) => slug === 'rate-limiter')
  const { canvas } = saved(s)
  assert.deepEqual(canvas.groups.map((g) => [g.kind, g.label]), [['zone', 'a'], ['zone', 'b']])
  const [a, b] = canvas.groups.map((g) => ({ top: g.pos[2] - g.size[1] / 2, bottom: g.pos[2] + g.size[1] / 2, left: g.pos[0] - g.size[0] / 2, right: g.pos[0] + g.size[0] / 2 }))
  assert.ok(a.bottom <= b.top || b.bottom <= a.top || a.right <= b.left || b.right <= a.left)
})

// Why a small made-up solution: these are the ways a solution could lose something without a word
const tiny = (parts, files = {}) => ({ canvas: { parts: [{ id: 'app', kind: 'client', caller: 'u' }, ...parts], arrows: [] }, files })
const realCatalog = () => (hasApi ? catalog : fixtureCatalog)
test('a size the canvas would clamp or cannot hold, and a file with no place, throw', { skip }, () => {
  const c = realCatalog()
  const server = (sizes, extra) => tiny([{ id: 'api', kind: 'server', sizes, ...extra }])
  assert.throws(() => fromSolution(server({ copies: 5001 }), c), /api has copies 5001/)
  assert.throws(() => fromSolution(tiny([{ id: 'db', kind: 'sql-database', sizes: { shards: 1001 } }]), c), /db has shards/)
  assert.throws(() => fromSolution(server({ replicas: 1 }), c), /replicas/)
  assert.throws(() => fromSolution(server({}, { settings: { partitions: 2 } }), c), /settings/)
  for (const name of ['ghost.yaml', 'api.sql', 'main.py', 'notes.txt', 'Bad.py']) assert.throws(() => fromSolution(tiny([{ id: 'api', kind: 'server' }], { [name]: 'x' }), c), /has no place/, name)
  // a module of no part is one of the reader's own files
  assert.equal(fromSolution(tiny([{ id: 'api', kind: 'server' }], { 'helper.py': 'x' }), c).files.files['lld/own/helper.py'], 'x')
})

test('only a starting design or the solution itself is replaced without a question', { skip }, () => {
  const c = realCatalog()
  const next = fromSolution(tiny([{ id: 'api', kind: 'server' }], { 'api.py': 'x' }), c)
  const kit = kitDoc({ functions: [{ client: 'u' }] }, c)
  const lose = (canvas, files) => nothingToLose({ canvas, files }, kit, next, c)
  const withFile = (text) => ({ ...emptyFiles(), files: { 'lld/n1/api.py': text } })
  assert.equal(lose(kit, emptyFiles()), true)
  assert.equal(lose(emptyDoc(), withFile(startingFile(['note'], 'code', 'py'))), true)
  assert.equal(lose(kit, withFile('mine')), false)
  assert.equal(lose(kit, { ...emptyFiles(), notes: { n1: 'mine' } }), false)
  assert.equal(lose({ ...next.canvas, view: { target: [1, 0, 1], dist: 20, yaw: 0, pitch: 90 } }, next.files), true)
  assert.equal(lose(next.canvas, withFile('x2')), false)
})

const storage = () => {
  const map = new Map()
  return { get length() { return map.size }, key: (i) => [...map.keys()][i], getItem: (k) => map.get(k) ?? null, setItem: (k, v) => map.set(k, v), removeItem: (k) => map.delete(k) }
}
// one server of the reader's own, told apart by its code: the smallest work worth keeping
const work = (text, view) => ({ canvas: { v: 1, nodes: [{ id: 'n1', component: 'server', pos: [0, 0, 0], label: 'api' }], groups: [], edges: [], ...(view ? { view } : {}) }, files: { ...emptyFiles(), files: { 'lld/n1/api.py': text } } })
const texts = (s, userId = 'u1', slug = 'p') => readKept(slug, userId, s).map((k) => k.files.files['lld/n1/api.py'])
const at = (n) => `2026-12-24T10:00:${String(n).padStart(2, '0')}.000Z`
// what the page does at a press: `present` is on the canvas, `next` comes in, `taken` names the kept design it comes from
const replace = (s, present, next, taken) => {
  const c = realCatalog()
  return keepBeforeReplacing({ slug: 'p', userId: 'u1', present, next, taken, kit: kitDoc({ functions: [{ client: 'u' }] }, c), catalog: c, storage: s })
}

// Why: another device, the conflict question or a sign-in can put anything on the canvas while a design is already kept, so it must be kept too
test('work on the canvas is kept although a design is already kept', { skip }, () => {
  const s = storage()
  assert.equal(replace(s, work('mine'), work('solution')), true)
  assert.equal(replace(s, work('from another device'), work('solution')), true)
  assert.deepEqual(texts(s), ['from another device', 'mine'])
})

// Why: bringing back is a replacement too; the design brought back leaves the list only with the replaced one in it
test('bringing a design back keeps what it replaces', { skip }, () => {
  const s = storage()
  replace(s, work('mine'), work('solution'))
  const [mine] = readKept('p', 'u1', s)
  assert.equal(replace(s, work('solution, changed'), mine, mine.at), true)
  assert.deepEqual(texts(s), ['solution, changed'])
  // nothing of the reader's on the canvas (just what comes in): the design is only taken out
  const [changed] = readKept('p', 'u1', s)
  replace(s, changed, changed, changed.at)
  assert.deepEqual(texts(s), [])
})

// Why: pressing again and again must not fill the list with copies and push older designs out
test('a design that is already kept is not kept twice, whatever the camera did', { skip }, () => {
  const s = storage()
  replace(s, work('mine'), work('solution'))
  replace(s, work('mine', { target: [1, 0, 1], dist: 20, yaw: 0, pitch: 90 }), work('solution'))
  assert.deepEqual(texts(s), ['mine'])
})

// Why: the list must stay small in browser storage, and a swap at the limit must not cost a design that could stay
test('at the limit the oldest goes, and bringing one back drops no other', { skip }, () => {
  const s = storage()
  for (let n = 0; n <= KEPT_LIMIT; n += 1) assert.equal(addKept('p', 'u1', work(`d${n}`), { at: at(n) }, s), true)
  assert.equal(texts(s).length, KEPT_LIMIT)
  assert.equal(texts(s).includes('d0'), false)
  // the oldest is brought back while the list is full
  replace(s, work('present'), work('d1'), at(1))
  assert.deepEqual(texts(s), ['present', 'd10', 'd9', 'd8', 'd7', 'd6', 'd5', 'd4', 'd3', 'd2'])
  takeKept('p', 'u1', at(10), s)
  assert.equal(texts(s).includes('d10'), false)
})

// Why: without the copy nothing of the reader's may be replaced, and the design asked for must stay in the list
test('a full storage changes nothing', { skip }, () => {
  const s = storage()
  addKept('p', 'u1', work('older'), { at: at(1) }, s)
  const full = { ...s, setItem: () => { throw new Error('full') } }
  assert.equal(replace(full, work('mine'), work('solution')), false)
  assert.equal(replace(full, work('mine'), work('older'), at(1)), false)
  assert.deepEqual(texts(s), ['older'])
})

// Why: a shared device and a sign-in: an account reads only its own, and takes what was kept signed out with its own, in the order of time, each design once
test('a sign-in merges the designs kept signed out into the account\'s', () => {
  const s = storage()
  addKept('p', null, work('anon old'), { at: at(1) }, s)
  addKept('p', null, work('both'), { at: at(2) }, s)
  addKept('p', 'u1', work('both'), { at: at(3) }, s)
  addKept('p', 'u1', work('account new'), { at: at(4) }, s)
  assert.deepEqual(texts(s), ['account new', 'both'])
  adoptKept('p', 'u1', s)
  assert.deepEqual([texts(s), texts(s, null)], [['account new', 'both', 'anon old'], []])
  // a full storage leaves the signed-out list where it is
  addKept('p', null, work('later'), { at: at(5) }, s)
  adoptKept('p', 'u1', { ...s, setItem: () => { throw new Error('full') } })
  assert.deepEqual(texts(s, null), ['later'])
})

// Why: the sign-out question names how many designs the sign-out deletes, over every problem, and the sign-out then deletes them
test('the count for sign-out covers every problem of this account, and the sign-out removes them', () => {
  const s = storage()
  addKept('p', 'u1', work('a'), { at: at(1) }, s)
  addKept('p', 'u1', work('b'), { at: at(2) }, s)
  addKept('q', 'u1', work('c'), {}, s)
  addKept('p', 'u2', work('d'), {}, s)
  addKept('p', null, work('e'), {}, s)
  assert.equal(countKept('u1', s), 3)
  assert.equal(countKept('u1', null), 0)
  purgeUserRecords('u1', s)
  assert.deepEqual([countKept('u1', s), texts(s, 'u2'), texts(s, null)], [0, ['d'], ['e']])
})
