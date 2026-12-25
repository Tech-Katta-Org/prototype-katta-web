import test from 'node:test'
import assert from 'node:assert/strict'
import { BackendError } from '../src/backend/error.js'
import { createJudging } from '../src/judge/judging.js'
import { failureOf } from '../src/judge/messages.js'
import { createRunner } from '../src/judge/run.js'
import { nextProblem, partsOf } from '../src/problem/results.js'

// Why a fake worker and hand-run timers: crash, silence and a missing file cannot be made to order with a real one
function setup() {
  const workers = []
  let due = null
  const runner = createRunner({
    spawn: () => {
      const worker = { sent: [], postMessage: (m) => worker.sent.push(m), terminate: () => (worker.dead = true) }
      workers.push(worker)
      return worker
    },
    timers: { setTimeout: (fn) => ((due = fn), 1), clearTimeout: () => (due = null) },
  })
  const answer = (value) => workers.at(-1).onmessage({ data: { id: workers.at(-1).sent.at(-1).id, answer: value } })
  return { runner, workers, answer, expire: () => due() }
}

// Why: a second Run on the same drawing must not wait, and two runs must not mix
test('one run at a time, and an unchanged drawing answers at once', async () => {
  const { runner, workers, answer } = setup()
  const first = runner.run('a', { parts: [] })
  await assert.rejects(runner.run('a', {}), { status: 409 })
  answer({ result: 1 })
  assert.deepEqual(await first, { result: 1 })
  assert.deepEqual(await runner.run('a', { parts: [] }), { result: 1 })
  assert.equal(workers[0].sent.length, 1)
})

// Why: each failure needs its own way on, and a stuck worker must be thrown away
test('Stop, the time limit, a crash and a missing file', async () => {
  const { runner, workers, expire } = setup()
  for (const [fail, status] of [
    [() => runner.stop(), 499],
    [() => expire(), 504],
    [() => (workers.at(-1).onmessage({ data: { ready: true } }), workers.at(-1).onerror()), 500],
    [() => workers.at(-1).onerror(), 0],
  ]) {
    const run = runner.run('a', { n: status })
    fail()
    await assert.rejects(run, { status })
    assert.equal(workers.at(-1).dead, true)
  }
  assert.equal(workers.length, 4)
})

// Why: connecting to the API must change nothing on screen, so its refusals are worded now
test('the API’s refusals are told in words', () => {
  const say = (status, error, retryAfter) => failureOf(new BackendError({ status, error, retryAfter }))
  assert.match(say(401, 'Signed out').message, /^Sign in/)
  assert.match(say(429, 'Too many requests', 30).message, /30 seconds/)
  assert.match(say(429, 'submission_pending', 2).message, /still being judged/)
  assert.match(say(503, 'judge_busy', 5).message, /busy/)
  assert.doesNotMatch(say(500, 'judge_error').message, /judge_error/)
  assert.deepEqual([say(0, 'Check your connection and reload.').reload, say(401, 'x').retry], [true, false])
})

const result = (over) => ({ verdict: 'design_accepted', verdictTitle: 'Design Accepted', tests: [], designErrors: [], parts: [], ...over })

// Why a fake backend: the page must work the same when the API answers, with hidden tests and refusals
test('Submit saves first, refreshes, and reports what the backend says', async () => {
  const calls = []
  let refuse = null
  const backend = {
    submitHld: async () => {
      calls.push('submit')
      if (refuse) throw refuse
      return { submission: { passed: true }, hldDone: true, result: result({ mode: 'submit' }) }
    },
  }
  const judging = createJudging({ backend, runner: { stop() {} }, onSubmitted: () => calls.push('refresh') })
  await judging.submit('a', { parts: [] }, async () => calls.push('save'))
  assert.deepEqual(calls, ['save', 'submit', 'refresh'])
  assert.deepEqual([judging.getState().phase, judging.getState().submits, judging.getState().outcome.saved], ['done', 1, true])
  refuse = new BackendError({ status: 503, error: 'judge_busy' })
  await judging.submit('a', { parts: [] }, async () => {})
  // Why numbered: two equal results must be told apart
  assert.equal(judging.getState().outcome.stamp.n, 1)
  // the last verdict stays on screen under the message
  assert.deepEqual([judging.getState().phase, judging.getState().outcome.result.mode], ['failed', 'submit'])
})

// Why: an answer to a stopped run must never appear later
test('Stop drops the answer', async () => {
  let finish
  const runner = { run: () => new Promise((resolve) => (finish = resolve)), stop() {} }
  const judging = createJudging({ backend: {}, runner, onSubmitted() {} })
  const going = judging.run('a', { parts: [] })
  judging.stop()
  finish({ result: result() })
  await going
  assert.deepEqual([judging.getState().phase, judging.getState().outcome], ['idle', null])
})

// Why: "Show on canvas" may point only where the judge pointed
test('the parts a failed test names, and the next problem', () => {
  const run = result({ designErrors: [{ rule: 'H-G01', part: 'n1' }], parts: [{ id: 'n3', over: true }, { id: 'n4', over: false }] })
  assert.deepEqual(partsOf({ id: 'H-G01', stage: 'shape', details: { data: { findings: [{ part: 'n1' }, { part: 'n2' }] } } }, run), ['n1', 'n2'])
  assert.deepEqual(partsOf({ id: 'H-G06', stage: 'load', details: null }, run), ['n3'])
  assert.deepEqual(partsOf({ id: 'H-G12', stage: 'one_down', details: { data: { weak: [{ part: 'a, b' }] } } }, run), ['a', 'b'])
  const problems = [1, 3, 4, 5].map((number) => ({ number, slug: `p${number}` }))
  assert.deepEqual(nextProblem(problems[1], problems, { p4: 'x' }).problem.number, 5)
  assert.equal(nextProblem(problems[0], problems, {}).from, 'list')
  assert.equal(nextProblem(problems[0], problems, { p3: 1, p4: 1, p5: 1 }), null)
})
