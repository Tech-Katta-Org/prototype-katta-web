// Why: remote.js must keep the seam's promises over real HTTP, and the rules of section "accounts" must hold without a browser
import test, { after } from 'node:test'
import assert from 'node:assert/strict'
import './alias.mjs'
import { watchOtherTabs } from '../src/account/tabs.js'
import { apiAddress, apiOf } from '../src/backend/address.js'
import { createAuth, wasSignedIn } from '../src/backend/auth.js'
import { createHttp } from '../src/backend/http.js'
import * as seam from '../src/backend/index.js'
import * as local from '../src/backend/local.js'
import { contract } from './contract.mjs'
import { fakeApi } from './fake-api.mjs'
import { fakeStorage, useStorage } from './fake-storage.mjs'

// Why dynamic: these import by the alias, which is registered only once the imports above have run
const { createEditor } = await import('../src/canvas/editor.js')
const { choose } = await import('../src/backend/choose.js')
const { createRemote } = await import('../src/backend/remote.js')
const { uploadWork } = await import('../src/backend/upload.js')

const ORIGIN = 'https://prototype.katta.cc'
let passes = true
const api = await fakeApi({
  origin: ORIGIN,
  judge: async () => ({
    result: { verdict: passes ? 'design_accepted' : 'design_error', verdictTitle: 'A verdict', testsVersion: 1, tests: [] },
    brief: { title: 'A verdict', ran: 2, ok: passes ? 2 : 1, failed: [] },
  }),
})
after(() => api.close())

// Why: Node's fetch keeps no cookies and sends no Origin, and a browser does both
const browser = (cookie) => (url, init) => fetch(url, { ...init, headers: { ...init.headers, cookie, origin: ORIGIN } })
const connect = (cookie) => createHttp({ base: api.url, fetch: browser(cookie) })
const storage = () => {
  const fake = fakeStorage()
  useStorage(() => fake)
  return fake
}
const person = (id, request = connect(api.signIn(id)), extra) => createRemote({ request, user: api.account(id).user, ...extra })
// Why no real delays: the wait for a Submit looks again after seconds
const FAST = { timers: { setTimer: (look) => setImmediate(look), clearTimer: clearImmediate } }
// contract.mjs's first drawing
const ONE = { parts: [{ id: 'n1', kind: 'client', caller: 'app' }], arrows: [] }
const doc = (n = 1) => ({ v: 1, nodes: Array.from({ length: n }, (_, i) => ({ id: `n${i + 1}`, component: 'client', pos: [0, 0, i] })), groups: [], edges: [] })

// Why a stand-in object: the contract takes one implementation, and each test starts with a new account and browser
let current
const remote = new Proxy({}, { get: (_, name) => (...args) => current[name](...args) })
contract('remote (fake API)', remote, () => {
  api.reset()
  storage()
  passes = true
  current = person('a', undefined, FAST)
}, {
  // the drawing that contract.mjs passes HLD with
  passLld: (slug) => current.submitLld(slug, { drawing: ONE, names: {}, files: {} }),
  damage: (slug, doc) => api.account('a').files.set(slug, { doc, version: 1, updatedAt: new Date().toISOString() }),
})

test('the address is https, or http on this computer, and nothing else', () => {
  assert.equal(apiAddress(undefined), '')
  assert.equal(apiAddress('https://api.example.com/'), 'https://api.example.com')
  assert.equal(apiAddress('http://localhost:3000'), 'http://localhost:3000')
  for (const bad of ['http://api.example.com', 'api.example.com', 'https://api.example.com/v1', 'https://u:p@example.com', 'ftp://localhost', 'https://example.com?a=1']) assert.throws(() => apiAddress(bad), /VITE_API_URL/, bad)
})

test('two people on one computer never see each other’s marks, notes or unsaved drawings', async () => {
  api.reset()
  const fake = storage()
  const [a, b] = [person('a'), person('b')]
  await a.setMark('paste-bin', true)
  await a.saveNote('paste-bin', 'mine')
  api.state().limited = { times: 1, seconds: 3 }
  await assert.rejects(a.saveCanvas('paste-bin', doc(), 0), { status: 429, retryAfter: 3 })
  assert.deepEqual([await b.getMarks(), await b.getNote('paste-bin'), (await b.getWorkspace('paste-bin')).doc], [[], '', null])
  assert.deepEqual([await local.getMarks(), await local.getNote('paste-bin')], [[], ''])
  assert.ok([...fake.data.keys()].every((key) => key.startsWith('syscode.v1.u.a.')))
  assert.ok(![...fake.data.values()].some((value) => /session-|@example/.test(value)), 'no token or account detail is stored')
})

const drawing = (slug, value) => ({ kind: 'drawing', slug, doc: value })
const note = (slug, text) => ({ kind: 'note', slug, text })
const slugs = (items) => items.map((item) => `${item.kind} ${item.slug}`)

// Why: the move must add what is missing and never replace what the account has
test('upload adds only what the account does not have, waits out a 429 and reports failures', async () => {
  api.reset()
  storage()
  const account = person('a')
  await account.putCanvas('paste-bin', doc(2), 0)
  await account.putNote('paste-bin', 'theirs')
  api.state().limited = { times: 1, seconds: 7 }
  const waits = []
  const out = await uploadWork({
    items: [
      drawing('paste-bin', doc(3)),
      drawing('url-shortener', doc(3)),
      drawing('ticket-booking', { v: 9 }),
      { kind: 'mark', slug: 'paste-bin' },
      { kind: 'mark', slug: 'no-such-problem' },
      note('paste-bin', 'mine'),
      note('url-shortener', 'x'.repeat(16_001)),
      note('ticket-booking', 'y'.repeat(16_000)),
    ],
    remote: account,
    sleep: async (seconds) => waits.push(seconds),
  })
  assert.deepEqual(slugs(out.added), ['drawing url-shortener', 'mark paste-bin', 'note ticket-booking'])
  assert.deepEqual(slugs(out.skipped), ['drawing paste-bin', 'note paste-bin'])
  assert.deepEqual(slugs(out.long), ['note url-shortener'])
  assert.deepEqual(slugs(out.failed), ['drawing ticket-booking', 'mark no-such-problem'])
  assert.deepEqual(waits, [7])
  assert.equal((await account.getWorkspace('paste-bin')).doc.nodes.length, 2)
  assert.equal(await account.getNote('paste-bin'), 'theirs')
  assert.deepEqual(await account.getMarks(), ['paste-bin'])
})

const code = (slug, canvas, files = { 'lld/n2/a.py': 'mine' }) => ({ kind: 'code', slug, doc: { language: 'python', files, notes: {} }, canvas })

// Why: files belong to the parts of a drawing, and code in the account is never replaced
test('upload adds code only beside the same drawing and never over the account’s code', async () => {
  api.reset()
  storage()
  const account = person('a')
  await account.putCanvas('paste-bin', doc(2), 0)
  await account.putCanvas('url-shortener', doc(2), 0)
  await account.putCanvas('ticket-booking', doc(2), 0)
  await account.putFiles('ticket-booking', code('x', null, { 'lld/n2/a.py': 'theirs' }).doc, 0)
  const items = [
    // another drawing in the account
    code('paste-bin', doc(3)),
    // the same drawing, keys in another order
    code('url-shortener', Object.fromEntries(Object.entries(doc(2)).reverse())),
    code('ticket-booking', doc(2)),
    // Why listed before its drawing: the upload itself must take drawings first
    code('rate-limiter', doc(2)),
    drawing('rate-limiter', doc(2)),
    code('news-feed', doc(2), { 'lld/n2/a.py': 'x'.repeat(21_000) }),
    drawing('news-feed', doc(2)),
  ]
  const out = await uploadWork({ items, remote: account })
  assert.deepEqual(slugs(out.added), ['drawing rate-limiter', 'drawing news-feed', 'code url-shortener', 'code rate-limiter'])
  assert.deepEqual(slugs(out.kept), ['code paste-bin'])
  assert.deepEqual(slugs(out.skipped), ['code ticket-booking'])
  assert.deepEqual(slugs(out.long), ['code news-feed'])
  assert.equal((await account.getFiles('url-shortener')).doc.files['lld/n2/a.py'], 'mine')
  assert.equal((await account.getFiles('ticket-booking')).doc.files['lld/n2/a.py'], 'theirs')
  assert.equal((await account.getFiles('paste-bin')).doc, null)
})

// Why: "Try again" takes only the failed items, so code whose drawing failed must be one of them
test('upload: code of a drawing that failed is failed with it, and goes on the second try', async () => {
  api.reset()
  storage()
  const account = person('a')
  let broken = true
  const flaky = { ...account, putCanvas: (...args) => (broken ? Promise.reject(Object.assign(new Error(), { status: 503 })) : account.putCanvas(...args)) }
  const first = await uploadWork({ items: [drawing('paste-bin', doc(2)), code('paste-bin', doc(2))], remote: flaky })
  assert.deepEqual(slugs(first.failed), ['drawing paste-bin', 'code paste-bin'])
  broken = false
  const second = await uploadWork({ items: first.failed, remote: flaky })
  assert.deepEqual(slugs(second.added), ['drawing paste-bin', 'code paste-bin'])
})

// Why: the server may write a drawing down a little differently, and code whose drawing this very upload added must not be called foreign
test('upload: code that failed after its drawing was added still belongs to that drawing on the second try', async () => {
  api.reset()
  storage()
  const account = person('a')
  let broken = true
  const flaky = {
    ...account,
    putFiles: (...args) => (broken ? Promise.reject(Object.assign(new Error(), { status: 503 })) : account.putFiles(...args)),
    serverHalves: async (slug) => {
      const halves = await account.serverHalves(slug)
      return { ...halves, canvas: { ...halves.canvas, doc: halves.canvas.doc && { ...halves.canvas.doc, added: 'by the server' } } }
    },
  }
  const first = await uploadWork({ items: [drawing('paste-bin', doc(2)), code('paste-bin', doc(2))], remote: flaky })
  assert.deepEqual([slugs(first.added), slugs(first.failed)], [['drawing paste-bin'], ['code paste-bin']])
  broken = false
  const second = await uploadWork({ items: first.failed, before: first.added, remote: flaky })
  assert.deepEqual(slugs(second.added), ['code paste-bin'])
})

test('the work to move includes code that holds something, after the drawings', async () => {
  storage()
  await local.saveFiles('paste-bin', { language: 'python', files: {}, notes: {} }, 0)
  await local.saveFiles('url-shortener', code('x', null).doc, 0)
  await local.saveCanvas('url-shortener', { ...doc(), nodes: [{ id: 'n2', component: 'server', pos: [0, 0, 0] }] }, 0)
  await local.setMark('paste-bin', true)
  const work = local.listWork()
  assert.deepEqual(slugs(work), ['drawing url-shortener', 'code url-shortener', 'mark paste-bin'])
  assert.equal(work[1].canvas.nodes[0].id, 'n2')
})

// Why: a failed save must leave the code here, and it goes to the account when it can
test('code that did not arrive is kept and offered again as unsaved', async () => {
  api.reset()
  storage()
  const account = person('a')
  const first = code('x', null).doc
  await account.saveFiles('paste-bin', first, 0)
  assert.equal((await account.getFiles('paste-bin')).unsaved, undefined)
  api.state().down = 503
  const second = { ...first, files: { 'lld/n2/a.py': 'newer' } }
  await assert.rejects(account.saveFiles('paste-bin', second, 1), { status: 503 })
  api.state().down = null
  const kept = await person('a').getFiles('paste-bin')
  assert.deepEqual([kept.unsaved, kept.version, kept.doc], [true, 1, second])
  // Why: a save made elsewhere then gives the choice, not a silent overwrite
  await account.putFiles('paste-bin', { ...first, files: {} }, 1)
  await assert.rejects(account.saveFiles('paste-bin', kept.doc, kept.version), (error) => error.status === 409 && error.body.version === 2)
  account.dropUnsavedFiles('paste-bin')
  assert.deepEqual((await account.getFiles('paste-bin')).doc.files, {})
  // Why: the server stores paths sorted and drops empty notes, which is not an unsaved change
  account.keepUnsavedFiles('paste-bin', { language: 'python', files: {}, notes: { n2: '' } }, 2)
  assert.equal((await account.getFiles('paste-bin')).unsaved, undefined)
})

// Why: the server confirms the older text, and that must not remove the newer copy
test('an edit during a save of code stays in the browser', async () => {
  storage()
  let finish
  const [first, second] = [code('x', null).doc, code('x', null, { 'lld/n2/a.py': 'newer' }).doc]
  const remote = createRemote({ request: () => new Promise((done) => (finish = done)), user: { id: 'coder' } })
  const saving = remote.saveFiles('paste-bin', first, 0)
  remote.keepUnsavedFiles('paste-bin', second, 0)
  finish({ files: { doc: first, version: 1, updatedAt: null } })
  assert.equal((await saving).version, 1)
  const back = createRemote({ request: async () => ({ workspace: { files: { doc: first, version: 1, updatedAt: null } } }), user: { id: 'coder' } })
  // Why the new version: with the old one the reader's own save would come back to them as a conflict
  const reopened = await back.getFiles('paste-bin')
  assert.deepEqual(reopened.doc, second)
  assert.equal(reopened.version, 1)
})

// Why: the same promise for drawings, which are saved the same way
test('a drawing edited during its save is kept under the version that save got', async () => {
  storage()
  let finish
  const remote = createRemote({ request: () => new Promise((done) => (finish = done)), user: { id: 'coder' } })
  const saving = remote.saveCanvas('paste-bin', doc(1), 0)
  remote.keepUnsaved('paste-bin', doc(2), 0)
  finish({ canvas: { doc: doc(1), version: 1, updatedAt: null } })
  await saving
  const back = createRemote({ request: async () => ({ workspace: { canvas: { doc: doc(1), version: 1, updatedAt: null } } }), user: { id: 'coder' } })
  const { doc: kept, version } = await back.getWorkspace('paste-bin')
  assert.deepEqual(kept, doc(2))
  assert.equal(version, 1)
})

// Why: what the server would refuse must stay here whole and be said in words
test('code over the server’s limits is kept in the browser, not sent, and said so', async () => {
  api.reset()
  storage()
  const account = person('a')
  const big = code('x', null, { 'lld/n2/a.py': 'x'.repeat(20 * 1024 + 1) }).doc
  await assert.rejects(account.saveFiles('paste-bin', big, 0), { status: 400, error: /over 20 KB/ })
  assert.equal(api.state().requests.length, 0)
  const back = await person('a').getFiles('paste-bin')
  assert.deepEqual([back.unsaved, back.doc], [true, big])
})

// Why: the offer must appear for a browser that has only bookmarks or notes
test('the work to move includes bookmarks and notes, but no blank note', async () => {
  storage()
  await local.setMark('paste-bin', true)
  await local.saveNote('paste-bin', 'n')
  await local.saveNote('url-shortener', '  ')
  assert.deepEqual(slugs(local.listWork()), ['mark paste-bin', 'note paste-bin'])
})

// Why: a slow first request must not let the older text land last
test('two saves of one note arrive in the order they were made', async () => {
  api.reset()
  storage()
  const send = browser(api.signIn('a'))
  let delay = 50
  const request = createHttp({
    base: api.url,
    fetch: async (url, init) => {
      const wait = delay
      delay = 0
      await new Promise((done) => setTimeout(done, wait))
      return send(url, init)
    },
  })
  const account = person('a', request)
  await Promise.all([account.saveNote('paste-bin', 'old'), account.saveNote('paste-bin', 'new')])
  assert.equal(api.account('a').notes.get('paste-bin').text, 'new')
})

// Why: the API's limit is exact, and the words over it must not be lost or cut
test('16,000 characters are saved; 16,001 are kept in the browser, not sent, and said so', async () => {
  api.reset()
  storage()
  const account = person('a')
  await account.saveNote('paste-bin', 'a'.repeat(16_000))
  const sent = api.state().requests.length
  const long = 'b'.repeat(16_001)
  await assert.rejects(account.saveNote('paste-bin', long), { status: 400, error: /16,000 characters\. This one has 16,001\./ })
  assert.equal(api.state().requests.length, sent)
  const again = person('a')
  assert.equal(await again.getNote('paste-bin'), long)
  assert.equal(again.noteState('paste-bin'), 'send')
})

// Why: a kept copy is sent later only if the account has not changed since, else an older text would replace a newer one
test('a note that did not arrive is sent later, or held when the account has moved on', async () => {
  api.reset()
  storage()
  const account = person('a')
  await account.saveNote('paste-bin', 'first')
  api.state().down = 503
  await assert.rejects(account.saveNote('paste-bin', 'second'), { status: 503 })
  api.state().down = null
  const again = person('a')
  assert.equal(await again.getNote('paste-bin'), 'second')
  assert.equal(again.noteState('paste-bin'), 'send')
  api.account('a').notes.set('paste-bin', { text: 'other device', updatedAt: new Date(Date.now() + 1000).toISOString() })
  assert.equal(await again.getNote('paste-bin'), 'second')
  assert.deepEqual(again.noteState('paste-bin'), { account: 'other device' })
})

// Why: coming back while an older save is under way must not show that older text over a kept long one
test('a long text is shown again while an older save is under way', async () => {
  api.reset()
  storage()
  const account = person('a')
  const first = account.saveNote('paste-bin', 'short')
  const long = 'c'.repeat(16_001)
  await assert.rejects(account.saveNote('paste-bin', long), { status: 400 })
  assert.equal(await account.getNote('paste-bin'), long)
  assert.equal(account.noteState('paste-bin'), 'send')
  await first
})

// Why: both choices for a held note must end with one text, and nothing is sent before one is made
test('a held note: the account’s is taken, or this browser’s is sent', async () => {
  const hold = async () => {
    api.reset()
    storage()
    const account = person('a')
    api.state().down = 503
    await assert.rejects(account.saveNote('paste-bin', 'mine'), { status: 503 })
    api.state().down = null
    api.account('a').notes.set('paste-bin', { text: 'theirs', updatedAt: new Date().toISOString() })
    assert.equal(await account.getNote('paste-bin'), 'mine')
    assert.ok(!api.state().requests.slice(1).some((r) => r.startsWith('PUT')))
    return account
  }
  const takes = await hold()
  takes.dropNote('paste-bin')
  assert.equal(await takes.getNote('paste-bin'), 'theirs')
  const keeps = await hold()
  await keeps.saveNote('paste-bin', 'mine')
  assert.equal(api.account('a').notes.get('paste-bin').text, 'mine')
  assert.equal(await keeps.getNote('paste-bin'), 'mine')
  assert.equal(keeps.noteState('paste-bin'), null)
})

// Why rendered through Vite: the read-only box and the two buttons are what stops a key from sending the old text
test('the notes box is read-only and offers both choices while a note is held', async (t) => {
  const { createServer } = await import('vite')
  const vite = await createServer({ configFile: false, root: new URL('..', import.meta.url).pathname, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true }, server: { middlewareMode: true, ws: false, watch: null } })
  t.after(() => vite.close())
  const { use } = await vite.ssrLoadModule('/src/backend/index.js')
  const { Editor } = await vite.ssrLoadModule('/src/problem/Notes.jsx')
  const { createElement } = await import('react')
  const { renderToStaticMarkup } = await import('react-dom/server')
  const render = (state) => {
    use({ noteState: () => state })
    return renderToStaticMarkup(createElement(Editor, { slug: 'paste-bin', saved: 'mine' }))
  }
  const held = render({ account: 'theirs' })
  assert.equal(held.match(/readOnly=""/gi).length, 2)
  for (const words of ['theirs', 'mine', 'Use the account’s note', 'Keep this one']) assert.ok(held.includes(words), words)
  assert.ok(!/readonly|Keep this one/i.test(render(null)))
})

// Why: the stand-in must refuse what the API refuses, or a wrong request would pass here
test('the fake API answers 400 to bad JSON and 404 to an unknown problem', async () => {
  api.reset()
  const cookie = api.signIn('a')
  const status = async (method, path, body) => (await browser(cookie)(api.url + path, { method, headers: { 'content-type': 'application/json' }, body })).status
  assert.equal(await status('PUT', '/v1/me/notes/paste-bin', '{'), 400)
  assert.equal(await status('GET', '/v1/me/problems/nope/workspace'), 404)
  assert.equal(await status('PUT', '/v1/me/problems/nope/workspace/canvas', '{}'), 404)
  assert.equal(await status('POST', '/v1/me/problems/nope/hld/submissions', '{}'), 404)
  // as the API: a well-shaped name can always be unmarked
  assert.equal(await status('DELETE', '/v1/me/marks/Nope_'), 404)
  assert.equal(await status('DELETE', '/v1/me/marks/gone-problem'), 204)
})

// Why: only a browser that may hold a signed-in person's session is stopped when the API is down
test('with the API down a visitor goes on; a signed-in browser gets the error; sign-out forgets', async () => {
  api.reset()
  storage()
  const unreachable = () => createHttp({ base: 'http://localhost:1' })
  assert.equal((await choose(unreachable())).remote, null)
  api.state().down = 503
  assert.equal((await choose(connect(''))).user, null)
  api.state().down = null

  const cookie = api.signIn('a')
  await choose(connect(cookie))
  assert.equal(wasSignedIn(), true)
  await assert.rejects(choose(unreachable()), { status: 0 })
  await createAuth(connect(cookie)).signOut()
  assert.equal(wasSignedIn(), false)
  assert.equal((await choose(unreachable())).user, null)

  // signed in by the dialog, then found signed out by a check
  const auth = createAuth(connect(''))
  await auth.signIn('good-a', (await auth.config()).termsVersion)
  assert.equal(wasSignedIn(), true)
  assert.equal(await auth.me(), null)
  assert.equal(wasSignedIn(), false)
  // the seam goes back to the browser for the tests below
  seam.use(local)
})

// Why: a server that accepts and never answers must not hold the first screen
test('a hanging API is given up on after the limit', async () => {
  api.reset()
  const fake = storage()
  api.state().down = 'hang'
  assert.equal((await choose(connect(''), { limit: 50 })).user, null)
  fake.setItem('syscode.v1.signedin', '1')
  await assert.rejects(choose(connect(''), { limit: 50 }), { status: 0 })
})

// Why the editor too: the promise is about what the person sees, a save and then a conflict choice
test('a 401 while saving keeps the drawing; after sign-in it is saved, or conflicts with a newer one', async () => {
  api.reset()
  storage()
  const request = connect(api.signIn('a'))
  let ended = 0
  request.onEnd(() => ended++)
  const account = person('a', request)
  api.endSessions()
  await assert.rejects(account.saveCanvas('paste-bin', doc(2), 0), { status: 401 })
  const sent = api.state().requests.length
  await assert.rejects(account.saveCanvas('paste-bin', doc(3), 0), { status: 401 })
  assert.deepEqual([ended, api.state().requests.length], [1, sent], 'nothing personal is sent after the session ends')

  const again = person('a')
  const kept = await again.getWorkspace('paste-bin')
  assert.deepEqual([kept.unsaved, kept.version, kept.doc.nodes.length], [true, 0, 3])
  await again.putCanvas('paste-bin', doc(4), 0)
  const workspace = await again.getWorkspace('paste-bin')
  const catalog = (await import('../src/canvas/catalog.js')).catalog
  const editor = createEditor({ workspace, catalog, callers: [{ id: 'app' }], save: (c, v) => again.saveCanvas('paste-bin', c, v), discard: () => again.dropUnsaved('paste-bin'), timers: { setTimeout: () => 1, clearTimeout: () => {} } })
  assert.equal(editor.getState().status, 'unsaved')
  await editor.flush()
  assert.equal(editor.getState().status, 'conflict')
  editor.takeTheirs()
  assert.equal((await again.getWorkspace('paste-bin')).unsaved, undefined)
})

// Why last: it swaps the seam's source for the rest of this process
test('signed out stays on the browser, also when the API is down; signed in uses the API', async () => {
  api.reset()
  storage()
  assert.equal((await choose(connect(''))).user, null)
  assert.equal(seam.getMarks, local.getMarks)
  assert.ok(seam.exportProgress)
  await choose(createHttp({ base: 'http://localhost:1' }))
  assert.equal(seam.getMarks, local.getMarks)
  await choose(connect(api.signIn('a')))
  assert.equal((await seam.getUser()).id, 'a')
  assert.deepEqual([seam.HIDDEN_TESTS, seam.exportProgress, seam.importProgress], [true, undefined, undefined])
  assert.ok(seam.submitLld && seam.resumeLld)
  assert.ok(seam.saveFiles && seam.keepUnsavedFiles && seam.dropUnsavedFiles)
})

test('every sign-in answer is a status the dialog has words for', async () => {
  api.reset()
  const auth = createAuth(connect(''))
  const { termsVersion } = await auth.config()
  await assert.rejects(auth.signIn('good-a', 'old'), (e) => e.status === 400 && e.body.error === 'terms_required')
  await assert.rejects(auth.signIn('bad', termsVersion), { status: 401 })
  assert.equal((await auth.signIn('good-a', termsVersion)).user.id, 'a')
})

// Why: tabs share one cookie, so a tab left open must not save one person's drawing into another person's account
test('a tab stops when another tab signs in as somebody else or signs out', () => {
  const run = (mine, other) => {
    let ended = false
    const sent = []
    const channel = watchOtherTabs(mine, () => (ended = true), { postMessage: (id) => sent.push(id) })
    channel.onmessage({ data: other })
    assert.deepEqual(sent, [mine])
    return ended
  }
  assert.equal(run('a', 'b'), true)
  assert.equal(run('a', null), true)
  assert.equal(run('a', 'a'), false)
  assert.equal(run(null, 'b'), false)
})

// Why: over a network a save takes time, and a page closed during it, or with a conflict open, must not lose the newest edits
test('edits made during a save or a conflict are kept in the browser', async () => {
  const { catalog } = await import('../src/canvas/catalog.js')
  const kept = []
  let answer
  const editor = createEditor({
    workspace: { doc: null, version: 0 },
    catalog,
    callers: [{ id: 'app' }],
    save: () => new Promise((resolve, reject) => (answer = { resolve, reject })),
    keep: (canvas, version) => kept.push({ canvas, version }),
    timers: { setTimeout: () => 1, clearTimeout: () => {} },
  })
  const add = (x) => editor.commit((doc) => ({ doc: { ...doc, nodes: [...doc.nodes, { ...doc.nodes[0], id: `extra${x}`, x }] } }))
  add(3)
  const saving = editor.flush()
  assert.equal(kept.length, 0)
  add(6)
  editor.flush()
  assert.equal(kept.length, 1)
  answer.reject(Object.assign(new Error(), { status: 409, body: { doc: null, version: 5 } }))
  await saving
  add(9)
  editor.flush()
  assert.equal(kept.length, 2)
  assert.ok(kept[1].canvas.nodes.length > kept[0].canvas.nodes.length)
})

// Why: the server confirms the older drawing, and that must not remove the newer copy
test('a finished save drops only the copy it saved', async () => {
  let finish
  const request = Object.assign(async (method) => (method === 'PUT' ? new Promise((done) => (finish = done)) : {}), {})
  const remote = createRemote({ request, user: { id: 'keeper' } })
  const [first, second] = [{ nodes: [1] }, { nodes: [1, 2] }]
  const saving = remote.saveCanvas('paste-bin', first, 0)
  remote.keepUnsaved('paste-bin', second, 0)
  finish({ canvas: { doc: first, version: 1 } })
  await saving
  const back = createRemote({ request: async () => ({ workspace: { canvas: { doc: first, version: 1 } } }), user: { id: 'keeper' } })
  assert.deepEqual((await back.getWorkspace('paste-bin')).doc, second)
  const again = createRemote({ request: async () => ({ canvas: { doc: second, version: 2 } }), user: { id: 'keeper' } })
  await again.saveCanvas('paste-bin', second, 1)
  assert.equal((await back.getWorkspace('paste-bin')).unsaved, undefined)
})

// Why: the live build is always given an API address, so the switch in src/flags.js alone must decide whether Google is on the site
test('the sign-in switch decides whether a build gets the API address', () => {
  assert.equal(apiOf(false, 'https://api.example.com'), '')
  assert.equal(apiOf(true, 'https://api.example.com'), 'https://api.example.com')
})
