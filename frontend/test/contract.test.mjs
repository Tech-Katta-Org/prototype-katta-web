// contract: boots the harness (the REAL API app on an in-memory MongoDB) and drives it through src/api.js only, so what the
// frontend sends and expects is proved against what the API really does. Run with: npm run test:contract
import test, { before, after } from 'node:test'
import assert from 'node:assert/strict'
import * as api from '../src/api.js'
import * as d from '../src/canvas/doc.js'
import { buildCatalog } from '../src/canvas/catalog.js'
import { DEV_ORIGIN, startHarness } from '../dev/harness.mjs'
import { hasApi, skipNoApi } from './helpers.mjs'

let harness
// one cookie jar per "browser", so two of them can be two devices of the same person
const makeBrowser = () => {
  const jar = new Map()
  return async (url, init = {}) => {
    const headers = { ...(init.headers || {}) }
    // a page on the dev origin sends its Origin on writes; the API refuses a write without it
    if (init.method && init.method !== 'GET') headers.Origin = DEV_ORIGIN
    if (jar.size) headers.Cookie = [...jar].map(([k, v]) => `${k}=${v}`).join('; ')
    const res = await fetch(url, { ...init, headers })
    for (const line of res.headers.getSetCookie()) {
      const [pair, ...attrs] = line.split(';')
      const [name, ...rest] = pair.split('=')
      const expired = attrs.some((a) => /^\s*(max-age=0|expires=thu, 01 jan 1970)/i.test(a))
      if (expired || rest.join('=') === '') jar.delete(name.trim())
      else jar.set(name.trim(), rest.join('='))
    }
    return res
  }
}
const asBrowser = (browser) => api.configure({ base: harness.url, fetch: browser, onUnauthorized: null })

before(async () => {
  if (hasApi) harness = await startHarness({ port: 0 })
})
after(async () => {
  if (harness) await harness.close()
})

const SLUG = 'order-status-updates'
const t = (name, fn) => test(name, { skip: skipNoApi }, fn)

t('site, problems, one problem with nav and links', async () => {
  asBrowser(makeBrowser())
  const site = await api.getSite()
  assert.equal(typeof site.name, 'string')
  assert.ok(Array.isArray(site.nav) && site.nav.every((n) => n.href.startsWith('/')))
  assert.ok(site.counts.problems.total >= 2 && site.counts.articles.total >= 1)

  const all = (await api.getProblems()).problems
  assert.deepEqual(all.map((p) => p.number), [...all.map((p) => p.number)].sort((a, b) => a - b))
  // the acceptance column: a count and a 0-100 figure (or null before any judged submission) on every row, from the API's counters
  assert.ok(all.every((p) => Number.isInteger(p.submissions) && (p.acceptance === null || (p.acceptance >= 0 && p.acceptance <= 100))))
  const easy = (await api.getProblems({ difficulty: 'easy' })).problems
  assert.ok(easy.every((p) => p.difficulty === 'easy'))
  await assert.rejects(api.getProblems({ difficulty: 'nope' }), (e) => e.status === 400 && /difficulty/.test(e.error))

  const first = await api.getProblem(SLUG)
  assert.ok(Number.isInteger(first.submissions) && (first.acceptance === null || typeof first.acceptance === 'number'))
  assert.equal(first.nav.prev, null)
  assert.ok(first.nav.next && first.nav.next.slug)
  assert.ok(first.links.articles.every((a) => a.slug && a.title && a.section))
  assert.ok(first.links.problems.every((p) => p.slug && typeof p.number === 'number'))
  assert.ok(first.problem.sections.every((s) => s.id && s.title && Array.isArray(s.blocks)))
  await assert.rejects(api.getProblem('missing'), (e) => e.status === 404 && e.error === 'Problem not found')
})

t('articles: list (grouped by section), section filter, one article in tech.katta.cc\'s format, unknown', async () => {
  asBrowser(makeBrowser())
  const res = await api.getArticles()
  const list = res.articles
  assert.ok(list.length >= 69, 'all of tech.katta.cc\'s articles')
  // the list is the header of each article, never the body, the answers or the practice data
  assert.ok(list.every((a) => a.section && a.slug && a.group && a.title && a.dek && !('body' in a) && !('practice' in a)))
  assert.equal(typeof res.problemLinks, 'object', 'the lab cards\' targets map to this site\'s problems')
  const concepts = (await api.getArticles({ section: 'concepts' })).articles
  assert.ok(concepts.length > 0 && concepts.every((a) => a.section === 'concepts'))
  await assert.rejects(api.getArticles({ section: 'nope' }), (e) => e.status === 400)
  // a free article is whole for everyone; a block is one of the types the renderer draws
  const { article } = await api.getArticle('networking-essentials')
  assert.ok(Array.isArray(article.body) && article.body.length > 0 && article.body.every((b) => b.t))
  assert.ok(article.body.some((b) => b.t === 'fig' && b.id && b.cap))
  assert.ok(!('practice' in article))
  await assert.rejects(api.getArticle('missing'), (e) => e.status === 404)
})

t('components feed the catalog, and a design can be built with doc.js and saved in the API shape', async () => {
  asBrowser(makeBrowser())
  const data = await api.getComponents()
  const catalog = buildCatalog(data)
  assert.ok(data.components.length > 100)
  assert.ok(catalog.propsOf('client').length > 0)
  assert.ok(catalog.propsOf('aws.elasticache').length > 0, 'a service resolves to its block settings')

  let doc = d.emptyDoc()
  doc = d.addNode(doc, 'client', [0, 0]).doc
  doc = d.addNode(doc, 'server', [8, 0]).doc
  doc = d.addNode(doc, 'sql-database', [16, 0]).doc
  doc = d.connect(doc, 'n1', 'n2').doc
  doc = d.connect(doc, 'n2', 'n3').doc
  const rps = catalog.propsOf('client').find((p) => p.key === 'rps')
  doc = d.setNodeProp(doc, 'n1', rps, 5000).doc
  const saved = d.toSaveable(doc, catalog)
  assert.deepEqual(saved.nodes.map((n) => n.id), ['n1', 'n2', 'n3'])
  assert.equal(saved.edges.length, 2)
})

t('signed out: personal routes answer 401 and /auth/me is null', async () => {
  asBrowser(makeBrowser())
  assert.equal(await api.getMe(), null)
  await assert.rejects(api.getProgress(), (e) => e.status === 401)
  await assert.rejects(api.getWorkspace(SLUG), (e) => e.status === 401)
})

t('dev sign-in, me, progress put/get/delete, sign-out', async () => {
  asBrowser(makeBrowser())
  const config = await api.getAuthConfig()
  assert.equal(config.enabled, true)
  assert.ok(config.clientId && config.termsVersion)
  await assert.rejects(api.signInWithGoogle('not-a-dev-token', config.termsVersion), (e) => e.status === 401)
  await assert.rejects(api.signInWithGoogle('dev:alice', 'wrong-version'), (e) => e.status === 400 && /terms/.test(e.error))
  const { user } = await api.signInWithGoogle('dev:alice', config.termsVersion)
  assert.equal(user.email, 'alice@example.com')
  assert.equal((await api.getMe()).id, user.id)

  assert.deepEqual(await api.getProblemProgress(SLUG), { status: null })
  const put = await api.putProblemStatus(SLUG, 'solved')
  assert.equal(put.status, 'solved')
  assert.equal((await api.getProblemProgress(SLUG)).status, 'solved')
  await api.putArticleRead((await api.getArticles()).articles[0].slug)
  const progress = await api.getProgress()
  assert.equal(progress.problems[SLUG].status, 'solved')
  assert.equal(Object.keys(progress.articles).length, 1)
  await assert.rejects(api.putProblemStatus(SLUG, 'bogus'), (e) => e.status === 400)
  await assert.rejects(api.putProblemStatus('missing', 'solved'), (e) => e.status === 404)
  assert.equal(await api.deleteProgress('problems', SLUG), null)
  assert.deepEqual(await api.getProblemProgress(SLUG), { status: null })

  await api.signOut()
  assert.equal(await api.getMe(), null)
})

t('workspace: canvas and answer saves, versions, a stale 409 with its body, keepalive, delete', async () => {
  asBrowser(makeBrowser())
  const catalog = buildCatalog(await api.getComponents())
  const { termsVersion } = await api.getAuthConfig()
  await api.signInWithGoogle('dev:bob', termsVersion)

  assert.deepEqual(await api.getWorkspace(SLUG), { workspace: null })
  let doc = d.addNode(d.emptyDoc(), 'client', [2, 3]).doc
  doc = d.addNode(doc, 'aws.elasticache', [10, 3]).doc
  doc = d.connect(doc, 'n1', 'n2').doc
  doc = d.setView(doc, { target: [1.005, 0, 2], dist: 25.555, yaw: 0, pitch: 90 }).doc
  const saveable = d.toSaveable(doc, catalog)

  const c1 = await api.putCanvas(SLUG, saveable, 0)
  assert.equal(c1.canvas.version, 1)
  // what comes back is the canonical copy: it fingerprints the same as what was sent, so the page sees no change
  assert.equal(d.fingerprint(d.normalise(c1.canvas.doc), catalog), d.fingerprint(doc, catalog))
  const a1 = await api.putAnswer(SLUG, 'my answer', 0)
  assert.deepEqual([a1.answer.text, a1.answer.version], ['my answer', 1])

  const ws = (await api.getWorkspace(SLUG)).workspace
  assert.equal(ws.canvas.version, 1)
  assert.equal(ws.answer.text, 'my answer')
  assert.equal(ws.canvas.doc.nodes.length, 2)

  // a second device saved first: this one's version is stale and the 409 carries the current copy
  await api.putAnswer(SLUG, 'theirs', 1)
  await assert.rejects(api.putAnswer(SLUG, 'mine', 1), (e) => {
    assert.equal(e.status, 409)
    assert.equal(e.error, 'version_conflict')
    assert.equal(e.body.workspace.answer.text, 'theirs')
    assert.equal(e.body.workspace.answer.version, 2)
    assert.equal(e.body.workspace.canvas.version, 1)
    return true
  })
  // "keep mine" resends on the server's version
  assert.equal((await api.putAnswer(SLUG, 'mine', 2)).answer.version, 3)
  // the keepalive flag is accepted by the request layer and the save works
  assert.equal((await api.putAnswer(SLUG, 'closing', 3, { keepalive: true })).answer.version, 4)

  // a refused canvas names its path
  await assert.rejects(api.putCanvas(SLUG, { ...saveable, nodes: [{ id: 'n1', component: 'nope', pos: [0, 0, 0] }] }, 1), (e) => e.status === 400 && /nodes\[0\]\.component/.test(e.error))

  assert.equal(await api.deleteWorkspace(SLUG), null)
  assert.deepEqual(await api.getWorkspace(SLUG), { workspace: null })
  await api.signOut()
})

t('two devices of one person: the second sees the first one\'s save', async () => {
  const first = makeBrowser()
  const { termsVersion } = await (asBrowser(first), api.getAuthConfig())
  await api.signInWithGoogle('dev:carol', termsVersion)
  await api.putAnswer(SLUG, 'from device one', 0)
  const second = makeBrowser()
  asBrowser(second)
  await api.signInWithGoogle('dev:carol', termsVersion)
  assert.equal((await api.getWorkspace(SLUG)).workspace.answer.text, 'from device one')
})

t('account deletion needs the phrase and then signs out', async () => {
  asBrowser(makeBrowser())
  const { termsVersion } = await api.getAuthConfig()
  await api.signInWithGoogle('dev:dave', termsVersion)
  await assert.rejects(api.deleteAccount('please'), (e) => e.status === 400)
  assert.equal(await api.deleteAccount('delete my account'), null)
  assert.equal(await api.getMe(), null)
})

// Intent: the profile page's two reads against the real API: the shapes the page draws, and that a signed-out caller is refused (so the page's redirect to sign-in is the right answer)
t('profile: activity and profile-stats for a new reader, bad input refused, signed out is 401', async () => {
  const browser = makeBrowser()
  asBrowser(browser)
  await assert.rejects(api.getActivity(), (e) => e.status === 401)
  await assert.rejects(api.getProfileStats(), (e) => e.status === 401)
  const { termsVersion } = await api.getAuthConfig()
  await api.signInWithGoogle('dev:erin', termsVersion)

  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone
  const a = await api.getActivity({ tz })
  assert.deepEqual(a.days, [])
  assert.deepEqual(a.totals, { submissions: 0, activeDays: 0, maxStreak: 0, currentStreak: 0 })
  assert.match(a.from, /^\d{4}-\d{2}-\d{2}$/)
  assert.ok(a.to >= a.from)
  const past = await api.getActivity({ year: '2024', tz: 'UTC' })
  assert.deepEqual([past.from, past.to], ['2024-01-01', '2024-12-31'])
  await assert.rejects(api.getActivity({ year: '1999' }), (e) => e.status === 400)
  await assert.rejects(api.getActivity({ tz: 'Mars/Phobos' }), (e) => e.status === 400)

  const stats = await api.getProfileStats()
  assert.equal(stats.user.name, 'erin')
  assert.equal(stats.solved.all.solved, 0)
  assert.ok(stats.solved.all.total >= 2)
  assert.deepEqual(stats.acceptance, { accepted: 0, submissions: 0, rate: null })
  assert.deepEqual(stats.recent, [])
})

// Intent: the Solution tab's one call against the real API: signed out is refused (so the tab's sign-in line is right), signed in it returns the design and the empty write-up slot, an unknown
// problem is a 404 (the tab says there is none yet), and what "Copy to Canvas" puts in the workspace is exactly what the workspace routes accept and give back
t('solution: 401 signed out, { canvas, files, writeup: null } signed in, 404 unknown, and it is saveable as the reader\'s own design', async () => {
  const browser = makeBrowser()
  asBrowser(browser)
  await assert.rejects(api.getSolution(SLUG), (e) => e.status === 401)
  const { termsVersion } = await api.getAuthConfig()
  await api.signInWithGoogle('dev:sol', termsVersion)

  const s = await api.getSolution(SLUG)
  assert.deepEqual(Object.keys(s), ['canvas', 'files', 'writeup'])
  assert.equal(s.writeup, null)
  assert.ok(s.canvas.nodes.length >= 5 && s.canvas.edges.length >= 5)
  assert.ok(Object.keys(s.files.files).length >= 2)
  await assert.rejects(api.getSolution('no-such-problem'), (e) => e.status === 404)

  // the editor's own reading of it (normalise) saves through the real workspace routes as it is, and the server gives back the same design: nothing is rewritten on the way
  const catalog = buildCatalog(await api.getComponents())
  const doc = d.normalise(s.canvas)
  const saved = await api.putCanvas(SLUG, d.toSaveable(doc, catalog), 0)
  assert.deepEqual(saved.canvas.doc.nodes, s.canvas.nodes)
  assert.deepEqual(saved.canvas.doc.edges, s.canvas.edges)
  const savedFiles = await api.putFiles(SLUG, s.files, 0)
  assert.deepEqual(savedFiles.files.doc, s.files)
})
