// submit: the pure rules of Submit for LLD (21-JUDGE-REWRITE.md section 11; backend/judge2/lld/submit): what is sent, what each refusal says, how the
// page waits for the verdict, and what the browser remembers to mark an old result. useLldSubmit.js holds the state.
import { cloudsOf, printOf } from './sent.js'

// The route's own limits (submit/limits.js), repeated because the browser cannot load the API's files
export const SUBMIT_LIMITS_TEXT = 'Submit for LLD allows 10 a minute and 100 a day.'

// The body of a Submit: the drawing as the HLD judge gets it, what each part's file is called (model.js judgeInput's `names`) and the files. Why no canvas:
// the server builds it from the drawing that passed Submit for HLD, so what is judged is that drawing and nothing else
export const submitBody = (input, drawing) => ({ drawing, names: input.names, files: input.files, ...(input.language && { language: input.language }) })

// "in 30 seconds", "in 5 minutes", "in 3 hours": a day's limit can ask for hours, which no one reads as seconds
export const waitText = (seconds) => {
  if (!Number.isFinite(seconds) || seconds <= 0) return ''
  const [n, word] = seconds < 90 ? [Math.ceil(seconds), 'second'] : seconds < 5400 ? [Math.ceil(seconds / 60), 'minute'] : [Math.ceil(seconds / 3600), 'hour']
  return ` Try again in ${n} ${word}${n === 1 ? '' : 's'}.`
}

// Why each answer of the route has its own sentence: "try again later" does not tell the reader what to change
export const submitErrorText = (err) => {
  const status = err && err.status
  const after = waitText(err && err.retryAfter)
  if (status === 0) return 'Could not reach the server, so nothing was submitted. Check your connection and press Submit for LLD again.'
  if (status === 400) return `The server did not accept this: ${err.error}. Nothing was submitted.`
  if (status === 401) return 'Your sign-in has ended. Sign in again, then press Submit for LLD.'
  if (status === 404) return 'Submit for LLD is not available for this problem yet.'
  if (status === 409) {
    const reason = err.body && err.body.reason
    if (reason === 'no_record') return 'Finish the HLD first: go back to HLD and press Submit for HLD. Nothing was submitted.'
    if (reason === 'design_changed') return 'Your design changed: Submit for HLD again. Your code is kept. Nothing was submitted.'
    return `${(err.body && err.body.message) || 'Your drawing has not passed Submit for HLD'}. Nothing was submitted.`
  }
  if (status === 413) return 'Your files are too large to submit: 64 KB a file and 200 KB together at most. Nothing was submitted.'
  if (status === 429 && err.error === 'submission_pending') return `Your last Submit for LLD is still being judged.${after}`
  if (status === 429) return `Too many Submits. ${SUBMIT_LIMITS_TEXT}${after}`
  if (status === 503) return `The judge is busy: its waiting line is full.${after} Nothing was submitted.`
  return 'The server could not take this Submit. Press Submit for LLD again.'
}

// How long to wait before each look for the verdict. Why growing: most Submits end in seconds, and a long line must not be asked every second
export const WAITS_MS = Object.freeze([800, 1200, 2000, 3000, 5000, 8000])
// Why 8 in a row: at the longest wait this is about a minute without an answer, so the page stops and says so
export const MAX_FAILS = 8
// Why these end the waiting: asking again cannot change them
const FINAL = [401, 403, 404]

// Waits for one Submit. read() answers { submission, result }; onRow(answer) on each one; onFail(err) when it gives up.
// Why it listens for the page being hidden: a tab in the background must not keep asking the server; it looks again at once on coming back.
// `doc` and the timer are injected, so these rules are tested without a browser. Returns stop().
export const pollSubmission = ({ read, onRow, onFail, doc = document, setTimer = setTimeout, clearTimer = clearTimeout }) => {
  let timer = null
  let looks = 0
  let fails = 0
  let out = false
  let stopped = false
  const stop = () => {
    stopped = true
    clearTimer(timer)
    doc.removeEventListener('visibilitychange', onVisible)
  }
  const later = (atLeast = 0) => {
    clearTimer(timer)
    if (stopped || doc.hidden) return
    timer = setTimer(look, Math.max(WAITS_MS[Math.min(looks, WAITS_MS.length - 1)], atLeast))
    looks += 1
  }
  const look = async () => {
    if (stopped || out || doc.hidden) return
    out = true
    try {
      const answer = await read()
      if (stopped) return
      fails = 0
      const done = answer.submission.status === 'done'
      if (done) stop()
      onRow(answer)
      out = false
      if (!done) later()
    } catch (err) {
      out = false
      if (stopped) return
      fails += 1
      if (FINAL.includes(err.status) || fails >= MAX_FAILS) {
        stop()
        onFail(err)
      } else later((err.retryAfter || 0) * 1000)
    }
  }
  function onVisible() {
    if (doc.hidden) return clearTimer(timer)
    looks = 0
    clearTimer(timer)
    return look()
  }
  doc.addEventListener('visibilitychange', onVisible)
  later()
  return stop
}

// The time the lists show for Solved. Why the kept one wins and "now" is never made up: opening an old result must not make an old solve look new
export const solvedTime = (kept, at) => kept || at || null

const keyOf = (slug, userId) => `tk-lld-submit:${userId}:${slug}`

// The print of what the newest Submit from this browser sent, so it can still be marked after a reload (the server keeps no code of a finished one)
export const rememberSubmit = (storage, slug, userId, { id, sent }) => {
  try {
    storage.setItem(keyOf(slug, userId), JSON.stringify({ id, print: printOf(sent), clouds: cloudsOf(sent) }))
  } catch {
    /* quota or blocked: after a reload the result just says it may not match */
  }
}

// What the result of Submit `id` says about the design now: 'same', 'changed', or 'unknown' (sent from another browser, or storage is off)
export const afterReload = (storage, slug, userId, id, now) => {
  try {
    const kept = JSON.parse(storage.getItem(keyOf(slug, userId)))
    if (!kept || kept.id !== id || !now) return 'unknown'
    // Why `clouds` may be missing: a Submit remembered before it was kept says nothing about them
    return kept.print === printOf(now) && (!kept.clouds || kept.clouds === cloudsOf(now)) ? 'same' : 'changed'
  } catch {
    return 'unknown'
  }
}
