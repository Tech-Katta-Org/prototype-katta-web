// Submit for LLD in the page (judge2/lld/submit.js, sent.js, gate.js): what is sent, what a refusal says, the waiting for a verdict, the out-of-date marks,
// the gate asked of the server, the words of a Submit's result and the Solved marks. No browser: the document, timer and calls are stand-ins.
import test from 'node:test'
import assert from 'node:assert/strict'
import { recentPasses } from '../../src/dashboard.js'
import { askGate, DESIGN_CHANGED, FINISH_HLD } from '../../src/judge2/lld/gate.js'
import { isStale, printOf, sentOf } from '../../src/judge2/lld/sent.js'
import { afterReload, MAX_FAILS, pollSubmission, rememberSubmit, solvedTime, submitBody, submitErrorText, WAITS_MS, waitText } from '../../src/judge2/lld/submit.js'
import { errorsOf, messageOf, verdictTitle } from '../../src/judge2/lld/view.js'
import { badgeOf, mergeSolved } from '../../src/problem/submit.js'

const INPUT = { canvas: { parts: [{ id: 'client_n1', kind: 'client' }, { id: 'link_server', kind: 'server', file: 'link_server.py' }], arrows: [] }, files: { 'link_server.py': 'x = 1' }, paths: { 'link_server.py': 'lld/n2/link_server.py' }, names: { n2: 'link_server' } }

// Why: the server builds the judged canvas from the drawing, so a Submit carries the drawing, the file names and the files, and no canvas of the page's own
test('a Submit sends the drawing, what each part\'s file is called, and the files', () => {
  const drawing = { parts: [{ id: 'n1' }, { id: 'n2' }], arrows: [] }
  assert.deepEqual(submitBody(INPUT, drawing), { drawing, names: { n2: 'link_server' }, files: INPUT.files })
})

const err = (status, error = '', more = {}) => ({ status, error, ...more })

// Why: every refusal of the route has its own plain sentence, and says whether anything was submitted
test('each refusal of the route says what to do', () => {
  assert.match(submitErrorText(err(0)), /nothing was submitted/)
  assert.match(submitErrorText(err(400, 'a file is larger than 64 KB')), /a file is larger than 64 KB/)
  assert.match(submitErrorText(err(401)), /Sign in again/)
  assert.match(submitErrorText(err(404)), /not available/)
  assert.match(submitErrorText(err(409, 'hld_required', { body: { reason: 'no_record' } })), /Finish the HLD first/)
  assert.match(submitErrorText(err(409, 'hld_required', { body: { reason: 'design_changed' } })), /design changed/)
  assert.match(submitErrorText(err(409, 'hld_required', { body: { message: 'Sign in to Submit for LLD' } })), /^Sign in/)
  assert.match(submitErrorText(err(413)), /too large/)
  assert.match(submitErrorText(err(429, 'submission_pending', { retryAfter: 5 })), /still being judged. Try again in 5 seconds/)
  assert.match(submitErrorText(err(429, 'Too many requests', { retryAfter: 7200 })), /10 a minute and 100 a day. Try again in 2 hours/)
  assert.match(submitErrorText(err(503, 'judge_busy', { retryAfter: 30 })), /waiting line is full. Try again in 30 seconds. Nothing was submitted/)
  assert.match(submitErrorText(err(500)), /could not take/)
  assert.equal(waitText(undefined), '')
  assert.equal(waitText(600), ' Try again in 10 minutes.')
})

// A page and a clock the poller can be driven with
const rig = (answers) => {
  const listeners = new Set()
  const doc = { hidden: false, addEventListener: (_, f) => listeners.add(f), removeEventListener: (_, f) => listeners.delete(f) }
  let due = null
  const waits = []
  const rows = []
  const fails = []
  let reads = 0
  const stop = pollSubmission({
    read: async () => {
      const next = answers[Math.min(reads, answers.length - 1)]
      reads += 1
      if (next instanceof Error) throw next
      return { submission: { status: next } }
    },
    onRow: (a) => rows.push(a.submission.status),
    onFail: (e) => fails.push(e),
    doc,
    setTimer: (f, ms) => { waits.push(ms); due = f; return f },
    clearTimer: (t) => { if (due === t) due = null },
  })
  const tick = async () => { const f = due; due = null; if (f) await f() }
  const show = async (hidden) => { doc.hidden = hidden; for (const f of listeners) await f() }
  return { rows, fails, waits, tick, show, stop, reads: () => reads, waiting: () => due !== null, listeners }
}

// Why: a long line must not be asked every second, and a finished Submit is asked no more
test('the verdict is asked for with a growing wait until it is done', async () => {
  const r = rig(['queued', 'running', 'running', 'done'])
  for (let i = 0; i < 6; i += 1) await r.tick()
  assert.deepEqual(r.rows, ['queued', 'running', 'running', 'done'])
  assert.deepEqual(r.waits, WAITS_MS.slice(0, 4))
  assert.equal(r.waiting(), false)
  assert.equal(r.listeners.size, 0)
})

// Why: a hidden or closed page must not keep asking the server
test('nothing is asked while the page is hidden, it looks at once on return, and stop ends it', async () => {
  const r = rig(['running'])
  await r.show(true)
  assert.equal(r.waiting(), false)
  assert.equal(r.reads(), 0)
  await r.show(false)
  assert.equal(r.reads(), 1)
  assert.equal(r.waiting(), true)
  r.stop()
  assert.equal(r.waiting(), false)
  await r.show(false)
  assert.equal(r.reads(), 1)
})

// Why: a dropped connection must not lose the verdict; a signed-out answer cannot change by asking again
test('a failed look is retried, but not forever and not after 401', async () => {
  const flaky = rig([Object.assign(new Error(), { status: 0 }), 'done'])
  await flaky.tick()
  await flaky.tick()
  assert.deepEqual(flaky.rows, ['done'])
  const out = rig([Object.assign(new Error(), { status: 401 })])
  await out.tick()
  assert.equal(out.fails.length, 1)
  assert.equal(out.waiting(), false)
  const dead = rig([Object.assign(new Error(), { status: 500 })])
  for (let i = 0; i < MAX_FAILS + 2; i += 1) await dead.tick()
  assert.equal(dead.fails.length, 1)
  assert.equal(dead.reads(), MAX_FAILS)
})

// Why: a result is old only when what was judged differs, and undoing back makes it current
test('a result is marked out of date after an edit of a file or the drawing', () => {
  const sent = sentOf(INPUT)
  const files = { files: { 'lld/n2/link_server.py': 'x = 1' } }
  assert.equal(isStale(sent, files, sent.canvas), false)
  assert.equal(isStale(sent, { files: { 'lld/n2/link_server.py': 'x = 2' } }, sent.canvas), true)
  assert.equal(isStale(sent, files, '{}'), true)
  assert.equal(isStale(null, files, '{}'), false)
})

// Why: after a reload the server gives the result but not the code, so the browser's own print says whether it still matches
test('after a reload a result is known to match, to differ, or neither', () => {
  const store = new Map()
  const storage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) }
  const sent = sentOf(INPUT)
  rememberSubmit(storage, 'url-shortener', 'u1', { id: 'a', sent })
  assert.equal(afterReload(storage, 'url-shortener', 'u1', 'a', sent), 'same')
  assert.equal(afterReload(storage, 'url-shortener', 'u1', 'a', { ...sent, files: { 'link_server.py': 'x = 2' } }), 'changed')
  assert.equal(afterReload(storage, 'url-shortener', 'u1', 'b', sent), 'unknown')
  assert.equal(afterReload(storage, 'url-shortener', 'u2', 'a', sent), 'unknown')
  assert.equal(printOf(sent), printOf(sentOf(INPUT)))
  const broken = { getItem: () => { throw new Error('blocked') }, setItem: () => { throw new Error('blocked') } }
  rememberSubmit(broken, 's', 'u', { id: 'a', sent })
  assert.equal(afterReload(broken, 's', 'u', 'a', sent), 'unknown')
})

// Why: the server holds the passed drawings; the page must take its answer over what one browser remembers, and know when it has none
test('the gate is what the server answers for the drawing', async () => {
  const asked = []
  const drawing = { parts: [], arrows: [] }
  const post = (answer) => async (slug, sent) => { asked.push([slug, sent]); return answer }
  assert.deepEqual(await askGate(post({ open: true }), 'url-shortener', drawing), { open: true })
  assert.deepEqual(asked[0], ['url-shortener', drawing])
  assert.deepEqual(await askGate(post({ open: false, reason: 'design_changed' }), 's', drawing), { open: false, note: DESIGN_CHANGED })
  assert.deepEqual(await askGate(post({ open: false, reason: 'no_record' }), 's', drawing), { open: false, note: FINISH_HLD })
  assert.deepEqual(await askGate(post({ open: false, reason: 'signed_out', message: 'Sign in to Submit for LLD' }), 's', drawing), { open: false, note: 'Sign in to Submit for LLD' })
  assert.equal(await askGate(async () => { throw err(0) }, 's', drawing), null)
})

// Why: a Submit's words differ from a Run's: it ran everything, and a hidden failure shows a title only
test('the words and errors of a Submit result', () => {
  assert.equal(verdictTitle({ verdict: 'Accepted' }, true), 'Accepted')
  assert.equal(verdictTitle({ verdict: 'Accepted' }), 'Visible tests passed')
  assert.match(messageOf({ verdict: 'Accepted' }, true), /Solved/)
  assert.match(messageOf({ verdict: 'Accepted' }), /hidden tests and the full race test/)
  assert.match(messageOf({ verdict: 'Judge Error' }, true), /nothing about your code/)
  assert.match(messageOf({ verdict: 'Wrong Answer', results: [{ status: 'fail', visibility: 'hidden' }] }, true), /hidden test failed/)
  assert.match(messageOf({ verdict: 'Compile Error', stage: 'build' }, true), /Submit again/)
  const failed = { details: { error: { file: 'a.py', line: 3, kind: 'KeyError', message: 'x' } } }
  assert.deepEqual(errorsOf({ errors: [{ file: 'a.py', line: 1, message: 'bad' }, { file: null, message: 'on the drawing' }], results: [failed, failed] }), [{ file: 'a.py', line: 1, column: 0, message: 'bad' }, { file: 'a.py', line: 3, column: 0, message: 'KeyError: x' }])
  assert.deepEqual(errorsOf(undefined), [])
})

// Why: a Solved problem is one recent row that also says HLD done, and reads as solved in the lists without the old judge's words
test('Solved joins the recent list and the ticks', () => {
  const problems = [{ slug: 'a' }, { slug: 'b' }]
  const rows = recentPasses([], { a: '2026-12-01', b: '2026-12-02' }, problems, 5, { a: '2026-12-03' })
  assert.deepEqual(rows.map((r) => [r.key, Boolean(r.solved), Boolean(r.hld)]), [['lld-a', true, true], ['hld-b', false, false]])
  const ticks = { b: { status: 'attempted', at: 't' } }
  assert.equal(mergeSolved(ticks, {}), ticks)
  assert.deepEqual(mergeSolved(ticks, { a: 'x', b: 'y' }), { a: { status: 'solved', at: 'x' }, b: { status: 'solved', at: 't' } })
})

// Why: the page also reads an old result, and writing "now" then showed an old solve as solved just now
test('the Solved time is the one already kept, else the server\'s, and never made up', () => {
  assert.equal(solvedTime('2026-01-02T00:00:00Z', '2026-05-05T00:00:00Z'), '2026-01-02T00:00:00Z')
  assert.equal(solvedTime(undefined, '2026-05-05T00:00:00Z'), '2026-05-05T00:00:00Z')
  assert.equal(solvedTime(undefined, null), null)
})

// Why (first-user test): the chip said "Attempted" on a Solved problem and offered a hand "Solved"
test('the progress chip follows the judges, and a hand mark shows only before any pass', () => {
  assert.deepEqual(badgeOf({ solved: true, tick: 'attempted', hld: true }), { text: 'Solved', tone: 'badge-solved', judged: true })
  assert.equal(badgeOf({ hld: true, tick: 'attempted' }).text, 'HLD passed')
  assert.equal(badgeOf({ accepted: true, tick: 'attempted' }).text, 'Accepted (old judge)')
  assert.deepEqual(badgeOf({ tick: 'attempted' }), { text: 'Attempted', tone: 'badge-attempted', judged: false })
  assert.equal(badgeOf({ tick: null }).text, 'Not started')
})
