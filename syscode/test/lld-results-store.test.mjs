// Why: in LLD mode a press must never judge twice, store a stopped Submit or show a late answer, and every refusal must say what to do
import test from 'node:test'
import assert from 'node:assert/strict'
import './alias.mjs'

const { createLldJudging, saveErrorText } = await import('../src/code/results/judging.js')
const { BackendError } = await import('../src/backend/error.js')

const input = { canvas: { parts: [], arrows: [] }, files: { 'a.py': 'x' }, paths: { 'a.py': 'lld/a/a.py' }, names: { n1: 'a' } }
// Why fakes: stops, refusals and late answers cannot be made to order with a real worker
function setup({ submitLld, call } = {}) {
  const log = []
  const engine = {
    doRun: () => log.push('doRun'),
    call: call ?? (async (m) => (log.push(`call ${m.t}`), { verdict: 'Accepted', results: [] })),
    stop: () => log.push('stop'),
    inputNow: () => input,
    drawing: () => 'drawing',
  }
  const backend = {
    submitLld:
      submitLld ??
      (async (slug, body, { run }) => {
        log.push(['submitLld', slug, body])
        return { result: await run() }
      }),
  }
  const judging = createLldJudging({ backend, engine: () => engine, onSubmitted: () => log.push('submitted') })
  return { judging, engine, backend, log }
}
const save = async () => {}

// Why: the screen redraws after the press, so the store itself must refuse the second one
test('a second press does nothing until the Run has answered', () => {
  const { judging, log } = setup()
  judging.run()
  judging.run()
  assert.deepEqual(log, ['doRun'])
  judging.sync({ phase: 'running' })
  judging.run()
  judging.sync({ phase: 'done' })
  judging.run()
  assert.deepEqual(log, ['doRun', 'doRun'])
  assert.equal(judging.getState().presses, 2)
  // Why: each answer names its Run and time, so two equal ones are told apart
  judging.sync({ phase: 'running' })
  judging.sync({ phase: 'done' })
  assert.equal(judging.getState().runStamp.n, 2)
  assert.ok(judging.getState().runStamp.at > 0)
})

// Why: useLld does nothing without an input, and the buttons would then stay busy for good
test('a Run before the files are made leaves the buttons free', () => {
  const { judging, engine, log } = setup()
  engine.inputNow = () => null
  judging.run()
  assert.deepEqual([judging.busy(), log], [false, []])
})

// Why: what is judged must be what was just saved, and lists and marks must show the new Submit
test('Submit saves, then sends the drawing, names and files, and refreshes', async () => {
  const { judging, log } = setup()
  await judging.submit('a', async () => log.push('save'))
  assert.deepEqual(log, ['save', ['submitLld', 'a', { drawing: 'drawing', names: input.names, files: input.files }], 'call run', 'submitted'])
  const { submit, submits, last } = judging.getState()
  assert.deepEqual([submit.phase, submit.outcome.sent.files, submit.outcome.saved, submits, last], ['done', input.files, true, 1, 'submit'])
})

// Why: an accepted result of a stopped Submit appearing later would contradict "Nothing was judged"
test('Stop drops a late answer', async () => {
  let finish
  const { judging, log } = setup({ submitLld: () => new Promise((resolve) => (finish = resolve)) })
  const going = judging.submit('a', save)
  await new Promise((resolve) => setImmediate(resolve))
  judging.run()
  judging.stop()
  finish({ result: { verdict: 'Accepted' } })
  await going
  assert.deepEqual([judging.getState().submit.phase, judging.getState().submit.outcome], ['stopped', null])
  // the second press never ran; the Submit was stored all the same, so the lists are refreshed
  assert.deepEqual(log, ['stop', 'submitted'])
})

// Why: a stop during the save must not reach the judge, and a run asked for after a stop must not start a fresh worker
test('Stop while saving judges nothing, and a stopped Submit cannot start its run', async () => {
  let saved
  const early = setup()
  const going = early.judging.submit('a', () => new Promise((resolve) => (saved = resolve)))
  early.judging.stop()
  saved()
  await going
  assert.deepEqual(early.log, ['stop'])

  let ask
  const late = setup({ submitLld: (slug, body, { run }) => new Promise((resolve, reject) => (ask = () => run().catch(reject))) })
  const second = late.judging.submit('a', save)
  await new Promise((resolve) => setImmediate(resolve))
  late.judging.stop()
  ask()
  await second
  assert.deepEqual(late.log, ['stop'])
})

// Why: each refusal needs its own way on
test('refusals and failures are told in words', async () => {
  const say = async (error) => {
    const { judging } = setup({ submitLld: async () => Promise.reject(error) })
    await judging.submit('a', save)
    assert.equal(judging.getState().submit.phase, 'failed')
    return judging.getState().submit.failure.message
  }
  const refused = (status, more) => new BackendError({ status, error: 'x', ...more })
  assert.match(await say(refused(409, { body: { reason: 'no_record' } })), /^Finish the HLD first/)
  assert.match(await say(refused(409, { body: { reason: 'design_changed' } })), /^Your design changed/)
  assert.match(await say(refused(429, { error: 'submission_pending', retryAfter: 5 })), /still being judged\. Try again in a moment/)
  assert.match(await say(refused(429, { retryAfter: 120 })), /^Too many submissions.*2 minutes/)
  assert.match(await say(refused(401)), /^Sign in to submit/)
  assert.match(await say(refused(503, { body: { error: 'judge_busy' } })), /^The judge is busy/)
  assert.match(await say(refused(503, { body: { error: 'no_runner' } })), /^Submit is not available right now\. Run works\.$/)
  assert.match(await say(refused(0, { error: 'Check your connection and reload.' })), /Check your connection/)
  for (const [kind, words] of [['timeout', /30 seconds/], ['load', /Python could not load/], ['error', /could not run/], ['stopped', /^Stopped/]]) assert.match(await say({ kind }), words)
})

// Why: a save conflict is a 409 too, and must not be read as "finish the HLD"
test('a failed save submits nothing and says why', async () => {
  const { judging, log } = setup()
  await judging.submit('a', async () => Promise.reject(new BackendError({ status: 409, error: 'x' })))
  assert.match(judging.getState().submit.failure.message, /changed somewhere else/)
  assert.deepEqual(log, [])
  assert.match(saveErrorText(new BackendError({ status: 507, error: 'Your browser is not saving code.' })), /not saving code/)
  assert.equal(saveErrorText(new BackendError({ status: 401, error: 'You are signed out.' })), 'Sign in to submit. Your code is kept.')
})

// Why: a file over the server's limit would be refused after it was sent
test('the limits are checked before anything is sent', async () => {
  const { judging, engine, log } = setup()
  engine.inputNow = () => ({ ...input, files: { 'a.py': 'x'.repeat(70 * 1024) } })
  await judging.submit('a', save)
  assert.match(judging.getState().submit.failure.message, /^a\.py is over \d+ KB.*Nothing was submitted\.$/)
  assert.deepEqual(log, [])
})
