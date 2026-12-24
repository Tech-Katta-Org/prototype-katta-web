// Why: the card changes a part into a cloud service and back, and a drawing with services must go wherever a plain one goes
import test from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'
import './alias.mjs'
import { findApi } from '../dev/data.mjs'
import { DOCS_SITE } from '../dev/limits.mjs'
import { fakeStorage, useStorage } from './fake-storage.mjs'

const { catalog } = await import('../src/canvas/catalog.js')
const { createEditor, partRef } = await import('../src/canvas/editor.js')
const { addAt, duplicate, setServes, setService, setSize } = await import('../src/canvas/actions.js')
const { copyToZone, setZone } = await import('../src/canvas/zones.js')
const { describer } = await import('../src/canvas/describe.js')
const { shortName } = await import('../src/canvas/names.js')
const { setNodeLabel } = await import('../../frontend/src/canvas/doc.js')
const { CODE_BLOCKS, toDesign } = await import('../../frontend/src/judge2/hld/design.js')
const { partNames } = await import('../../frontend/src/problem/names.js')
const { partsOf } = await import('../src/problem/results.js')
const local = await import('../src/backend/local.js')
const { uploadWork } = await import('../src/backend/upload.js')
const { default: details } = await import('../src/data/services.js')
const judge = await import('../src/data/judge.js')
const { makeHandler } = await import('../src/judge/handle.js')
const { PROBLEMS } = await import('../src/data/problems.js')
const { SOLUTIONS } = await import('../src/data/solutions.js')
const { STATEMENTS } = await import('../src/data/statements.js')

const services = catalog.components.filter((c) => c.provider)
const callers = [{ id: 'app', name: 'App' }]
const timers = { setTimeout: () => 1, clearTimeout: () => {} }
const edit = (workspace = { doc: null, version: 0 }, save = async () => ({ version: 1 })) => createEditor({ workspace, catalog, callers, save, timers })
const handle = makeHandler({ judge, texts: async (slug) => (await import(`../src/data/judge/${slug}.js`)).default })
const load = async (slug) => {
  const [{ default: solution }, { default: description }] = await Promise.all([SOLUTIONS[slug](), STATEMENTS[slug]()])
  return { slug, doc: solution.doc, description }
}
const partOf = (editor, id) => editor.getState().doc.nodes.find((n) => n.id === id)

// a client, a part of the block with everything a part can carry, and an arrow to it
function wired(block) {
  const editor = edit()
  const id = addAt(editor, block, { pos: [10, 0], callers })
  const [def] = catalog.propsOf(block).filter((p) => ['copies', 'nodes', 'partitions', 'shards'].includes(p.key))
  if (def) setSize(editor, id, def, def.default === def.max ? def.max - 1 : def.default + 1)
  setZone(editor, id, 'new')
  editor.commit((doc) => setNodeLabel(doc, id, 'Mine'))
  if (CODE_BLOCKS.includes(block)) setServes(editor, id, ['GET /x'])
  editor.commit((doc) => ({ doc: { ...doc, edges: [{ from: 'n1', to: id }] } }))
  editor.seal()
  editor.select(partRef(id))
  return { editor, id }
}

test('a swap between plain and service, or service and service, changes the component alone and undoes in one step', () => {
  const blocks = new Set(services.map((s) => s.block))
  for (const block of blocks) {
    const ids = [block, ...services.filter((s) => s.block === block).map((s) => s.id)]
    const { editor, id } = wired(block)
    for (const from of ids) {
      setService(editor, id, from)
      for (const to of ids) {
        if (from === to) continue
        const before = editor.getState().doc
        setService(editor, id, to)
        const after = editor.getState().doc
        assert.deepEqual(after, { ...before, nodes: before.nodes.map((n) => (n.id === id ? { ...n, component: to } : n)) }, `${from} to ${to}`)
        assert.deepEqual(editor.getState().selected, partRef(id))
        editor.undo()
        assert.deepEqual(editor.getState().doc, before, `undo ${from} to ${to}`)
      }
    }
  }
  // a service of another block is not a swap
  const { editor, id } = wired('cache')
  setService(editor, id, 'aws.s3')
  assert.equal(partOf(editor, id).component, 'cache')
})

// a solution with every part that has one of the cloud's services changed into the first of them; `none` are the blocks the cloud lacks
function onCloud(doc, cloud) {
  const none = new Set()
  const nodes = doc.nodes.map((n) => {
    const service = services.find((s) => s.provider === cloud && s.block === n.component)
    if (!service && services.some((s) => s.block === n.component)) none.add(n.component)
    return service ? { ...n, component: service.id } : n
  })
  return { doc: { ...doc, nodes }, none }
}

// Why picked and not listed: each takes the level used least so far and then the problem that adds the most kinds of part, so the ten stay
// spread over the levels and the kinds when content changes
function pick(loaded) {
  const chosen = []
  const seen = new Set()
  const levels = { easy: 0, medium: 0, hard: 0 }
  while (chosen.length < 10) {
    const level = Object.keys(levels).sort((a, b) => levels[a] - levels[b])[0]
    const fresh = (p) => new Set(p.doc.nodes.map((n) => n.component).filter((c) => !seen.has(c))).size
    const next = loaded.filter((p) => p.difficulty === level && !chosen.includes(p)).sort((a, b) => fresh(b) - fresh(a))[0]
    chosen.push(next)
    levels[level] += 1
    next.doc.nodes.forEach((n) => seen.add(n.component))
  }
  return { chosen, kinds: seen.size }
}

test('ten solutions pass on each cloud with the score of the plain one', async (t) => {
  const { chosen, kinds } = pick(await Promise.all(PROBLEMS.map(async ({ slug, difficulty }) => ({ difficulty, ...(await load(slug)) }))))
  const lacking = new Set()
  for (const { slug, doc, description } of chosen) {
    const submit = async (drawn) => (await handle({ slug, design: toDesign(drawn, catalog, { endpoints: description.endpoints }), mode: 'submit' }))
    const plain = await submit(doc)
    assert.equal(plain.result.verdict, 'design_accepted', slug)
    for (const cloud of Object.keys(DOCS_SITE)) {
      const swapped = onCloud(doc, cloud)
      swapped.none.forEach((block) => lacking.add(`${cloud}: ${block}`))
      assert.ok(swapped.doc.nodes.some((n) => catalog.byId.get(n.component).provider === cloud), `${slug} ${cloud}`)
      const answer = await submit(swapped.doc)
      assert.equal(answer.result.verdict, 'design_accepted', `${slug} ${cloud}`)
      assert.deepEqual(answer.brief, plain.brief, `${slug} ${cloud}`)
    }
  }
  t.diagnostic(`${chosen.map((p) => p.slug).join(' ')}; ${kinds} kinds of part`)
  t.diagnostic(`blocks left plain: ${[...lacking].sort().join(', ')}`)
})

test('every limit has a text and an https link to its maker', () => {
  for (const { id, provider } of services) {
    const { limits } = details[id]
    if (!limits) continue
    assert.match(limits.read, /^\d{4}-\d{2}-\d{2}$/, id)
    assert.ok(limits.facts.length >= 1 && limits.facts.length <= 4, id)
    assert.equal(new Set(limits.facts.map(([text]) => text)).size, limits.facts.length, id)
    for (const [text, url] of limits.facts) {
      assert.ok(text && !text.includes('\n'), id)
      const { protocol, hostname } = new URL(url)
      assert.equal(protocol, 'https:', id)
      assert.ok(hostname === DOCS_SITE[provider] || hostname.endsWith(`.${DOCS_SITE[provider]}`), `${id}: ${url}`)
      assert.doesNotMatch(text, /not stated|search result|is given|derivation/, id)
    }
  }
  for (const id of ['gcp.cloud-load-balancing', 'azure.cosmos-db', 'gcp.bigtable', 'azure.ai-search', 'azure.foundry']) assert.ok(details[id].limits, id)
  // Pub/Sub is the queue the capacity file names for Google, so Cloud Tasks has no figures of its own
  assert.equal(details['gcp.cloud-tasks'].limits, undefined)
})

// one drawing with a service of each kind of thing a part can carry, made through the editor
function drawn(save) {
  const editor = edit(undefined, save)
  const server = addAt(editor, 'aws.ec2', { pos: [10, 0], callers })
  const store = addAt(editor, 'gcp.bigtable', { pos: [20, 0], callers })
  editor.commit((doc) => ({ doc: { ...doc, edges: [{ from: 'n1', to: server }, { from: server, to: store }] } }))
  setZone(editor, server, 'new')
  setServes(editor, server, ['GET /x'])
  editor.seal()
  return { editor, server, store }
}
const componentsOf = (doc) => doc.nodes.map((n) => n.component).sort()
const WITH = ['aws.ec2', 'client', 'gcp.bigtable']

test('duplicate, the second zone, undo and redo keep the service', () => {
  const { editor, server } = drawn()
  const start = editor.getState().doc
  duplicate(editor, server)
  assert.deepEqual(componentsOf(editor.getState().doc), ['aws.ec2', ...WITH])
  editor.undo()
  assert.deepEqual(editor.getState().doc, start)
  editor.redo()
  assert.deepEqual(componentsOf(editor.getState().doc), ['aws.ec2', ...WITH])
  editor.undo()
  copyToZone(editor, server)
  const two = editor.getState().doc.nodes.filter((n) => n.component === 'aws.ec2')
  assert.equal(two.length, 2)
  assert.notEqual(two[0].parent, two[1].parent)
  assert.deepEqual(two[1].serves, ['GET /x'])
})

test('saved, loaded, exported, imported and uploaded, a drawing keeps its services', async () => {
  const fake = fakeStorage()
  useStorage(() => fake)
  // the editor's own save, as the page wires it
  const { editor } = drawn((canvas, version) => local.saveCanvas('paste-bin', canvas, version))
  await editor.flush()
  const saved = (await local.getWorkspace('paste-bin')).doc
  assert.deepEqual(componentsOf(saved), WITH)
  assert.deepEqual(edit({ doc: saved, version: 1 }).getState().doc, saved)
  const file = await local.exportProgress()
  const other = fakeStorage()
  useStorage(() => other)
  await local.importProgress(file)
  assert.deepEqual((await local.getWorkspace('paste-bin')).doc, saved)
  // Why the API's own check: the account takes a drawing only when the server knows each part and its settings
  const require = createRequire(import.meta.url)
  const api = findApi()
  const { validateCanvas } = require(join(api, 'backend/models/Canvas.js'))
  const { lookup } = require(join(api, 'backend/services/componentStore.js')).loadComponents(join(api, 'content/components.json'))
  let uploaded
  const remote = {
    serverWorkspace: async () => ({ doc: null, version: 0 }),
    putCanvas: async (slug, canvas) => {
      const checked = validateCanvas(canvas, lookup)
      assert.equal(checked.error, undefined)
      uploaded = checked.doc
    },
  }
  const out = await uploadWork({ items: local.listWork(), remote })
  assert.equal(out.added.length, 1)
  assert.deepEqual(componentsOf(uploaded), WITH)
})

test('a verdict shows the service parts it names, and calls them as the canvas does', async () => {
  const { slug, doc: solved, description } = await load('url-shortener')
  // the solution on AWS with every size taken away, so that the judge has parts to point at
  const doc = { ...onCloud(solved, 'aws').doc, nodes: onCloud(solved, 'aws').doc.nodes.map(({ props, label, ...n }) => n) }
  const editor = createEditor({ workspace: { doc, version: 1 }, catalog, callers: description.callers, save: async () => ({ version: 2 }), timers })
  const { result } = await handle({ slug, design: toDesign(doc, catalog, { endpoints: description.endpoints }), mode: 'run' })
  const ids = [...new Set(result.tests.filter((x) => x.status === 'fail').flatMap((x) => partsOf(x, result)))]
  const named = ids.filter((id) => catalog.byId.get(partOf(editor, id)?.component)?.provider)
  assert.ok(named.length, `no service named: ${ids.join()}`)
  editor.show(ids)
  assert.ok(named.every((id) => editor.getState().marks[id]))
  const describe = describer(doc, { catalog, callers: description.callers })
  for (const id of named) {
    const { title } = catalog.byId.get(partOf(editor, id).component)
    assert.equal(describe(partOf(editor, id)).title, title)
    assert.ok(partNames(doc, catalog).get(id).startsWith(title), id)
  }
})

// Why rendered through Vite: these are JSX, and the text they write is what the reader sees
test('the 2D drawings of a solution draw services with their short names and their block’s colour', async (t) => {
  const vite = await createServer({ configFile: fileURLToPath(new URL('../vite.config.js', import.meta.url)), server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', logLevel: 'silent', optimizeDeps: { noDiscovery: true } })
  t.after(() => vite.close())
  const { SolutionFlat } = await vite.ssrLoadModule('/src/problem/SolutionFlat.jsx')
  const { createElement } = await import('react')
  const { renderToStaticMarkup } = await import('react-dom/server')
  const doc = { v: 1, groups: [], edges: [], nodes: [{ id: 'a', component: 'aws.kinesis-data-streams', pos: [0, 0, 0] }, { id: 'b', component: 'aws.s3', pos: [10, 0, 0], label: 'Files' }] }
  const html = renderToStaticMarkup(createElement(SolutionFlat, { doc }))
  // a long name is on two lines, so the words are read without the tags between them
  assert.match(html.replace(/<\/text><text[^>]*>/g, ' '), />Kinesis Data Streams</)
  assert.match(html, />Files</)
  const plain = renderToStaticMarkup(createElement(SolutionFlat, { doc: { ...doc, nodes: doc.nodes.map((n) => ({ ...n, component: catalog.blockOf(n.component), label: n.label ?? shortName(catalog.byId.get(n.component)) })) } }))
  assert.equal(html, plain)
})
