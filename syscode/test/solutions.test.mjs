// Why: the Solutions tab ships our answers, so what goes out, what stays behind and what is seen first are all checked
import test from 'node:test'
import assert from 'node:assert/strict'
import { cpSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'
import { findApi } from '../dev/data.mjs'
import { buildSolutions, renameParts, withoutFiles } from '../dev/solutions.mjs'
import { stemFor } from '../../frontend/src/judge2/lld/model.js'
import { getSolution, getSolutionCode } from '../src/backend/local.js'
import { PROBLEMS } from '../src/data/problems.js'
import { SOLUTIONS } from '../src/data/solutions.js'

const root = fileURLToPath(new URL('..', import.meta.url))
const api = findApi()
const problems = join(api, 'content/problems2')
const slugs = PROBLEMS.map((p) => p.slug)
const module = (slug) => readFileSync(join(root, `src/data/solutions/${slug}.js`), 'utf8')

// Why: a tab with a missing part would look broken, and a problem without a solution would have an empty tab
test('every listed problem has a solution with all its fields, and nothing more', async () => {
  assert.deepEqual(Object.keys(SOLUTIONS), slugs)
  for (const slug of slugs) {
    const solution = await getSolution(slug)
    assert.deepEqual(Object.keys(solution), ['title', 'summary', 'how', 'why', 'tradeoffs', 'doc', 'sizes'], slug)
    const { title, summary, how, why, tradeoffs, doc, sizes } = solution
    for (const text of [title, summary]) assert.ok(typeof text === 'string' && text, slug)
    for (const list of [how, why, tradeoffs]) assert.ok(list.length && list.every((t) => typeof t === 'string' && t), slug)
    // one row for each part the reader would size: all but the callers
    assert.deepEqual(sizes.map((row) => row.id), doc.nodes.filter((n) => n.component !== 'client').map((n) => n.label), slug)
    for (const row of sizes) assert.ok(row.what && row.size, slug)
    assert.ok(doc.edges.length, slug)
  }
})

// Why: syscode shows no code, so a file name would point at something the reader cannot open
test('the texts name parts and no code files', () => {
  const texts = ['An open goes to `link_server.py`.', '`links.py` holds the queries.', 'No file here.']
  assert.deepEqual(withoutFiles(texts, new Set(['link_server'])), ['An open goes to `link_server`.', 'No file here.'])
  for (const slug of slugs) assert.doesNotMatch(module(slug), /`[\w-]+\.(py|sql|cql|yaml)`/, slug)
})

// Why: a slug from the address bar must not reach anything but a solution
test('an unknown problem has no solution', async () => {
  for (const slug of ['no-such-problem', 'constructor']) await assert.rejects(getSolution(slug), { status: 404 })
})

// Why line by line: the code of a design and the hidden tests sit beside the texts in the API, and neither may be sent to a browser
test('no module holds code, a design’s folder name or hidden-test text', () => {
  for (const slug of slugs) {
    const lld = join(problems, slug, 'lld')
    const shipped = module(slug)
    const designs = readdirSync(join(lld, 'designs'), { recursive: true, withFileTypes: true }).filter((e) => e.isFile() && !['README', 'drawing.yaml'].includes(e.name))
    // Why long lines only: a short line of code can also be ordinary words
    const code = designs.flatMap((e) => readFileSync(join(e.parentPath, e.name), 'utf8').split('\n').map((l) => l.trim()).filter((l) => l.length >= 30))
    assert.deepEqual(code.filter((line) => shipped.includes(JSON.stringify(line).slice(1, -1))), [], slug)
    const hidden = ['hld/tests.hidden.yaml', 'lld/tests.hidden.yaml'].flatMap((file) => {
      try {
        return [...readFileSync(join(problems, slug, file), 'utf8').matchAll(/^(?:- id| {2}why): +([^>|\n]{8,})$/gm)].map((m) => m[1].trim())
      } catch {
        return []
      }
    })
    assert.deepEqual(hidden.filter((text) => shipped.includes(text)), [], slug)
    const name = readFileSync(join(lld, 'solution.yaml'), 'utf8').match(/^design: *(\S+)/m)[1]
    // a one-word folder name can be a word of the text, so only the built form of a name is looked for
    if (name.includes('-')) assert.ok(!shipped.includes(name), `${slug}: ${name}`)
  }
})

// Why: a listed problem without a solution must stop the build rather than ship
test('the build stops at a missing solution and at one the canvas cannot hold', async (t) => {
  const base = mkdtempSync(join(tmpdir(), 'syscode-nosolution-'))
  t.after(() => rmSync(base, { recursive: true, force: true }))
  const out = join(base, 'out')
  await assert.rejects(buildSolutions({ apiDir: api, slugs: ['paste-bin'], base, out }), /No solution for: paste-bin/)
  // and at one the canvas cannot hold: a size it would cut back without a word
  cpSync(join(problems, 'paste-bin'), join(base, 'paste-bin'), { recursive: true })
  const drawing = join(base, 'paste-bin/lld/calibration.yaml')
  writeFileSync(drawing, readFileSync(drawing, 'utf8').replace(/copies: \d+/g, 'copies: 999999'))
  const design = readFileSync(join(base, 'paste-bin/lld/solution.yaml'), 'utf8').match(/^design: *(\S+)/m)[1]
  rmSync(join(base, 'paste-bin/lld/designs/correct', design, 'drawing.yaml'), { force: true })
  await assert.rejects(buildSolutions({ apiDir: api, slugs: ['paste-bin'], base, out }), /paste-bin: this solution cannot be put on the canvas/)
})

// Why rendered for real: the answer must not be on the screen, or even downloaded, before the reader asks for it
test('the tab starts with the cover and shows nothing of the answer', async (t) => {
  const server = await createServer({ root, configFile: join(root, 'vite.config.js'), logLevel: 'silent', server: { middlewareMode: true, hmr: false, watch: null }, optimizeDeps: { noDiscovery: true } })
  t.after(() => server.close())
  const { Solution } = await server.ssrLoadModule('/src/problem/Solution.jsx')
  const html = renderToStaticMarkup(createElement(Solution, { problem: { slug: 'paste-bin' }, active: true }))
  assert.match(html, /<h2>One way to solve it<\/h2>.*Other designs pass too: the tests check the requirements, not this answer\..*<button[^>]*>Show solution<\/button>/)
  assert.ok(!html.includes((await getSolution('paste-bin')).title))
  // and the tab is wired to it, keyed so that another problem starts at its own cover
  const panel = readFileSync(join(root, 'src/problem/LeftPanel.jsx'), 'utf8')
  assert.match(panel, /sol: <Solution key=\{problem\.slug\}/)
})

// Why: LLD shows our code from a module apart from what HLD downloads. A helper file of no part is shown too, after the parts' own
test('every solution has its code files, asked for apart', async () => {
  for (const slug of slugs) {
    const { files, how } = await getSolutionCode(slug)
    // Why through stemFor: a file is called after the part's label on the canvas (lld-copied tests check the collisions and the code)
    const parts = (await getSolution(slug)).doc.nodes.filter((n) => n.label).map((n) => stemFor(n.label, n.component, []))
    assert.ok(files.length && how.length && files.every((f) => f.code), slug)
    const owned = files.map(({ name }) => parts.includes(name.replace(/\.\w+$/, '')))
    assert.ok(owned[0], `${slug}: ${files[0].name}`)
    assert.deepEqual(owned, [...owned].sort((a, b) => b - a), slug)
  }
  await assert.rejects(getSolutionCode('constructor'), { status: 404 })
})

// Why: an id can also be a word of the code or the text, and only the part must change its name
test('a renamed part is renamed where code and texts name it, and nowhere else', () => {
  const stems = new Map([['push', { stem: 'push_service' }], ['lb', { stem: 'lb' }]])
  assert.equal(renameParts('push = http("push")  # the push service, `push`, see push.yaml', stems), 'push = http("push_service")  # the push service, `push_service`, see push_service.yaml')
  assert.equal(renameParts('name: push\nrules: [{ forward_to: push }]  # a push', stems, true), 'name: push_service\nrules: [{ forward_to: push_service }]  # a push')
})
