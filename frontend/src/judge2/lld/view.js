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

export const verdictTitle = (result) => (result.verdict === 'Accepted' ? 'Visible tests passed' : result.verdict)
export const toneOf = (result) => (result.verdict === 'Accepted' ? 'ok' : result.verdict === 'Incomplete' ? 'warn' : 'bad')

export const messageOf = (result) => {
  if (result.verdict === 'Accepted') return 'Submit for LLD runs the hidden tests too.'
  if (result.verdict === 'Incomplete') return 'Nothing that ran failed. Write the empty handlers, then Run again.'
  if (result.stage === 'build') return 'A file does not build. Fix what is listed below, then Run again.'
  if (result.stage === 'wiring') return 'The code and the drawing do not match. See below.'
  return 'A visible test failed. Open it to see the request, the path and the answer.'
}

// "42 of 45 tests passed", counting only the tests that ran
export const countText = (result) => {
  const ran = result.results.filter((t) => t.status !== 'skip')
  return ran.length ? `${ran.filter((t) => t.status === 'pass').length} of ${ran.length} tests passed` : ''
}

// Failed tests first, then passed, then the ones not run, each in the judge's order. Why: the reader opens the result to see what went wrong
const ORDER = { fail: 0, pass: 1, skip: 2 }
export const sortedTests = (results) => [...results].sort((a, b) => ORDER[a.status] - ORDER[b.status])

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

// The judge's words with the page's names: a caller's app is `client_n1` to the judge and "Customer's phone" to the reader
export const plainWords = (text, names) => String(text || '').replace(/client_[a-zA-Z0-9_]+/g, (id) => names.get(id) || id)
