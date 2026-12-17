// The pure rules behind Submit, the Result tab and the Submissions tab (FRONTEND.md 7.3, 7.4): the clientId, the plain-language errors, the one-second poller, the hidden-test line,
// the first Accepted and the progress merge. No browser and no server: the poller gets a fake `get` and a fake `sleep`.
import test from 'node:test'
import assert from 'node:assert/strict'
import { ApiError } from '../../src/api.js'
import {
  acceptedMap, canvasSummary, hiddenSummary, isFirstAccepted, mergeAccepted, newClientId, pollSubmission, rowHidden, rowVerdict, scoreText, submitDisabled, submitErrorText, visibleCount, waitingText,
} from '../../src/problem/submit.js'

// Intent: every press gets its own id (a retried request is the same submission, a second press is a new one), in UUID shape, with or without randomUUID
test('a client id is a v4 UUID and differs per call, with and without crypto.randomUUID', () => {
  const shape = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
  const a = newClientId()
  assert.match(a, shape)
  assert.notEqual(a, newClientId())
  const fallback = { getRandomValues: (b) => b.fill(7) }
  assert.match(newClientId(fallback), shape)
})

// Intent: FRONTEND.md 7.3's three wordings, plus the cases a reader can meet that the spec does not spell out; never an error code on screen
test('errors are said plainly', () => {
  const e = (status, error, extra) => new ApiError(status, error, extra)
  assert.match(submitErrorText(e(429, 'too_many_requests', { retryAfter: 12 })), /10 times a minute and 100 times a day; try again in 12 s/)
  assert.match(submitErrorText(e(429, 'too_many_requests')), /try again in a little while/)
  assert.match(submitErrorText(e(429, 'submission_pending')), /still being judged/)
  assert.equal(submitErrorText(e(503, 'judge_busy')), 'The judge is busy; try again in a minute.')
  assert.match(submitErrorText(e(0, 'x')), /Your work is saved on this device/)
  assert.match(submitErrorText(e(401, 'Signed out')), /Sign in to submit/)
  assert.match(submitErrorText(e(404, 'Problem not found')), /no judge/)
  assert.match(submitErrorText(e(400, 'canvas.nodes: too many')), /canvas\.nodes: too many/)
  for (const msg of [e(429, 'too_many_requests'), e(503, 'judge_busy'), e(409, 'client_id_reused'), e(500, 'x')].map(submitErrorText)) assert.doesNotMatch(msg, /_/)
  assert.match(submitErrorText(new Error('boom')), /Submit could not finish/)
})

// Intent: Submit is disabled while one runs and before the workspace is open
test('Submit is disabled while pending or before the workspace is ready', () => {
  assert.equal(submitDisabled({ ready: true, pending: false }), false)
  assert.equal(submitDisabled({ ready: true, pending: true }), true)
  assert.equal(submitDisabled({ ready: false, pending: false }), true)
})

// a fake clock: sleep only counts, so a ten-minute wait costs nothing
const fake = (answers) => {
  const seen = []
  let i = 0
  let slept = 0
  return {
    seen,
    get slept() { return slept },
    get: async () => {
      const a = answers[Math.min(i, answers.length - 1)]
      i += 1
      if (a instanceof Error) throw a
      return a
    },
    sleep: async (ms) => { slept += ms },
    onUpdate: (s) => seen.push(s.status),
  }
}

// Intent: queued, running, done: one read a second, and the poller stops at done and returns that row
test('the poller follows queued, running, done once a second and stops', async () => {
  const f = fake([{ status: 'queued' }, { status: 'running' }, { status: 'done', verdict: 'Accepted' }, { status: 'never' }])
  const done = await pollSubmission(f)
  assert.equal(done.verdict, 'Accepted')
  assert.deepEqual(f.seen, ['queued', 'running', 'done'])
  assert.equal(f.slept, 2000)
})

// Intent: a network blip does not lose the submission (it is judged server-side), but a row that is gone, or a lost session, ends the wait at once
test('the poller retries a failed read a few times and gives up on 404 and 401 at once', async () => {
  const blip = new ApiError(0, 'net')
  assert.equal((await pollSubmission(fake([blip, blip, { status: 'done' }]))).status, 'done')
  await assert.rejects(pollSubmission(fake([blip])), (err) => err.status === 0)
  await assert.rejects(pollSubmission(fake([new ApiError(404, 'Submission not found')])), (err) => err.status === 404)
  await assert.rejects(pollSubmission(fake([new ApiError(401, 'Signed out')])), (err) => err.status === 401)
})

test('the poller gives up after its ceiling and stops quietly when cancelled', async () => {
  await assert.rejects(pollSubmission({ ...fake([{ status: 'running' }]), maxMs: 3000 }), (err) => err.error === 'timeout')
  let calls = 0
  const out = await pollSubmission({ ...fake([{ status: 'running' }]), isCancelled: () => calls++ > 1 })
  assert.equal(out, null)
})

test('the waiting word is Queued until the server says Running', () => {
  assert.equal(waitingText('queued'), 'Queued')
  assert.equal(waitingText('running'), 'Running')
  assert.equal(waitingText(undefined), 'Queued')
})

// Intent: FRONTEND.md 7.3's three hidden lines: all passed, only the first failed title, or not run; never a count or a message
test('the hidden line is all passed, the first failed title, or not run', () => {
  assert.equal(hiddenSummary({ verdict: 'Accepted', hiddenPassed: true }).text, 'All hidden tests passed')
  const failed = hiddenSummary({ verdict: 'Wrong Answer', hiddenPassed: false, failed: { id: 'h1', title: 'Retrying place_order charged the card twice', hidden: true }, results: [] })
  assert.equal(failed.kind, 'failed')
  assert.match(failed.text, /Retrying place_order charged the card twice/)
  // found in the rows when `failed` is missing
  assert.equal(hiddenSummary({ verdict: 'Wrong Answer', hiddenPassed: false, results: [{ id: 'h2', title: 'Two at once', hidden: true, status: 'failed' }] }).title, 'Two at once')
  // a visible test failed first, so the hidden ones never ran
  const notRun = hiddenSummary({ verdict: 'Wrong Answer', hiddenPassed: false, failed: { id: 'v1', title: 'Basic', hidden: false }, results: [{ id: 'v1', title: 'Basic', status: 'failed' }] })
  assert.deepEqual(notRun, { kind: 'notrun', text: 'Hidden tests not run' })
  assert.equal(hiddenSummary({ verdict: 'Compile Error', hiddenPassed: false }).kind, 'notrun')
  assert.equal(hiddenSummary({ verdict: 'Judge Error', hiddenPassed: false }).kind, 'none')
  assert.equal(hiddenSummary(null).kind, 'none')
})

// Intent: the list row says what the row can know (the failed title needs the stored result)
test('a list row reads its verdict, visible count, hidden state and score band', () => {
  assert.equal(rowVerdict({ status: 'queued' }), 'Queued')
  assert.equal(rowVerdict({ status: 'running' }), 'Running')
  assert.equal(rowVerdict({ status: 'done', verdict: "Doesn't Scale" }), "Doesn't Scale")
  assert.equal(visibleCount({ passed: 7, total: 8 }), '7 / 8')
  assert.equal(visibleCount({ passed: null, total: null }), '')
  assert.equal(rowHidden({ status: 'done', verdict: 'Accepted', hiddenPassed: true }), 'hidden: passed')
  assert.equal(rowHidden({ status: 'done', verdict: 'Wrong Answer', hiddenPassed: false }), 'hidden: not passed')
  assert.equal(rowHidden({ status: 'running' }), '')
  assert.equal(rowHidden({ status: 'done', verdict: 'Judge Error', hiddenPassed: false }), '')
  assert.equal(scoreText({ headroom: 5, atLeastMax: false }), '5 × the peak')
  assert.equal(scoreText({ headroom: 100, atLeastMax: true }), 'at least 100 × the peak')
  assert.equal(scoreText({ headroom: 0 }), 'below the peak')
  assert.equal(scoreText(null), '')
})

// Intent: the celebration is for the first Accepted only
test('only the first Accepted is a celebration', () => {
  assert.equal(isFirstAccepted({}, 'p', { verdict: 'Accepted' }), true)
  assert.equal(isFirstAccepted({ p: '2026-12-01' }, 'p', { verdict: 'Accepted' }), false)
  assert.equal(isFirstAccepted({}, 'p', { verdict: 'Wrong Answer' }), false)
  assert.equal(isFirstAccepted(undefined, 'p', null), false)
})

// Intent: an Accepted problem reads as solved wherever the ticks are read, with the word kept; unticking never removes it; other problems are untouched
test('Accepted marks merge into the ticks without losing either', () => {
  const merged = mergeAccepted({ a: { status: 'attempted', at: 't1' }, b: { status: 'solved', at: 't2' } }, { a: 'T9', c: 'T8' })
  assert.deepEqual(merged.a, { status: 'solved', at: 't1', accepted: true })
  assert.deepEqual(merged.b, { status: 'solved', at: 't2' })
  assert.deepEqual(merged.c, { status: 'solved', at: 'T8', accepted: true })
  assert.deepEqual(acceptedMap(undefined), {})
  assert.deepEqual(acceptedMap([1]), {})
  assert.deepEqual(acceptedMap({ x: 'T' }), { x: 'T' })
})

test('a stored canvas reads as words', () => {
  const titleOf = (id) => ({ svc: 'Service', db: 'Database' })[id] || id
  const s = canvasSummary({ nodes: [{ id: 'n1', component: 'svc', label: 'Orders' }, { id: 'n2', component: 'db' }], edges: [{ from: 'n1', to: 'n2' }] }, titleOf)
  assert.deepEqual(s.parts.map((p) => p.name), ['Orders', 'Database'])
  assert.deepEqual(s.arrows, ['Orders calls Database'])
  assert.deepEqual(canvasSummary(null, titleOf), { parts: [], arrows: [] })
})
