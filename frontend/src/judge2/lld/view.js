// view: the words and shapes of a Run's result, as pure functions, so LldResult.jsx only draws.

export const STAGES = Object.freeze([['build', 'Build'], ['wiring', 'Wiring'], ['response', 'Response'], ['behaviour', 'Behaviour'], ['design', 'Design'], ['fault', 'Failures']])

// Each stage as 'pass', 'fail' or 'none' (not run). Why build and wiring from the result's own `stage`: they have no tests of their own, and nothing after
// a failed one runs (21 section 7.1)
export const stageStates = (result) => {
  const out = new Map(STAGES.map(([id]) => [id, 'none']))
  if (result.stage === 'build') return out.set('build', 'fail')
  out.set('build', 'pass')
  if (result.stage === 'wiring') return out.set('wiring', 'fail')
  out.set('wiring', 'pass')
  for (const t of result.results) {
    if (t.status === 'skip') continue
    if (t.status === 'fail') out.set(t.stage, 'fail')
    else if (out.get(t.stage) === 'none') out.set(t.stage, 'pass')
  }
  return out
}

export const verdictTitle = (result, submitted = false) => (result.verdict !== 'Accepted' ? result.verdict : submitted ? 'Accepted' : 'Visible tests passed')
export const toneOf = (result) => (result.verdict === 'Accepted' ? 'ok' : result.verdict === 'Incomplete' ? 'warn' : 'bad')

// Why a cap: a design that fails everything must not turn the headline into a page
const NAMED = 4

// "Failed: a, b and 3 more. " from the failed tests' titles, or '' when none has a title
const failedNames = (failed) => {
  const titles = [...new Set(failed.map((t) => t.title).filter(Boolean))]
  if (!titles.length) return ''
  const rest = titles.length - NAMED
  return `Failed: ${titles.slice(0, NAMED).join(', ')}${rest > 0 ? ` and ${rest} more` : ''}. `
}

// `submitted`: the result of a Submit, which ran every test on the server; otherwise a Run's
export const messageOf = (result, submitted = false) => {
  const again = submitted ? 'Submit' : 'Run'
  if (result.verdict === 'Accepted') return submitted ? 'Solved. Every test passed, the hidden ones and the full race test included.' : 'Submit for LLD also runs the hidden tests and the full race test.'
  if (result.verdict === 'Judge Error') return 'The judge could not finish this Submit. This says nothing about your code. Submit again.'
  if (result.verdict === 'Incomplete') return 'Nothing that ran failed. Write the empty handlers, then Run again.'
  if (result.stage === 'build') return `A file does not build. Fix what is listed below, then ${again} again.`
  if (result.stage === 'wiring') return 'The code and the drawing do not match. See below.'
  const failed = result.results.filter((t) => t.status === 'fail')
  const names = failedNames(failed)
  if (submitted && !failed.some((t) => t.visibility === 'visible')) return `${names}A hidden test failed. Only its title is shown.`
  return `${names || 'A visible test failed. '}Open a failed test to see the request, the path and the answer.`
}

// "42 of 45 tests passed", counting only the tests that ran
export const countText = (result) => {
  const ran = result.results.filter((t) => t.status !== 'skip')
  return ran.length ? `${ran.filter((t) => t.status === 'pass').length} of ${ran.length} tests passed` : ''
}

// Failed tests first, then passed, then the ones not run, each in the judge's order. Why: the reader opens the result to see what went wrong
const ORDER = { fail: 0, pass: 1, skip: 2 }
export const sortedTests = (results) => [...results].sort((a, b) => ORDER[a.status] - ORDER[b.status])

// The engine's own sentence for a part that is too full (api engine/explain.js overload): who, how much arrives, of what, and what the part takes.
// Why this shape only: it names the resource and its ceiling exactly, so two failures are called one cause by those and never by likeness of words
const OVERLOAD = /\b([a-z][a-z0-9_]*)(, the [a-z]+ with one much-read key)?: ([\d,.]+) ([a-z]+) a second arrive and it takes ([\d,.]+) \((?:[\d,.]+ %|far over 100 %) busy\)\./
// Why: the failure test's sentence names the part it stopped (api tests/kinds/chaos.js), which need not be the one that is too full
const DIED = /^At [\d,.]+ s one [a-z]+ of ([a-z][a-z0-9_]*) dies\b/

const causeOf = (reason) => {
  const m = OVERLOAD.exec(reason || '')
  if (!m) return null
  // Why the demand is no part of the key: a test at twice the peak meets the same ceiling with twice the load
  return { key: [m[1], m[2] || '', m[4], m[5]].join('|'), part: m[1], demand: Number(m[3].replaceAll(',', '')), text: reason.slice(m.index), before: reason.slice(0, m.index) }
}
// Why cut after one sentence: a row says what this test did; what is wrong is said once above
const firstSentence = (text) => text.split(/(?<=\.)\s+(?=[A-Z])/)[0].replace(/[\s,:]+$/, '')

// The failed tests of one list by cause: { causes: [{ text, rows: [{ test, line }] }], others: [test] }. A cause is one only when two or more tests share it
export const byCause = (failed) => {
  const found = failed.map((test) => ({ test, cause: causeOf(test.details?.reason) }))
  const shared = new Map()
  for (const f of found) if (f.cause) shared.set(f.cause.key, [...(shared.get(f.cause.key) || []), f])
  for (const [key, list] of shared) if (list.length < 2) shared.delete(key)
  const causes = [...shared.values()].map((list) => {
    // Why only a bare sentence (the peak as it is): a test of twice the peak or of grown data, whose sentence says so first, does not show the part was full
    // before anything was stopped
    const without = list.some((f) => f.test.stage !== 'fault' && !f.cause.before.trim())
    return {
      // Why the least load: that is the design as it is at the peak, the plainest numbers
      text: list.reduce((a, b) => (b.cause.demand < a.cause.demand ? b : a)).cause.text,
      rows: list.map(({ test, cause }) => {
        const died = DIED.exec(test.details.reason)?.[1]
        return { test, line: died && died !== cause.part && without ? 'It fails for the cause above, not for the part that dies.' : firstSentence(cause.before) }
      }),
    }
  })
  return { causes, others: found.filter((f) => !f.cause || !shared.has(f.cause.key)).map((f) => f.test) }
}

const hopName = (h) => (h.part === 'main.py' ? h.part : `${h.part}#${h.copy}`)

// One test's requests from its traces: what was sent, what came back, the parts it went through, what the code printed and any error
export const stepsOf = (test) =>
  (test.traces || []).map((trace) => ({
    sent: trace.hops?.[0]?.operation || '',
    status: trace.response?.status_code ?? null,
    body: trace.response?.body,
    path: (trace.hops || []).map(hopName).join(' → '),
    logs: trace.logs || [],
    error: trace.error || null,
  }))

export const errorLine = (e) => `${e.file ? `${e.file}${e.line ? ` line ${e.line}` : ''}: ` : ''}${e.kind && e.kind !== e.message ? `${e.kind}: ` : ''}${e.message}`

// A body as short text. Why cut: a list of a thousand rows would bury the answer
export const bodyText = (body) => {
  if (body === undefined || body === null || body === '') return ''
  const text = typeof body === 'string' ? body : JSON.stringify(body)
  return text.length > 400 ? `${text.slice(0, 400)}…` : text
}

// Build and wiring errors, then the reader's own traceback lines from failed tests, each place once: [{ file, line, column, message }]
export const errorsOf = (result) => {
  if (!result) return []
  const seen = new Map()
  const add = (e, message) => {
    const key = `${e.file}:${e.line}:${message}`
    if (e.file && !seen.has(key)) seen.set(key, { file: e.file, line: e.line, column: e.column || 0, message })
  }
  for (const e of result.errors || []) add(e, e.message)
  for (const t of result.results || []) if (t.details?.error) add(t.details.error, `${t.details.error.kind}: ${t.details.error.message}`)
  return [...seen.values()]
}

// The judge's words with the page's names: a caller's app is `client_n1` to the judge and "Customer's phone" to the reader
export const plainWords = (text, names) => String(text || '').replace(/client_[a-zA-Z0-9_]+/g, (id) => names.get(id) || id)

// Where a failed test's requests came from, in words. The judge names a test by its id ("set-up of L-S-tb-02"), which means nothing to a reader;
// `titles` maps the visible tests' ids to their titles
export const sourceWords = (source, titles) => {
  const test = /^(set-up of )?(L-[A-Z0-9]+(?:-[a-z0-9]+)*)$/.exec(source)
  if (test) {
    const title = titles?.get(test[2])
    const named = title ? `the test "${title}"` : 'another test'
    return test[1] ? `The requests before it come from ${named}.` : `Made from ${named}.`
  }
  const limit = /^(\w+) breaks its limit$/.exec(source)
  return limit ? `This request breaks the limit on ${limit[1]} on purpose.` : `From the ${source}.`
}
