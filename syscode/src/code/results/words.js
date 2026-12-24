// Why this file: everything the LLD results say or work out, free of React, so it is tested in Node
import { isStale } from '@renovate/judge2/lld/sent.js'
import { errorsOf, messageOf } from '@renovate/judge2/lld/view.js'
import { passedText } from '../../problem/results.js'

// Why a constant: said both when Submit is off and on the empty Result tab, and the two must not drift
export const SUBMIT_COMING = 'Submit for LLD is coming. Run checks the visible tests.'
// Why its own name: the file the judge makes itself is not in the workspace, yet a reader can open it
const MAIN = 'main.py'

// Why one sentence per way of ending: each needs a different next step from the reader
export const endNote = (kind, again = 'Run') =>
  ({
    stopped: 'Stopped. Nothing was judged.',
    timeout: `Stopped after 30 seconds. Look for a loop that never ends, then ${again} again.`,
    load: `Python could not load. Check your connection, then ${again} again.`,
    error: `The judge could not run. ${again} again, and tell us if it keeps happening.`,
  })[kind] ?? null

// Why null at 0: "0%" looks stuck while the download has not reported yet
export const loadingText = (load) => (load.state === 'loading' ? `Loading Python${load.pct ? ` (${load.pct}%)` : ''}` : null)

// Why apart from view.messageOf: that speaks of a server that runs hidden tests, which is untrue without one (hiddenTests false) or without Submit
export const verdictText = (result, { submitted, hiddenTests, canSubmit }) => {
  if (result.verdict !== 'Accepted') return messageOf(result, submitted)
  // Why its own words without a server: HLD's passedText promises hidden tests on sign-in, which LLD does not have yet
  if (submitted) return hiddenTests ? passedText(true) : 'Passed all visible tests.'
  return hiddenTests && canSubmit ? messageOf(result, false) : ''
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
    .map(([id, title, list, sent]) => ({ id, title, old: isStale(sent, files, canvas), list: list.map((e) => ({ ...e, path: pathIn(e.file, sent, files) })) }))

// Why counted from the groups: the number on the tab must be the rows under it
export const countErrors = (groups) => groups.reduce((n, group) => n + group.list.length, 0)

// Why one choice in one place: the tab, the screen reader line and the tests must agree on which judging is on screen.
// `busy` is what is being judged now, `ended` a sentence for a judging without a verdict, `outcome` the verdict to show
export const shownOf = ({ last, run, submit, load }) => {
  const submitted = last === 'submit'
  const again = submitted ? 'Submit' : 'Run'
  const judging = submitted ? submit.phase === 'running' : run.phase === 'running'
  const loading = loadingText(load)
  const none = { submitted, busy: null, ended: null, failed: false, detail: '', outcome: null }
  // Why loading wins over "running": nothing runs until Python is there
  if (judging) return { ...none, busy: loading ? 'loading' : submitted ? 'submitting' : 'running' }
  if (submitted) {
    const ended = submit.phase === 'stopped' ? endNote('stopped') : (submit.failure?.message ?? null)
    return { ...none, ended, failed: submit.phase === 'failed', outcome: submit.outcome }
  }
  if (run.phase === 'done') return { ...none, outcome: { result: run.result, sent: run.sent, saved: true } }
  // Why a load failure shows before any press: the reader should not learn it only after pressing Run
  const kind = run.phase === 'idle' ? (load.state === 'failed' ? 'load' : null) : run.phase
  return { ...none, ended: endNote(kind, again), failed: Boolean(kind) && kind !== 'stopped', detail: (kind === 'load' ? (run.message ?? load.message) : kind === 'error' ? run.message : '') || '' }
}
