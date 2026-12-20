// How a judge result becomes what the console and the canvas show (FRONTEND.md 7.2 and 5.5). Pure functions of the result, so the colours, the stage row, the
// differing fields and the "nothing of a hidden test is shown" rule are unit-tested without a browser.

// Why a table of tones and not a switch in the component: FRONTEND.md 7.2 fixes which verdict is which colour, and a test pins the table.
const TONES = {
  Accepted: 'ok',
  'Wrong Answer': 'bad',
  'Runtime Error': 'bad',
  'Time Limit Exceeded': 'bad',
  'Memory Limit Exceeded': 'bad',
  'Compile Error': 'bad',
  'Wiring Error': 'bad',
  "Doesn't Scale": 'warn',
  'Not Fault Tolerant': 'warn',
  'Judge Timeout': 'muted',
  'Judge Error': 'muted',
  'Design Checked': 'info',
  // the HLD judge's own (API JUDGE.md 5.7): the design passed with no code, which is good news but not Accepted, so it is blue, not green
  'Design Accepted': 'info',
  'Design Error': 'bad',
  // a Run of code with endpoints still to write (API JUDGE.md 5.8): nothing that ran failed, so it is neither red nor green
  Incomplete: 'neutral',
}
// a verdict this build does not know is grey, never green: an unknown word must not look like success
export const toneOf = (verdict) => TONES[verdict] || 'muted'

export const STAGES = ['Compile', 'Wiring', 'Correctness', 'Scale']

// ---- the goal a failed design breaks (K4) ----

// Why the goals in words: "Design Error" or "Doesn't Scale" names what went wrong, not what the design was asked to do; one line under it ties the verdict to
// the requirement, so the reader knows what "fixed" looks like before reading the details
export const GOALS = Object.freeze({
  wiring: 'Every function needs a path from its caller through a server to a store',
  scale: 'The design must hold 2x the peak',
  fault: 'The design must keep working when one part fails',
})

// The goal line for a failed HLD (design-only) result, or null. Chosen by where it failed: Not Fault Tolerant is a failure test (its stage is also 'scale', so
// the verdict decides), any other scale failure is load, and the design/wiring/canvas stages are the path rule. A passed or code-judged result gets none.
export const goalOf = (result) => {
  if (!result || !result.hld || result.verdict === 'Design Accepted' || result.verdict === 'Accepted') return null
  if (result.verdict === 'Not Fault Tolerant') return GOALS.fault
  if (result.verdict === "Doesn't Scale" || result.stage === 'scale') return GOALS.scale
  if (result.verdict === 'Design Error' || ['design', 'wiring', 'canvas'].includes(result.stage)) return GOALS.wiring
  return null
}

// The stage row: for each stage, 'pass', 'fail' or 'none' (not reached, or not judged). Read from the verdict and the stage the judge stopped at (JUDGE.md 7.1).
export const stagesOf = (result) => {
  const none = ['none', 'none', 'none', 'none']
  if (!result || result.stage === 'canvas') return none
  // an HLD result (a design with no code) reached no code stage; only its scale tests ran
  if (result.hld) return ['none', 'none', 'none', result.verdict === 'Design Accepted' ? 'pass' : result.stage === 'scale' ? 'fail' : 'none']
  const wrongCode = ['Wrong Answer', 'Runtime Error', 'Time Limit Exceeded', 'Memory Limit Exceeded'].includes(result.verdict)
  let states
  if (result.verdict === 'Compile Error') states = ['fail', 'none', 'none', 'none']
  else if (result.verdict === 'Wiring Error') states = ['pass', 'fail', 'none', 'none']
  // Incomplete is only reached when the code that is written compiled and wired; the correctness tests that could run did not fail
  else if (result.verdict === 'Incomplete') states = ['pass', 'pass', 'none', 'none']
  else if (wrongCode) states = ['pass', 'pass', 'fail', 'none']
  else if (result.stage === 'scale') states = ['pass', 'pass', 'pass', 'fail']
  else if (result.verdict === 'Accepted') states = ['pass', 'pass', 'pass', result.scale && result.scale.tests && result.scale.tests.length ? 'pass' : 'none']
  else return none
  return states
}

// Why this rebuilds every row: a result must never show anything of a hidden test but its title and status (JUDGE.md 7.2). Run never runs one, but this is the
// one place the console reads results through, so a hidden row can never leak its message, diff or log whatever sent it.
export const visibleRows = (result) =>
  ((result && result.results) || []).map((r) => (r.hidden ? { id: r.id, title: r.title, status: r.status, hidden: true } : r))

export const failedRow = (result) => visibleRows(result).find((r) => r.status === 'failed' && !r.hidden) || null

// ---- output against expected, with the differing fields highlighted ----

const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v)
// Why not ===: values are JSON, so objects and lists compare by content
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)
// the judge's matchers in an expected value ("$str", "$any"): the diff cannot tell whether they matched, so they are never highlighted as different on their own
const isMatcher = (v) => typeof v === 'string' && v.startsWith('$')

// Lines for one side: one per field when the value is an object, else a single line. `other` is the other side, to mark the fields that differ.
export const fieldLines = (value, other) => {
  if (!isObj(value)) return [{ key: null, text: JSON.stringify(value), differs: !isMatcher(value) && !same(value, other) }]
  return Object.keys(value).map((key) => {
    const mine = value[key]
    const theirs = isObj(other) ? other[key] : undefined
    const differs = !isObj(other) || !(key in other) || (!isMatcher(mine) && !isMatcher(theirs) && !same(mine, theirs))
    return { key, text: JSON.stringify(mine), differs }
  })
}

// Why: a call that ended in a UserError the test did not expect has its own wording from the judge; a field-by-field diff of {"error": ...} against the
// expected record would hide that sentence (FRONTEND.md 7.2)
export const isUnexpectedUserError = (failure) =>
  !!failure && isObj(failure.got) && 'error' in failure.got && !(isObj(failure.expected) && 'error' in failure.expected)

// ---- the reader's files and lines ----

// A place in a file as the judge reports it: { file, line }, or [file, line] on a wrong answer's `at`
export const placeOf = (at) => {
  if (Array.isArray(at) && typeof at[0] === 'string' && Number.isInteger(at[1])) return { file: at[0], line: at[1] }
  if (at && typeof at.file === 'string' && Number.isInteger(at.line)) return { file: at.file, line: at.line }
  return null
}

// The last frame of a traceback is where the reader's code stopped
export const lastPlace = (traceback) => (traceback && traceback.length ? placeOf(traceback[traceback.length - 1]) : null)

// Why 64 KB: the server cuts a log there (JUDGE.md 7.2), so the console shows the same text; the cut is said, not silent
const LOG_LIMIT = 64 * 1024
export const clipLog = (log) => (typeof log === 'string' && log.length > LOG_LIMIT ? `${log.slice(0, LOG_LIMIT)}\n… (cut at 64 KB)` : log || '')

// ---- the two groups of tests (JUDGE.md 8.9) ----

// Why a table: the page shows the problem's own tests and the generic ones (restart, cache flush, retry, duplicate delivery, the scale defaults, chaos) apart, in this order
export const GROUPS = [
  { id: 'problem', title: 'Problem' },
  { id: 'generic', title: 'Generic' },
]
// Why anything that is not "generic" is the problem's: a result stored before the judge sent `group` has none, and its tests are the problem's own
export const groupOf = (test) => (test && test.group === 'generic' ? 'generic' : 'problem')
// true when any test of the result, a correctness row or a scale test, is generic: the groups are only worth headings then
export const hasGenericTests = (result) => [...((result && result.results) || []), ...((result && result.scale && result.scale.tests) || [])].some((t) => groupOf(t) === 'generic')
// the rows split by group, each kept in the judge's order
export const groupedRows = (rows) => Object.fromEntries(GROUPS.map((g) => [g.id, rows.filter((r) => groupOf(r) === g.id)]))

// ---- the scale figures ----

export const percent = (busy) => `${Math.round(busy * 100)} %`

// The scale tests of a result, by kind, so the console shows the peak load, the stress score and the failure tests in their own blocks
export const scaleBlocks = (result, group = null) => {
  const tests = ((result && result.scale && result.scale.tests) || []).filter((t) => group === null || groupOf(t) === group)
  // Why chaos with failure: both end as Not Fault Tolerant and both are told by a title, a status and the judge's sentence; the series of a chaos test is drawn by the Metrics tab
  return { load: tests.filter((t) => t.kind === 'load'), stress: tests.filter((t) => t.kind === 'stress'), failure: tests.filter((t) => t.kind === 'failure' || t.kind === 'chaos') }
}

// ---- the canvas overlay (FRONTEND.md 5.5) ----

// Why 0.7: the judge's own "under 70 %" band (JUDGE.md 8.3.1) is where a part stops being comfortable, so that is where it turns amber
const HOT = 0.7
const statusOfBusy = (busy) => (busy >= 1 ? 'overloaded' : busy >= HOT ? 'hot' : 'ok')

// Why a helper: both canvases draw one overlay, and with Traffic on they must swap the same thing (the parts' load colours for the verdict's failure colours), so the
// choice lives here once. Traffic is only possible when the overlay carries load figures; without them the overlay is returned as it is.
export const drawnOverlay = (overlay, traffic) => (traffic && overlay && overlay.traffic ? { ...overlay, nodes: overlay.traffic.nodes } : overlay)

// What the canvas draws after a Run, in the shape the editors already read (nodes by id with a status and a utilisation, arrows, clients), plus `missing`: the
// arrows a Wiring Error says are not there, as [from, to] pairs, and `traffic`: every part's measured peak load in the shape of `nodes` (null when the Run had no scale figures, so
// the Traffic button stays disabled). A failed part is coral ('overloaded' is the engine's word for the coral look), a part that is
// busy at the peak amber, a healthy one green.
export const overlayOf = (result, doc) => {
  const ids = new Set(doc.nodes.map((n) => n.id))
  const nodes = {}
  const missing = []
  const flag = (id) => {
    if (ids.has(id)) nodes[id] = { ...(nodes[id] || {}), status: 'overloaded' }
  }
  if (!result || result.stage === 'canvas') return { nodes, edges: [], clients: {}, missing, traffic: null }

  // the figures of the peak, when the design got as far as the scale stage
  // Why `load` is kept apart from `nodes`: a verdict's failure flags below overwrite `nodes`, but the Traffic view wants every part's load as measured
  const peak = scaleBlocks(result).load[0]
  const load = {}
  if (peak && Array.isArray(peak.parts) && !(result.scale && result.scale.bands)) {
    for (const p of peak.parts) if (ids.has(p.part) && Number.isFinite(p.busy)) load[p.part] = { status: statusOfBusy(p.busy), utilisation: p.busy }
    Object.assign(nodes, load)
  }
  // the parts the judge names: a scale failure's parts, a wiring error's two parts and its missing arrow
  for (const id of result.parts || []) flag(id)
  for (const e of result.errors || []) {
    // Why the message is read too: a wiring error found while a test ran (wiring_runtime) names the parts the same way but is only a missing arrow when it says so
    const noArrow = e.code === 'wiring_arrow' || (e.code === 'wiring_runtime' && /there is no arrow/.test(e.message || ''))
    // one pair is listed once however many lines of code make the call: the arrow is drawn once
    if (noArrow && Array.isArray(e.parts) && ids.has(e.parts[0]) && ids.has(e.parts[1]) && !missing.some(([a, b]) => a === e.parts[0] && b === e.parts[1])) missing.push([e.parts[0], e.parts[1]])
    if (result.verdict === 'Wiring Error') for (const id of e.parts || []) flag(id)
    // a compile error is in one file, and the parts that run that file are where it shows
    if (result.verdict === 'Compile Error' && e.file) for (const n of doc.nodes) if (n.file === e.file) flag(n.id)
  }
  // a failed test: the parts that run the file where the code stopped
  const failed = failedRow(result)
  if (failed && failed.failure) {
    const place = lastPlace(failed.failure.error && failed.failure.error.traceback) || placeOf(failed.failure.at)
    if (place) for (const n of doc.nodes) if (n.file === place.file) flag(n.id)
  }
  return { nodes, edges: [], clients: {}, missing, traffic: Object.keys(load).length ? { nodes: load } : null }
}

// ---- the endpoints of a Run for LLD (API JUDGE.md 5.8) ----

// The words of the Incomplete verdict, plain: "Not finished: write GET /links/{code}". More than two endpoints are counted, so the heading stays one line;
// the full list is under it. A result with no `endpoints` list keeps the judge's own sentence.
export const routesToWrite = (result) => ((result && result.endpoints) || []).filter((e) => e.state === 'not_written').map((e) => `${e.method} ${e.path}`)
export const incompleteTitle = (result) => {
  const todo = routesToWrite(result)
  if (!todo.length) return 'Not finished'
  return todo.length <= 2 ? `Not finished: write ${todo.join(' and ')}` : `Not finished: ${todo.length} endpoints to write`
}

// The words a reader sees for a verdict the API sends in its own: display only, the stored verdict and its colour stay as they are.
// Why: "Design Accepted" beside a count of code tests (0 / 5) read as a half pass; the design judge ran no code, so it says what it checked.
export const VERDICT_WORDS = Object.freeze({ 'Design Accepted': 'Design checks passed' })
export const verdictWords = (verdict) => VERDICT_WORDS[verdict] || verdict

// The heading of a result: the verdict in the reader's words, except Incomplete, which is told in plain words
export const verdictTitle = (result) => (result && result.verdict === 'Incomplete' ? incompleteTitle(result) : verdictWords(result.verdict))

// The count beside the heading ("5 / 5 tests"), or null. Why null for a design result: its counts are the code's visible tests, and a design-only judge runs
// none, so "0 / 5 tests" beside a pass told the reader their design was failing five things it never tried.
export const countText = (result, submitted) => (result && result.total > 0 && !result.hld ? `${result.passed} / ${result.total} ${submitted ? 'visible tests' : 'tests'}` : null)

// The per-endpoint results of a result as a Map from "METHOD /path" to { state, passed, total }; empty when the result has none (a Run of design only, or
// another problem). Why a key of method and path: the tree's rows know an endpoint by its route, not by the judge's function name.
export const endpointStates = (result) => {
  const out = new Map()
  const list = result && Array.isArray(result.endpoints) ? result.endpoints : []
  for (const e of list) if (e && typeof e.method === 'string' && typeof e.path === 'string') out.set(`${e.method.toUpperCase()} ${e.path}`, { state: e.state, passed: e.passed || 0, total: e.total || 0 })
  return out
}

// How a state is shown: a glyph for the eye, the words for a screen reader and the title, and a class. Never colour alone.
const MARKS = {
  passed: { glyph: '✓', cls: 'lld-ok', words: 'passed' },
  failed: { glyph: '✗', cls: 'lld-bad', words: 'failed' },
  not_tested: { glyph: '·', cls: 'lld-todo', words: 'not tested' },
  not_written: { glyph: '○', cls: 'lld-todo', words: 'not written' },
}
export const endpointMark = (e) => {
  const m = MARKS[e && e.state]
  if (!m) return null
  return e.total > 0 && e.state !== 'not_written' ? { ...m, words: `${m.words}, ${e.passed} of ${e.total} tests` } : m
}

// One mark for a file from the states of its endpoints (null where there is no result): any failed endpoint makes it failed; otherwise all passed is passed;
// otherwise an endpoint still to write or to test leaves it open. Null when no endpoint of the file has a state.
export const fileState = (states) => {
  const known = states.filter(Boolean)
  if (!known.length) return null
  if (known.some((s) => s.state === 'failed')) return { state: 'failed' }
  if (known.length === states.length && known.every((s) => s.state === 'passed')) return { state: 'passed' }
  return { state: known.some((s) => s.state === 'not_written') ? 'not_written' : 'not_tested' }
}
