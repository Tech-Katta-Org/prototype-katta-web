// Why: inside a contest the workspace must keep its work apart, open LLD only for this run's HLD, send to the contest's routes, say the refusals in
// words and lead to no solution
import './jsx.mjs'
import './alias.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { fakeStorage, useStorage } from './fake-storage.mjs'

let storage = fakeStorage()
useStorage(() => storage)
globalThis.location ??= new URL('https://prototype.katta.cc/p/syscode/')

const { BackendError } = await import('../src/backend/error.js')
const { createGaps } = await import('../src/backend/gaps.js')
const { judgeUrls } = await import('../src/backend/lld-submit.js')
const { createDrafts, KEEP_MS, leftRun } = await import('../src/contest/drafts.js')
const { contestSource, REFUSALS } = await import('../src/contest/source.js')
const { contestApi } = await import('../src/contest/api.js')
const { holdRun, newerRun, PENDING_MS, planContest, runOf, runPhase } = await import('../src/contest/clock.js')
const { startRefusal } = await import('../src/contest/words.js')
const { createJudging } = await import('../src/judge/judging.js')
const { failureOf } = await import('../src/judge/messages.js')
const { failureText } = await import('../src/code/results/words.js')
const { LeftPanel } = await import('../src/problem/LeftPanel.jsx')
const { startLocked, startRun } = await import('../src/contest/start.js')
const { ContestProblems } = await import('../src/contest/ContestProblems.jsx')
const { Rules } = await import('../src/contest/Rules.jsx')

const END = '2027-01-01T12:00:00.000Z'
const drawing = { parts: [{ id: 'n1', kind: 'client', caller: 'app' }], arrows: [] }
const refused = (status, error) => new BackendError({ status, error: 'x', body: { error } })
const pass = { submission: { id: 's1', passed: true }, result: { verdict: 'design_accepted' } }
// Why fresh each time: one test's keys must not answer the next
const fresh = (initial) => (storage = fakeStorage(initial))
const drafts = ({ userId = 'u1', ...extra } = {}) => createDrafts({ gaps: createGaps(userId), contest: 'weekly-1', run: 'live', end: END, now: () => Date.parse(END), ...extra })
const keysOf = () => [...storage.data.keys()]

// a server whose answer per "METHOD path" is given; it records what was sent
function server(answers = {}) {
  const sent = []
  const request = async (method, path, options) => {
    sent.push([`${method} ${path}`, options?.body])
    const answer = answers[`${method} ${path}`]
    const value = typeof answer === 'function' ? answer() : answer
    if (value instanceof Error) throw value
    return value ?? null
  }
  return { request, sent }
}
const source = (api, extra) => contestSource({ request: api.request, userId: 'u1', contest: 'weekly-1', run: 'live', end: END, solved: () => false, ...extra })
const AT = '/v1/contests/weekly-1/problems/url-shortener'
const MINE = '/v1/me/problems/url-shortener'

// Intent: a contest starts with an empty canvas and no code, and never touches the reader's own
test('contest drafts start empty and are apart from the normal work, per run and per user', async () => {
  fresh({ 'syscode.v1.u.u1.pending.url-shortener': '{"doc":{"nodes":[1]},"version":4}' })
  const live = drafts()
  assert.deepEqual(await live.getWorkspace('url-shortener'), { doc: null, version: 0, updatedAt: null })
  assert.deepEqual(await live.getFiles('url-shortener'), { doc: null, version: 0, updatedAt: null })
  await live.saveCanvas('url-shortener', { nodes: [] }, 0)
  await live.saveFiles('url-shortener', { files: { 'a.py': 'x' }, notes: {} }, 0)
  assert.equal((await live.getWorkspace('url-shortener')).version, 1)
  assert.equal((await live.getFiles('url-shortener')).doc.files['a.py'], 'x')
  for (const other of [drafts({ run: '2027-01-02T10:00:00.000Z' }), drafts({ userId: 'u2' }), drafts({ contest: 'weekly-2' })]) {
    assert.equal((await other.getWorkspace('url-shortener')).version, 0)
  }
  assert.ok(storage.data.has('syscode.v1.u.u1.pending.url-shortener'))
  assert.equal(keysOf().filter((key) => key.includes('design.') && !key.includes('.contest.')).length, 0)
})

// Why: the editors offer "load it" or "keep mine" on a 409 and say a full storage on a 507, as for any drawing
test('a stale version is a 409 with the newer copy, a full storage a 507', async () => {
  fresh()
  const live = drafts()
  // Why not awaited first: a closing page needs the write in the same tick as the call
  const saving = live.saveCanvas('url-shortener', { nodes: [1] }, 0)
  assert.equal(keysOf().length, 1)
  await saving
  await assert.rejects(live.saveCanvas('url-shortener', {}, 0), (e) => e.status === 409 && e.body.version === 1)
  await live.saveFiles('url-shortener', { files: { 'a.py': 'x' }, notes: {} }, 0)
  await assert.rejects(live.saveFiles('url-shortener', {}, 0), (e) => e.status === 409 && e.body.doc.files['a.py'] === 'x')
  storage.setItem = () => {
    throw new Error('full')
  }
  await assert.rejects(live.saveCanvas('url-shortener', {}, 1), { status: 507 })
  await assert.rejects(live.saveFiles('url-shortener', {}, 1), { status: 507 })
})

// Intent: old contest drafts do not fill the shared storage, and another person's are never removed
test('opening a workspace removes this user\'s drafts of runs that ended over 7 days ago', async () => {
  const record = (end) => JSON.stringify({ doc: {}, version: 1, end })
  const old = new Date(Date.parse(END) - KEEP_MS - 1).toISOString()
  const recent = new Date(Date.parse(END) - KEEP_MS + 60_000).toISOString()
  fresh({ 'syscode.v1.u.u1.contest.a.live.p.design': record(old), 'syscode.v1.u.u1.contest.b.live.p.files': record(recent), 'syscode.v1.u.u2.contest.a.live.p.design': record(old) })
  drafts()
  assert.deepEqual(keysOf().sort(), ['syscode.v1.u.u1.contest.b.live.p.files', 'syscode.v1.u.u2.contest.a.live.p.design'])
})

// Why: they exist only in this browser, so signing out must count them and be able to remove them, and the waiting jobs must go too
test('signing out counts contest drafts and removes them', async () => {
  fresh()
  await drafts().saveCanvas('url-shortener', {}, 0)
  await drafts().saveFiles('url-shortener', {}, 0)
  const gaps = createGaps('u1')
  gaps.keepSubmit('weekly-1.live.url-shortener', { id: 'j', at: 0 })
  assert.deepEqual(gaps.unconfirmed(), { drawings: 1, code: 1, notes: 0 })
  gaps.dropSubmits()
  gaps.removeUnconfirmed()
  assert.deepEqual(keysOf(), [])
})

// Intent: LLD opens only after the HLD of this run; an older pass opens the normal gate, but the contest would refuse the Submit
test('the gate stays closed until the HLD is solved in this run', async () => {
  fresh()
  const api = server({ [`POST ${MINE}/lld/gate`]: { open: true }, [`POST ${AT}/hld`]: pass })
  const work = source(api)
  assert.deepEqual(await work.askLldGate('url-shortener', drawing), { open: false, reason: 'no_record' })
  assert.equal(api.sent.length, 0)
  await work.submitHld('url-shortener', drawing)
  assert.equal(work.hldSolved(), true)
  assert.deepEqual(await work.askLldGate('url-shortener', drawing), { open: true })
  assert.deepEqual(api.sent, [[`POST ${AT}/hld`, { design: drawing }], [`POST ${MINE}/lld/gate`, { drawing }]])
  // the server's word opens it too, and its own gate still has the last one
  const listed = source(server({ [`POST ${MINE}/lld/gate`]: { open: false, reason: 'design_changed' } }), { solved: () => true })
  assert.deepEqual(await listed.askLldGate('url-shortener', drawing), { open: false, reason: 'design_changed' })
})

// Intent: the workspace in a contest has no way to a solution, a browser check or anything kept of earlier work
test('the contest source has no solutions, notes, submissions or browser check', () => {
  fresh()
  const work = source(server())
  for (const name of ['recheckHld', 'keepUnsaved', 'keepUnsavedFiles', 'dropUnsaved', 'listSubmissions', 'getSubmitted', 'getNote', 'saveNote', 'listLldSubmissions']) assert.equal(work[name], undefined, name)
  assert.equal(work.HIDDEN_TESTS, true)
})

// Why: these addresses are the API's contract (docs/API-DESIGN.md 3.8)
test('LLD is sent and read on the contest routes, and `latest` stays the judge\'s own', async () => {
  fresh()
  const api = server({
    'GET /health': {},
    [`GET ${MINE}/lld/submissions/latest`]: { submission: null },
    [`POST ${AT}/lld`]: { submission: { id: 'j1', status: 'queued' } },
    [`GET ${AT}/lld/j1`]: { submission: { id: 'j1', status: 'done' }, result: { verdict: 'Accepted' } },
  })
  const answer = await source(api, { timers: { setTimer: (look) => setImmediate(look), clearTimer: clearImmediate } }).submitLld('url-shortener', { drawing }, { sent: null })
  assert.equal(answer.result.verdict, 'Accepted')
  assert.deepEqual(api.sent.map(([line]) => line), [`POST ${AT}/lld`, `GET ${AT}/lld/j1`])
  assert.deepEqual(keysOf(), [])
  // and the normal page's addresses are what they were
  const usual = judgeUrls((slug) => `/v1/me/problems/${slug}`)
  assert.deepEqual([usual.post('p'), usual.read('p', 'j'), usual.latest('p')], ['/v1/me/problems/p/lld/submissions', '/v1/me/problems/p/lld/submissions/j', '/v1/me/problems/p/lld/submissions/latest'])
  const asked = []
  contestApi((...args) => asked.push(args)).virtual('weekly-1', 'Private run')
  assert.deepEqual(asked, [['POST', '/v1/contests/weekly-1/virtual', { body: { name: 'Private run' } }]])
})

// Intent: a reload during judging shows that job, and only in the run that sent it
test('a pending LLD Submit is found again after a reload, under its contest and run', async () => {
  fresh()
  const api = server({
    'GET /health': {},
    [`POST ${AT}/lld`]: { submission: { id: 'j1', status: 'queued' } },
    [`GET ${AT}/lld/j1`]: { submission: { id: 'j1', status: 'done' }, result: { verdict: 'Accepted' } },
    [`GET ${MINE}/lld/submissions/latest`]: { submission: { id: 'other', status: 'queued' } },
  })
  const held = { setTimer: () => 0, clearTimer: () => {} }
  const gone = new AbortController()
  const none = server({ 'GET /health': {}, [`POST ${AT}/lld`]: { submission: { id: 'j1', status: 'queued' } } })
  const first = source(none, { timers: held }).submitLld('url-shortener', { drawing }, { sent: null, signal: gone.signal })
  while (!keysOf().some((key) => storage.getItem(key).includes('"j1"'))) await new Promise((done) => setImmediate(done))
  gone.abort()
  await assert.rejects(first)
  assert.deepEqual(keysOf(), ['syscode.v1.u.u1.pendingSubmit.weekly-1.live.url-shortener'])
  const fast = { setTimer: (look) => setImmediate(look), clearTimer: clearImmediate }
  // another run finds nothing and asks nothing: a job of outside must not pass for its own
  assert.equal(await source(api, { run: 'later', timers: fast }).resumeLld('url-shortener'), null)
  assert.equal(api.sent.length, 0)
  const again = await source(api, { timers: fast }).resumeLld('url-shortener')
  assert.equal(again.result.verdict, 'Accepted')
  assert.deepEqual(api.sent.map(([line]) => line), [`GET ${AT}/lld/j1`])
})

// Intent: each refusal is a sentence, the same in the HLD and the LLD panel
test('the contest\'s refusals are said in words in both panels', async () => {
  fresh()
  for (const [code, words] of Object.entries(REFUSALS)) {
    const status = code === 'judge_busy' ? 503 : code === 'not_joined' ? 403 : 409
    const work = source(server({ [`POST ${AT}/hld`]: refused(status, code), 'GET /health': {}, [`GET ${MINE}/lld/submissions/latest`]: {}, [`POST ${AT}/lld`]: refused(status, code) }))
    const hld = await work.submitHld('url-shortener', drawing).catch((e) => e)
    const lld = await work.submitLld('url-shortener', { drawing }, {}).catch((e) => e)
    assert.equal(failureOf(hld).message, words, code)
    assert.equal(failureText(lld), words, code)
    assert.equal(failureOf(hld).retry, code === 'judge_busy', code)
  }
  assert.equal(REFUSALS.judge_busy, 'The judge is busy. Submit again within 2 minutes without changing anything: the time of this press counts.')
  assert.match(startRefusal({ body: { error: 'contest_not_over' } }), /not over/)
  assert.match(startRefusal({ status: 429, retryAfter: 5 }), /in 5 seconds/)
})

// Why: the API keeps a busy Submit's time only for the same content
test('a retry after a busy judge sends the same body', async () => {
  fresh()
  let busy = true
  const api = server({ [`POST ${AT}/hld`]: () => (busy ? refused(503, 'judge_busy') : pass) })
  const judging = createJudging({ backend: source(api), runner: {}, onSubmitted: () => {} })
  await judging.submit('url-shortener', drawing, async () => {})
  assert.equal(judging.getState().failure.message, REFUSALS.judge_busy)
  busy = false
  await judging.submit('url-shortener', drawing, async () => {})
  assert.deepEqual(api.sent[0], api.sent[1])
  assert.equal(judging.getState().phase, 'done')
})

// Intent: the workspace knows which run a Submit counts for, and the page wakes when a private run ends
test('the run, its last minutes and the wake at a private run\'s end', () => {
  const at = Date.parse(END)
  const virtual = { state: 'running', startedAt: '2027-02-01T10:00:00.000Z', endsAt: '2027-02-01T12:00:00.000Z' }
  assert.deepEqual(runOf({ state: 'running', end: END, entry: { name: 'ann' }, virtual: null }), { key: 'live', own: 'live', end: END })
  assert.equal(runOf({ state: 'running', end: END, entry: null }), null)
  assert.equal(runOf({ state: 'ended', end: END, entry: { name: 'ann' }, virtual: null }), null)
  assert.deepEqual(runOf({ state: 'ended', virtual }), { key: virtual.startedAt, own: 'virtual', end: virtual.endsAt })
  assert.equal(runOf({ state: 'ended', virtual: { ...virtual, state: 'ended' } }), null)
  assert.deepEqual([at - 301_000, at - 300_000, at].map((now) => runPhase(END, now)), ['on', 'last', 'over'])
  const ran = { state: 'ended', start: END, end: END, virtual }
  assert.equal(planContest(ran, Date.parse(virtual.endsAt) - 3_000, 0, () => 0).wait, 3_000)
  assert.equal(planContest({ ...ran, virtual: { ...virtual, state: 'ended' } }, at, 0, () => 0), null)
  const problems = [{ own: { live: null, virtual: { hld: { state: 'solved' }, lld: { state: 'pending' } } } }]
  assert.equal(planContest({ ...ran, problems }, at, 0, () => 0).wait, PENDING_MS)
})

// Intent: in a contest the problem panel is the description alone, with nothing that hints at the approach
test('the problem panel of a contest has no solutions, notes, topics or similar problems', async () => {
  fresh()
  const { getProblem } = await import('../src/backend/local.js')
  const load = { status: 'ready', data: await getProblem('url-shortener') }
  const html = (contest) => renderToStaticMarkup(createElement(LeftPanel, { load, mode: 'hld', submits: '0', contest }))
  const usual = html()
  const inside = html({})
  // Why the whole label: the description's own words hold some of these
  for (const word of ['>Solutions<', '>Submissions<', '>Notes<', '>Revise later<', '>Topics<']) {
    assert.ok(usual.includes(word), word)
    assert.ok(!inside.includes(word), word)
  }
  assert.ok(inside.includes('>Description<') && inside.includes('URL'))
})

// Why shared: the LLD cases below differ only in what the server answers
const LATEST = `GET ${MINE}/lld/submissions/latest`
const KEY = 'syscode.v1.u.u1.pendingSubmit.weekly-1.live.url-shortener'
const FAST = { setTimer: (look) => setImmediate(look), clearTimer: clearImmediate }
const lines = (api) => api.sent.map(([line]) => line)
const lost = () => new BackendError({ status: 0, error: 'offline' })
const job = (id, status = 'queued') => ({ submission: { id, status, createdAt: new Date().toISOString() }, result: { verdict: 'Accepted' } })
const gone = () => refused(404, 'Submission not found')

// Intent: the server's time of arrival counts, so the POST leaves in the very tick of the press
test('a contest LLD Submit sends its POST first, with the pending record already written', () => {
  fresh()
  const api = server({ [`POST ${AT}/lld`]: () => new Error(storage.getItem(KEY) ? 'kept' : 'not kept') })
  const sending = source(api).submitLld('url-shortener', { drawing }, { sent: null })
  assert.deepEqual(lines(api), [`POST ${AT}/lld`])
  return assert.rejects(sending, { message: 'kept' })
})

// Intent: a job sent from the normal page is never shown as the contest's, after a lost answer
test('a lost answer does not take a job the contest route does not know', async () => {
  fresh()
  const api = server({ [`POST ${AT}/lld`]: lost(), [LATEST]: job('n1'), [`GET ${AT}/lld/n1`]: gone() })
  await assert.rejects(source(api, { timers: FAST }).submitLld('url-shortener', { drawing }, { sent: null }), { status: 0 })
  assert.equal(JSON.parse(storage.getItem(KEY)).id, null)
})

// Intent: the normal page's own Submit in progress is named as such and never waited for
test('submission_pending from the normal page is refused in words', async () => {
  fresh()
  const api = server({ [`POST ${AT}/lld`]: refused(429, 'submission_pending'), [LATEST]: job('n1'), [`GET ${AT}/lld/n1`]: gone() })
  const error = await source(api).submitLld('url-shortener', { drawing }, {}).catch((e) => e)
  assert.equal(failureText(error), REFUSALS.normal_pending)
  assert.deepEqual(keysOf(), [])
  // a read that failed otherwise claims nothing about whose job it is
  const unsure = server({ [`POST ${AT}/lld`]: refused(429, 'submission_pending'), [LATEST]: job('n1'), [`GET ${AT}/lld/n1`]: lost() })
  const other = await source(unsure).submitLld('url-shortener', { drawing }, { sent: { files: 1 } }).catch((e) => e)
  assert.equal(other.said, undefined)
  // the job may be the contest's: a reload must look for it, and this press's code is not that job's
  assert.equal(JSON.parse(storage.getItem(KEY)).sent, null)
})

// Intent: a resume never shows a normal page's job, running or done, and keeps the record when it cannot tell
test('a resume without an id uses only a job the contest route knows', async () => {
  const record = JSON.stringify({ id: null, at: Date.now(), sent: null, seen: null })
  for (const status of ['queued', 'done']) {
    fresh({ [KEY]: record })
    assert.equal(await source(server({ [LATEST]: job('n1', status), [`GET ${AT}/lld/n1`]: gone() })).resumeLld('url-shortener'), null)
    assert.deepEqual(keysOf(), [], status)
    fresh({ [KEY]: record })
    assert.equal(await source(server({ [LATEST]: job('n1', status), [`GET ${AT}/lld/n1`]: lost() })).resumeLld('url-shortener'), null)
    assert.deepEqual(keysOf(), [KEY], status)
  }
})

// Intent: the contest's own job is still found when the POST's answer is lost, and after a reload once it is done
test('a contest job is found after a lost answer', async () => {
  fresh()
  let asked = 0
  const api = server({ [`POST ${AT}/lld`]: lost(), [LATEST]: job('j1'), [`GET ${AT}/lld/j1`]: () => job('j1', asked++ ? 'done' : 'queued') })
  const answer = await source(api, { timers: FAST }).submitLld('url-shortener', { drawing }, { sent: null })
  assert.equal(answer.submission.id, 'j1')
  assert.equal(answer.earlier, false)
  fresh({ [KEY]: JSON.stringify({ id: null, at: Date.now(), sent: null, seen: null }) })
  const later = await source(server({ [LATEST]: job('j2', 'done'), [`GET ${AT}/lld/j2`]: job('j2', 'done') })).resumeLld('url-shortener')
  assert.equal(later.submission.id, 'j2')
  assert.deepEqual(keysOf(), [])
})

// Why: without a look before the POST, the job followed last must not pass for a press whose answer was lost
test('an earlier job of this run does not pass for a new press', async () => {
  fresh()
  let sends = 0
  const api = server({ [`POST ${AT}/lld`]: () => (sends++ ? lost() : job('j1')), [LATEST]: () => job('j1', sends > 1 ? 'queued' : 'done'), [`GET ${AT}/lld/j1`]: job('j1', 'done') })
  const work = source(api, { timers: FAST })
  await work.submitLld('url-shortener', { drawing }, { sent: { files: 1 } })
  const answer = await work.submitLld('url-shortener', { drawing }, { sent: { files: 2 } })
  assert.equal(answer.earlier, true)
})

// Why: a lost answer leaves a record without an id, and the job known before that press must still be known at the next one
test('a press keeps the job known to an unanswered one', async () => {
  fresh({ [KEY]: JSON.stringify({ id: null, at: Date.now(), sent: null, seen: 'j0' }) })
  const api = server({ [`POST ${AT}/lld`]: lost(), [LATEST]: job('j0', 'done') })
  await assert.rejects(source(api).submitLld('url-shortener', { drawing }, { sent: null }), { status: 0 })
  assert.equal(JSON.parse(storage.getItem(KEY)).seen, 'j0')
})

// Intent: a second press, or a run started elsewhere, never removes a private run unasked
test('starting a private run reads first and stays locked until the page shows the new run', async () => {
  const calls = []
  const api = (virtual) => ({ get: async () => (calls.push('get'), { virtual }), virtual: async () => calls.push('post') })
  assert.equal(await startRun({ api: api(null), id: 'w', name: 'n', shown: null }), true)
  assert.equal(await startRun({ api: api({ startedAt: 'a' }), id: 'w', name: 'n', shown: 'a' }), true)
  assert.equal(await startRun({ api: api({ startedAt: 'b' }), id: 'w', name: 'n', shown: null }), false)
  assert.equal(await startRun({ api: api({ startedAt: 'b' }), id: 'w', name: 'n', shown: 'a' }), false)
  assert.deepEqual(calls, ['get', 'post', 'get', 'post', 'get', 'get'])
  // pressed while null was shown: locked until another start time shows; after a failure (undefined) live
  assert.deepEqual([startLocked(false, null, null), startLocked(false, null, 'b'), startLocked(false, undefined, null), startLocked(true, undefined, 'a')], [true, false, false, true])
})

// Intent: work left in this browser after the end can be opened, the private run's first, and nothing while a run is on
test('the drafts of an ended contest are found, private run first, and linked', async () => {
  fresh()
  const data = { id: 'weekly-1', state: 'ended', end: END, virtual: { state: 'ended', startedAt: 'v1', endsAt: END } }
  const find = (extra) => leftRun({ gaps: createGaps('u1'), data: { ...data, ...extra }, slug: 'url-shortener', now: Date.parse(END) })
  assert.equal(find(), null)
  await drafts().saveCanvas('url-shortener', {}, 0)
  assert.deepEqual(find(), { key: 'live', own: 'live', end: END })
  await drafts({ run: 'v1' }).saveFiles('url-shortener', {}, 0)
  assert.equal(find().own, 'virtual')
  assert.equal(find({ state: 'running' }), null)
  assert.equal(find({ virtual: { ...data.virtual, state: 'running' } }), null)
  // what opening would prune is not offered
  assert.equal(leftRun({ gaps: createGaps('u1'), data, slug: 'url-shortener', now: Date.parse(END) + KEEP_MS + 1 }), null)
  const problem = { slug: 'p', title: 'P', difficulty: 'easy', hld: 1, lld: 1, own: { live: null } }
  const html = (work) => renderToStaticMarkup(createElement(ContestProblems, { problems: [problem], to: () => '/problems/p', work }))
  assert.ok(html(() => '/contest/weekly-1/p').includes('Your work on P'))
  assert.ok(!html(() => null).includes('Your work'))
})

// Intent: an open workspace learns of a newer run, and a Submit from it sends nothing
test('a newer run is told, and a stale workspace submits nothing', async () => {
  fresh()
  const data = { state: 'ended', virtual: { state: 'running', startedAt: 'v2', endsAt: END } }
  assert.equal(newerRun('v1', data).key, 'v2')
  assert.equal(newerRun('v2', data), null)
  assert.equal(newerRun('live', { state: 'ended', virtual: null }), null)
  // the open workspace stays on its run; a new one takes the running run, and only without one what was left behind
  const held = { key: 'v1' }
  const nothing = () => null
  assert.equal(holdRun(held, data, nothing), held)
  assert.equal(holdRun(null, data, () => held).key, 'v2')
  assert.equal(holdRun(null, { state: 'ended', virtual: null }, () => held), held)
  assert.equal(holdRun(null, { state: 'ended', virtual: null }, nothing), null)
  const api = server()
  const work = source(api, { stale: () => true })
  const hld = await work.submitHld('url-shortener', drawing).catch((e) => e)
  const lld = await work.submitLld('url-shortener', { drawing }, {}).catch((e) => e)
  assert.equal(failureOf(hld).message, REFUSALS.contest_over)
  assert.equal(failureText(lld), REFUSALS.contest_over)
  assert.deepEqual([api.sent, keysOf()], [[], []])
})

// Intent: a failed contest HLD shows as attempted on the site, a pass is left alone, and a failing mark never hides the verdict
test('a failed HLD marks the problem attempted, best effort', async () => {
  fresh()
  const TICK = '/v1/me/progress/problems/url-shortener'
  const fail = { submission: { passed: false } }
  const failed = server({ [`POST ${AT}/hld`]: fail, [`GET ${TICK}`]: {} })
  await source(failed).submitHld('url-shortener', drawing)
  assert.deepEqual(failed.sent.slice(1), [[`GET ${TICK}`, undefined], [`PUT ${TICK}`, { status: 'attempted' }]])
  const passed = server({ [`POST ${AT}/hld`]: pass })
  await source(passed).submitHld('url-shortener', drawing)
  assert.equal(passed.sent.length, 1)
  const broken = server({ [`POST ${AT}/hld`]: fail, [`GET ${TICK}`]: lost() })
  assert.equal((await source(broken).submitHld('url-shortener', drawing)).submission.passed, false)
})

// Why: joining late is allowed, and nobody may learn from the ranking that their time began before they joined
test('the rules say that a late joiner is timed from the start of the contest', () => {
  assert.match(renderToStaticMarkup(createElement(Rules, { penaltySeconds: 300 })), /from the contest&#x27;s start, even if you join late/)
})
