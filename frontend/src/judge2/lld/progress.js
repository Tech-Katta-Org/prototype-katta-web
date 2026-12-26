// What the API's browser entry does not offer: which test is running, and Submit's whole suite, hidden tests included. Bundled into the worker's judge
// (entry.js); the server's own files do all the judging, so a Submit here and on the server cannot disagree.
import tests from '@katta/lld-judge/tests/index.js'
import suites from '@katta/lld-judge/runner/suite.js'
import runner from '@katta/lld-judge/runner/runner.js'
import latencies from '@katta/lld-judge/load/latencyTable.js'
import redact from '@katta/lld-judge/submit/redact.js'
import browser from '@katta/lld-judge/browser.js'

// Why module state: the judge runs tests one at a time and synchronously, so only one judging can be heard at once
let heard = null

// The endpoint of a test's last request: its set-up comes first, so the last one is what the test is about
const endpointOf = (test) => {
  let found = test.endpointsUnderTest?.[0] ?? ''
  if (found) return found
  const walk = (v) => {
    if (Array.isArray(v)) v.forEach(walk)
    else if (v && typeof v === 'object') {
      if (typeof v.endpoint === 'string') found = v.endpoint
      Object.values(v).forEach(walk)
    }
  }
  walk(test.steps)
  walk(test.runs)
  return found
}

// The first exception an outcome holds, from the failure or any trace of the test (a consumer's crash is in a later trace, not in the failure)
const errorOf = (out) => out?.failure?.trace?.error ?? out?.failure?.error ?? out?.traces?.find((t) => t?.error)?.error ?? null

// The first error of a part that works on its own (a consumer, a scheduled function): it fails no request, so no test's answer shows it
const delivered = (out) => {
  for (const step of out?.steps ?? []) for (const d of step.deliveries ?? []) if (d?.error) return d.error
  return null
}
const brief = (error) => ({ kind: error.kind, message: String(error.message).slice(0, 300), file: error.file ?? null, line: error.line ?? null })

// Why wrapped on the object: what ran on its own is only in the runtime's answer. Once per runtime, which lives as long as the worker
const watched = new WeakSet()
const watch = (runtime) => {
  if (watched.has(runtime)) return
  watched.add(runtime)
  const runTest = runtime.runTest.bind(runtime)
  runtime.runTest = (request) => {
    const out = runTest(request)
    // Why only of a visible test: a hidden test's values can stand in an error's words
    if (heard?.visible && !heard.error) {
      const error = delivered(out)
      if (error) heard.error = brief(error)
    }
    return out
  }
}

// Why wrapped here: the registry is the one place every test of every kind passes through, and the runner has no hook of its own
for (const kind of Object.values(tests.KINDS)) {
  const run = kind.run
  kind.run = (ctx, test) => {
    if (!heard) return run(ctx, test)
    // Why a hidden test gives its title only: that is all the API's answers say about one before it fails
    heard.visible = test.visibility === 'visible'
    heard.tell({ title: test.title, endpoint: test.visibility === 'visible' ? endpointOf(test) : '' })
    const out = run(ctx, test)
    heard.done += 1
    const error = test.visibility === 'visible' && errorOf(out)
    // Why only the first: later ones are most often the same crash again
    if (error && !heard.error) heard.error = brief(error)
    return out
  }
}

// Runs `work` and reports each test before it starts: { done, total, title, endpoint, error }
const listening = async (suite, visibleOnly, runtime, onStep, work) => {
  if (!onStep) return work()
  watch(runtime)
  const total = suite.tests.filter((t) => !t.skip && (!visibleOnly || t.visibility === 'visible')).length
  const own = { done: 0, error: null, tell: (at) => onStep({ ...at, done: own.done, total, error: own.error }) }
  heard = own
  try {
    return await work()
  } finally {
    heard = null
  }
}

export const runBrowser = ({ onStep, ...input }) => listening(browser.browserSuite(input.data), true, input.runtime, onStep, () => browser.runBrowser(input))

// Why cached on the hidden file's object: the worker lives for many Submits, and preparing a suite again each time repeats the same work
const prepared = new WeakMap()

// Submit in the browser: every test, the hidden ones and the model included, redacted by the API's own rule, so a hidden test gives its title only.
// data: the problem's public data; hidden: { hidden: rows, model: model.py's text }, loaded by the page only when Submit is pressed
export async function submitBrowser({ data, hidden, canvas, files, runtime, onStep, cpp }) {
  let suite = prepared.get(hidden)
  if (!suite) {
    suite = suites.prepareSuite({ problem: data.problem, lld: data.lld, visible: data.visible, hidden: hidden.hidden, model: hidden.model })
    // Why it throws: broken problem files can judge no design, and that is never the reader's mistake
    if (suite.errors.length) throw new Error(`the LLD files of this problem cannot be judged with:\n${suite.errors.join('\n')}`)
    suite = { ...suite, problem: data.problem }
    prepared.set(hidden, suite)
  }
  const result = await listening(suite, false, runtime, onStep, () => runner.judgeDesign({ canvas, files, ...(cpp && { language: 'cpp', programs: cpp.programs }), suite, runtime, latency: latencies.loadLatencyTable(), include: 'all' }))
  return redact.redactResult(result)
}
