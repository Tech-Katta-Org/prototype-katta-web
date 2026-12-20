// submit: the pure rules behind Submit, the Result tab and the Submissions tab (FRONTEND.md 7.3, 7.4). No React and no fetch (the caller passes `get` and
// `sleep` in), so the polling, the wording of every error and the reading of a stored result are unit-tested without a browser or a server.

import { verdictWords } from './result.js'

// Why one second: the spec polls once a second (JUDGE.md 10), which feels live without making a reader's open tab a load on the API
export const POLL_MS = 1000
// Why a ceiling: the lease and the watchdog (JUDGE.md 6.1) end any run as Judge Error within minutes, so a poll that outlives this has lost its row; the page then says so
export const POLL_MAX_MS = 5 * 60 * 1000

// Why a new id for each press and not one per page: the server treats a repeated clientId as the same submission (a lost response never judges twice),
// so a second press has to be a different submission. randomUUID needs a secure context, hence the fallback built from getRandomValues.
export const newClientId = (c = globalThis.crypto) => {
  if (c && typeof c.randomUUID === 'function') return c.randomUUID()
  const b = new Uint8Array(16)
  c.getRandomValues(b)
  b[6] = (b[6] & 0x0f) | 0x40
  b[8] = (b[8] & 0x3f) | 0x80
  const h = [...b].map((x) => x.toString(16).padStart(2, '0')).join('')
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`
}

// The body of a Submit: the design as the server stores it, the honest mark and this press's id. Why the flag is forced to a boolean here: the server refuses any other kind of value
// (400), and an unset flag must read as "no", never as a missing field the server could mistake for a page bug
// `phase` ('hld' or 'lld') says which half the reader is asking to be judged; left out when not given, so an older caller still sends what it always did
export const submissionBody = ({ canvas, files, fromSolution }, clientId, phase) => ({ canvas, files, fromSolution: fromSolution === true, clientId, ...(phase === 'hld' || phase === 'lld' ? { phase } : {}) })

// Which half a button judges: the design alone (HLD), or, with "Code each part" on, the code (LLD). One rule for the buttons, the shortcuts and the request.
export const phaseOf = (settings) => (settings && settings.code ? 'lld' : 'hld')

// "HLD" or "LLD" beside a verdict; empty for an old row that has no phase
export const phaseLabel = (row) => (row && row.phase === 'hld' ? 'HLD' : row && row.phase === 'lld' ? 'LLD' : '')

// Why one function: every refusal the API can give to a Submit becomes one plain sentence here, so the page never shows an error code (FRONTEND.md 7.3).
export const submitErrorText = (err) => {
  const wait = err && Number.isFinite(err.retryAfter) ? err.retryAfter : null
  const code = err && err.error
  if (!err || err.status === undefined) return 'Submit could not finish. Try again.'
  if (err.isNetwork) return 'Could not reach the server. Your work is saved on this device; try Submit again when you are online.'
  if (err.status === 401) return 'You have been signed out. Sign in to submit; your work is still here.'
  if (err.status === 429 && code === 'submission_pending') return 'One submission is still being judged. Wait for it to finish.'
  if (err.status === 429) return `You can submit 10 times a minute and 100 times a day; try again${wait !== null ? ` in ${wait} s` : ' in a little while'}.`
  if (err.status === 503) return 'The judge is busy; try again in a minute.'
  if (err.status === 409) return 'That submission was already used for another problem. Press Submit again.'
  if (err.status === 404) return 'This problem cannot be submitted yet: it has no judge.'
  if (err.status === 400 || err.status === 413) return `The server did not accept this design: ${code || 'it is too large'}. Check the canvas and your files.`
  return 'Submit failed. Try again in a moment.'
}

// Why a pure poller with injected `get` and `sleep`: the one-second loop, its stop rules and its failure counting are then tested with a fake clock.
// It keeps asking until the row is done. A failed read (network blip) is retried a few times before giving up, because the submission itself is not lost.
export const pollSubmission = async ({ get, sleep, onUpdate = () => {}, isCancelled = () => false, intervalMs = POLL_MS, maxMs = POLL_MAX_MS, maxFailures = 5 }) => {
  let waited = 0
  let failures = 0
  for (;;) {
    if (isCancelled()) return null
    try {
      const s = await get()
      failures = 0
      if (isCancelled()) return null
      onUpdate(s)
      if (s.status === 'done') return s
    } catch (err) {
      // a 404 means the row is gone (account deleted, trimmed); retrying cannot bring it back
      if (err && (err.status === 404 || err.status === 401)) throw err
      failures += 1
      if (failures >= maxFailures) throw err
    }
    if (waited >= maxMs) throw Object.assign(new Error('timeout'), { status: 504, error: 'timeout' })
    await sleep(intervalMs)
    waited += intervalMs
  }
}

// The word shown while waiting: "Queued" then "Running" (FRONTEND.md 7.3); the first poll's answer is not known yet, so "Queued" is the honest start
export const waitingText = (status) => (status === 'running' ? 'Running' : 'Queued')

// Why Submit is disabled in these cases: one pending at a time (the server refuses a second with 429 anyway), nothing to judge before the workspace is open, and
// signed out the button is the way to sign in instead (handled by the caller), so `signedIn` is not a reason to disable.
export const submitDisabled = ({ ready, pending }) => !ready || pending

// ---- reading a submission ----

// Verdicts with no result to show (the run never judged the design): the hidden line would say nothing true for them
const UNJUDGED = new Set(['Judge Error', 'Judge Timeout'])

// What the Result tab says about the hidden tests (FRONTEND.md 7.3, JUDGE.md 7.2): "all passed", only the first failed title, or "not run" when the judge stopped
// before them (a visible test failed, or the design did not compile or wire). Never a count and never a message: the server sends none, and this does not look for one.
export const hiddenSummary = (s) => {
  if (!s || UNJUDGED.has(s.verdict)) return { kind: 'none', text: '' }
  if (s.hiddenPassed === true) return { kind: 'passed', text: 'All hidden tests passed' }
  const hiddenFailure = s.failed && s.failed.hidden ? s.failed : null
  const row = (s.results || []).find((r) => r.hidden && r.status === 'failed')
  const found = hiddenFailure || row
  if (found && found.title) return { kind: 'failed', text: `Hidden test failed: ${found.title}`, title: found.title }
  // A result that itself lists hidden tests (a design Submit lists its hidden load and failure tests) did run them, so "not run" would contradict the list below it.
  // Why it says nothing then: the list already tells each test's own result.
  if (listsHiddenTests(s)) return { kind: 'none', text: '' }
  return { kind: 'notrun', text: 'Hidden tests not run' }
}

// Whether the result shows its hidden tests to the reader, so that "not run" would contradict what is drawn: only the hidden scale tests are drawn (TestResult's Scale
// block; hidden correctness rows are filtered out after a Submit), and only counts when none of them was skipped. Why the skipped check: a failed code Submit stops
// before the hidden tests, marks them skipped, and the reader must still be told they were not run.
export const listsHiddenTests = (s) => {
  const hidden = s && s.scale && Array.isArray(s.scale.tests) ? s.scale.tests.filter((t) => t && t.hidden) : []
  const rows = s && Array.isArray(s.results) ? s.results.filter((r) => r && r.hidden) : []
  return hidden.length > 0 && ![...hidden, ...rows].some((t) => t.status === 'skipped')
}

// What a list row says about the hidden tests: a row carries only `hiddenPassed` (the failed title is in the stored result, one click away), so it can say passed or not, and
// nothing for a row still in flight or one the judge never judged
export const rowHidden = (row) => {
  if (row.status !== 'done' || UNJUDGED.has(row.verdict)) return ''
  return row.hiddenPassed === true ? 'hidden: passed' : 'hidden: not passed'
}

// the stress score of a submission row ({ maxRps, headroom, atLeastMax, bottleneck }) as one phrase for the list; null while there is none
export const scoreText = (score) => {
  if (!score || typeof score.headroom !== 'number') return ''
  if (score.headroom <= 0) return 'below the peak'
  return `${score.atLeastMax ? 'at least ' : ''}${score.headroom} × the peak`
}

// "12 Dec, 14:05"; empty when the server's time cannot be read, so a row never says "Invalid Date"
export const whenText = (iso) => {
  const d = iso ? new Date(iso) : null
  return d && !Number.isNaN(d.getTime()) ? d.toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : ''
}

// The submissions list: the rows the server sent, newest first, with a row still in flight shown as Queued or Running rather than a blank verdict
export const rowVerdict = (row) => (row.status === 'done' ? verdictWords(row.verdict || 'Unknown') : waitingText(row.status))

// "7 / 8 visible" for a row; empty for a row that is still in flight (the server sends null counts then)
// (a design-only verdict ran no code, so it has no count: see result.js countText)
export const visibleCount = (row) => (row.verdict !== 'Design Accepted' && Number.isInteger(row.passed) && Number.isInteger(row.total) ? `${row.passed} / ${row.total}` : '')

// Why the first Accepted only: a later Accepted is not news. `known` is the shared map of Accepted marks the page already holds.
export const isFirstAccepted = (known, slug, submission) => Boolean(submission) && submission.verdict === 'Accepted' && !(known && known[slug])

// Why its own first-time rule: the HLD mark is news only the first time, whether the design passed (Design Accepted) or the whole problem did (Accepted sets it too)
export const isFirstHld = (hldKnown, slug, submission) => Boolean(submission) && (submission.verdict === 'Design Accepted' || submission.verdict === 'Accepted') && !(hldKnown && hldKnown[slug])

// Why hidden once Accepted: the HLD mark is the smaller win, so a solved problem shows Solved only (the server sets the HLD time on Accepted too)
export const hldDone = (hldAccepted, accepted, slug) => Boolean(hldAccepted && hldAccepted[slug]) && !(accepted && accepted[slug])

// Where the progress map gets its Accepted marks from: the server's `accepted: { slug: time }`, or nothing
export const acceptedMap = (raw) => (raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {})

// Why merge into the ticks: every list, the drawer, the dashboard and the sidebar already read `problems[slug].status`; an Accepted problem reads as solved there
// (the server ticks it too), with `accepted: true` so a place that can say the word does. The Accepted mark wins over a missing or removed tick (JUDGE.md 9.2).
export const mergeAccepted = (ticks, accepted) => {
  const out = { ...ticks }
  for (const [slug, at] of Object.entries(accepted)) out[slug] = { ...(out[slug] || {}), status: 'solved', at: (out[slug] && out[slug].at) || at, accepted: true }
  return out
}

// A stored canvas as words, for the read-only view of an old submission: every part by its label (else its component's title) and every arrow as "A calls B". No drawing,
// so it needs neither the 3D engine nor the editor, and a screen reader gets the same design a sighted reader sees.
export const canvasSummary = (canvas, titleOf) => {
  const nodes = (canvas && Array.isArray(canvas.nodes) ? canvas.nodes : [])
  const edges = (canvas && Array.isArray(canvas.edges) ? canvas.edges : [])
  const nameOf = (id) => {
    const n = nodes.find((x) => x.id === id)
    return n ? n.label || titleOf(n.component) : id
  }
  return {
    parts: nodes.map((n) => ({ id: n.id, name: n.label || titleOf(n.component), kind: titleOf(n.component) })),
    arrows: edges.map((e) => `${nameOf(e.from)} calls ${nameOf(e.to)}`),
  }
}
