// Why this file: everything the LLD results say or work out, free of React, so it is tested in Node
import { exampleRequest } from '@renovate/judge2/lld/send.js'
import { isStale } from '@renovate/judge2/lld/sent.js'
import { stopText } from '@renovate/judge2/lld/stopText.js'
import { errorsOf, messageOf } from '@renovate/judge2/lld/view.js'
import { failureOf } from '../../judge/messages.js'
import { passedText } from '../../problem/results.js'

// Why one sentence: said for no runner and for a server without the route; the reader's next step is the same
const UNAVAILABLE = 'Submit is not available right now. Run works.'
// Why its own name: the file the judge makes itself is not in the workspace, yet a reader can open it
const MAIN = 'main.py'

// Why one sentence per way of ending: each needs a different next step from the reader. `info` is where a run too long had got to
export const endNote = (kind, again = 'Run', info) =>
  ({
    stopped: 'Stopped. Nothing was judged.',
    timeout: stopText(info, again),
    load: `Python could not load. Check your connection, then ${again} again.`,
    // Why its own sentence: which of the server's refusals it was decides what to do next (backend/lld-compile.js)
    compiler: info?.message,
    error: `The judge could not run. ${again} again, and tell us if it keeps happening.`,
  })[kind] ?? null

// What a Submit that got no verdict says. Why on top of HLD's failureOf: the same words for the same trouble, and LLD has refusals of its own
export const failureText = (error) => {
  const { status, body, sent } = error ?? {}
  // Why first: a contest's refusal brings its own sentence (contest/source.js), and HLD's panel must say the same words
  if (error?.said) return error.said
  if (status === 401) return 'Sign in to submit. Your code is kept.'
  // Why first after that: the server has the code, so trouble from here on is only about reading the result
  if (error?.earlier) return 'Your new code was not submitted, and the result of your earlier Submit could not be read. Check your connection and reload.'
  if (sent) return 'Your code was submitted, but the result could not be read. Check your connection and reload.'
  if (status === 400) return `The server did not accept this: ${body?.error ?? error.error}. Nothing was submitted.`
  if (status === 404) return UNAVAILABLE
  if (status === 409) {
    if (body?.reason === 'no_record') return 'Finish the HLD first: press Submit HLD. Nothing was submitted.'
    if (body?.reason === 'design_changed') return 'Your design changed: Submit HLD again. Your code is kept. Nothing was submitted.'
    return `${body?.message ?? 'Your drawing has not passed Submit HLD'}. Nothing was submitted.`
  }
  if (status === 413) return 'Your files are too large to submit: 64 KB a file and 200 KB together at most.'
  if (status === 503 && body?.error === 'no_runner') return UNAVAILABLE
  return failureOf(error).message
}

// Why a warning above a Submit's verdict: it may judge other code than the one on screen. `sent` is null when this browser does not know what was sent
export const otherCodeText = ({ earlier, sent }) => {
  if (earlier) return 'This is the result of an earlier Submit. Your new code was not submitted. Submit again to judge it.'
  return sent === null ? 'This result may be for other code: this browser does not know what was sent. Submit again to judge the code you have now.' : null
}

// Why: the shared rules give one example about `code` whatever the problem, so the words are ended with this endpoint's own request
export const sendNote = (note, endpoint) =>
  note.replace(/(Write it )?like \{"path": \{"code": "abc"\}\}\./, () => `Write it like ${JSON.stringify(JSON.parse(exampleRequest(endpoint)))}.`)

// Why null at 0: "0%" looks stuck while the download has not reported yet
export const loadingText = (load) => (load.state === 'loading' ? `Loading Python${load.pct ? ` (${load.pct}%)` : ''}` : null)

// Why own words: view.messageOf would send the reader to a failed test, and a run cut off by a limit has none
const LIMITS = {
  'Time Limit Exceeded': 'Your code ran longer than the judge allows. Look for a loop that never ends, then Submit again.',
  'Memory Limit Exceeded': 'Your code used more memory than the judge allows. Keep less in memory, then Submit again.',
}

// Why skipped ones are said: left out of the total, the number of tests seemed to change from one Run to the next
export const countText = (result) => {
  const of = (status) => result.results.filter((t) => t.status === status).length
  const [passed, failed, skipped] = [of('pass'), of('fail'), of('skip')]
  if (!passed && !failed) return skipped ? `${skipped} skipped` : ''
  return [`${passed} passed`, failed && `${failed} failed`, skipped && `${skipped} skipped`].filter(Boolean).join(', ')
}

// Which failed generic test repeats which of the problem's own failed tests: by the test it was made from, else by the very same error.
// A Map of generic test -> the repeated test's title
export const repeatsOf = (failed) => {
  const written = failed.filter((t) => !t.generic)
  const errorOf = (t) => t.details?.error && `${t.details.error.kind}:${t.details.error.message}`
  const out = new Map()
  for (const test of failed.filter((t) => t.generic)) {
    const from = /^(?:set-up of )?(L-\S+)$/.exec(test.details?.source ?? '')?.[1]
    const error = errorOf(test)
    const same = written.find((t) => t.id === from) ?? (error ? written.find((t) => errorOf(t) === error) : undefined)
    if (same) out.set(test, same.title)
  }
  return out
}

// Why from the summary: the judge writes a skipped visible test as "title: reason", and gives no reason for a hidden one
export const skipReason = (test) => (test.summary?.startsWith(`${test.title}: `) ? test.summary.slice(test.title.length + 2) : '')

// Why short forms: the row has one line beside the title; the whole sentence shows when the row is opened
export const skipShort = (reason) => {
  const missing = /^(?:your|the) design has no (.+)$/.exec(reason)
  if (missing) return `no ${missing[1]}`
  if (reason.startsWith('skipped for this problem: ')) return 'not used for this problem'
  if (/ is not written yet$/.test(reason) || reason === 'checked on Submit') return reason
  return reason ? 'nothing to test it with' : ''
}

// Why the number and the time: two equal results look the same without them
export const stampText = (kind, stamp) => (stamp ? `${kind} ${stamp.n} at ${new Date(stamp.at).toLocaleTimeString('en-GB')}` : '')

// Why apart from view.messageOf: that speaks of a server that runs hidden tests, which is untrue without one (hiddenTests false)
export const verdictText = (result, { submitted, hiddenTests }) => {
  if (submitted && LIMITS[result.verdict] && !result.results.some((t) => t.status === 'fail')) return LIMITS[result.verdict]
  if (result.verdict !== 'Accepted') return messageOf(result, submitted)
  // the same words as HLD's verdict
  if (submitted) return passedText(hiddenTests)
  return hiddenTests ? messageOf(result, false) : ''
}

// Why the judging's own paths: the judge names files by part, the editor opens them by stored path. Null for a file the reader no longer has
export const pathIn = (file, sent, files) => {
  if (file === MAIN) return MAIN
  const path = sent?.paths && Object.hasOwn(sent.paths, file) ? sent.paths[file] : null
  return path && Object.hasOwn(files.files, path) ? path : null
}

// Why a send that did not run is read differently: its errors are the build's own, not a trace's
const sendErrorsOf = (reply) => (!reply ? [] : reply.ok ? errorsOf({ results: [{ details: { error: reply.trace?.error } }] }) : errorsOf(reply))

// Why three groups kept apart: a Run, a Submit and the newest request judge the code at different moments, and one must not overwrite another.
// The line is the file's own line: the locked settings above a file are no part of its text
export const errorGroups = ({ run, submit, replies }, files, canvas) =>
  [
    ['run', 'From Run', run.phase === 'done' ? errorsOf(run.result) : [], run.sent],
    ['submit', 'From Submit', errorsOf(submit.outcome?.result), submit.outcome?.sent],
    ['send', 'From your last request', sendErrorsOf(replies[0]?.reply), replies[0]?.sent],
  ]
    .filter(([, , list]) => list.length > 0)
    .map(([id, title, list, sent]) => ({ id, title, old: sent === null || isStale(sent, files, canvas), unknown: sent === null, list: list.map((e) => ({ ...e, path: pathIn(e.file, sent, files) })) }))

// Why counted from the groups: the number on the tab must be the rows under it
export const countErrors = (groups) => groups.reduce((n, group) => n + group.list.length, 0)

// Why one choice in one place: the tab, the screen reader line and the tests must agree on which judging is on screen.
// `busy` is what is being judged now, `ended` a sentence for a judging without a verdict, `outcome` the verdict to show
export const shownOf = ({ last, run, submit, load, runStamp }) => {
  const submitted = last === 'submit'
  const again = submitted ? 'Submit' : 'Run'
  const judging = submitted ? submit.phase === 'running' : run.phase === 'running'
  const loading = loadingText(load)
  const none = { submitted, busy: null, ended: null, failed: false, detail: '', outcome: null }
  // Why compiling wins over both: it is the first thing that happens, and Python loads beside it
  const at = (submitted ? submit.at : run.at) ?? null
  if (judging && at?.compiling) return { ...none, busy: 'compiling' }
  // Why loading wins over "running": nothing runs until Python is there
  // Why not for a Submit on the server: Python here has no part in it
  const server = submitted && Boolean(submit.server)
  // Why `at` only here: the worker names each test before it runs it
  if (judging) return { ...none, busy: loading && !server ? 'loading' : submitted ? 'submitting' : 'running', server, stage: server ? submit.stage : null, at }
  if (submitted) {
    const ended = submit.phase === 'stopped' ? (submit.failure?.message ?? endNote('stopped')) : (submit.failure?.message ?? null)
    return { ...none, ended, failed: submit.phase === 'failed', outcome: submit.outcome }
  }
  if (run.phase === 'done') return { ...none, outcome: { result: run.result, sent: run.sent, saved: true, ...(runStamp && { stamp: runStamp }) } }
  // Why no detail for a failed load: it is the browser's own "Failed to fetch", and the sentence already says what to do
  // Why a load failure shows before any press: the reader should not learn it only after pressing Run
  const kind = run.phase === 'idle' ? (load.state === 'failed' ? 'load' : null) : run.phase
  return { ...none, ended: endNote(kind, again, run), failed: Boolean(kind) && kind !== 'stopped', detail: (kind === 'error' && run.message) || '' }
}
