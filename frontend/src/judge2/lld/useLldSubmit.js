// useLldSubmit: Submit for LLD: save, send, wait for the verdict, and the newest result again after a reload. The rules are in submit.js.
import { useCallback, useEffect, useRef, useState } from 'react'
import * as api from '../../api.js'
import { submitProblem } from './model.js'
import { afterReload, pollSubmission, rememberSubmit, submitBody, submitErrorText } from './submit.js'
import { isStale, sentOf } from './sent.js'

// Why bounded: the files go in the request itself, so a save that hangs must not hold the Submit back
const SAVE_WAIT_MS = 4000
const IDLE = { phase: 'idle' }

// `save` flushes the workspace to the server; `inputNow` gives the judge's input of the design as it is now; `latest` is a ref to the newest drawing,
// files and canvas text; `ready` once every part has its file, which is when a stored result can be compared with the design; onSolved(at) marks the lists, `at` the server's time of the pass or null
export const useLldSubmit = ({ slug, signedIn, userId, save, inputNow, latest, ready, onSolved }) => {
  // { phase: 'idle' | 'sending' | 'waiting' | 'done' | 'error', submission, result, sent, from, message }
  const [state, setState] = useState(IDLE)
  const [solved, setSolved] = useState(false)
  // Why refs: a second press must send nothing, and a late answer for another account or problem must not land
  const busy = useRef(false)
  const gen = useRef(0)
  const stopPoll = useRef(null)
  const solvedRef = useRef(onSolved)
  solvedRef.current = onSolved

  // Why the time comes from the caller: only the server knows when an earlier pass happened
  const markSolved = useCallback((at) => {
    setSolved(true)
    solvedRef.current?.(at)
  }, [])

  // Follows one queued or running Submit to its verdict. `more` is kept on the state: what was sent, or what is known about it
  const follow = useCallback((submission, more) => {
    const my = gen.current
    stopPoll.current?.()
    busy.current = true
    setState({ phase: 'waiting', submission, ...more })
    stopPoll.current = pollSubmission({
      read: () => api.getLldSubmission(slug, submission.id),
      onRow: (answer) => {
        if (my !== gen.current) return
        const done = answer.submission.status === 'done'
        if (done) busy.current = false
        if (done && answer.submission.passed) markSolved(answer.submission.finishedAt)
        setState({ phase: done ? 'done' : 'waiting', submission: answer.submission, result: answer.result, ...more })
      },
      onFail: (err) => {
        if (my !== gen.current) return
        busy.current = false
        setState({ phase: 'error', message: err.status === 401 ? submitErrorText(err) : 'Could not read the verdict. Your Submit is stored: reload the page to see it.' })
      },
    })
  }, [slug, markSolved])

  // The newest Submit, read when the screen opens: after a reload its result (or its waiting) is still here
  const readNewest = useCallback(async () => {
    const my = gen.current
    let answer
    try {
      answer = await api.getLldLatest(slug)
    } catch {
      return
    }
    // Why not over a Submit made meanwhile: that one is newer than this read
    if (my !== gen.current || busy.current) return
    const { submission, result } = answer
    // Why only a passed row's time: a newer failed Submit does not say when the problem was solved
    if (answer.solved) markSolved(submission?.passed ? submission.finishedAt : null)
    if (!submission) return
    const more = { from: 'earlier' }
    if (submission.status !== 'done') follow(submission, more)
    else setState((s) => (s.phase === 'idle' ? { phase: 'done', submission, result, ...more } : s))
  }, [slug, follow, markSolved])

  useEffect(() => {
    gen.current += 1
    busy.current = false
    setState(IDLE)
    setSolved(false)
    if (signedIn) void readNewest()
    return () => {
      gen.current += 1
      stopPoll.current?.()
    }
  }, [signedIn, userId, readNewest])

  // For a result read from the server: is it for the design as it is now? Why once, when the files are there: from then on `sent` is compared like any other
  useEffect(() => {
    if (!ready || state.phase !== 'done' || state.from !== 'earlier' || state.match) return
    const input = inputNow()
    if (!input) return
    const sent = sentOf(input)
    const match = afterReload(window.localStorage, slug, userId, state.submission.id, sent)
    setState((s) => (s.submission?.id === state.submission.id ? { ...s, match, sent: match === 'same' ? sent : null } : s))
  }, [ready, state.phase, state.from, state.match, state.submission, inputNow, slug, userId])

  const submit = useCallback(async () => {
    if (busy.current || !signedIn) return
    const input = inputNow()
    if (!input) return setState({ phase: 'error', message: 'Your files are still being made. Submit again in a moment.' })
    const problem = submitProblem(input)
    if (problem) return setState({ phase: 'error', message: `${problem.replace(/\.$/, '')}. Nothing was submitted.` })
    busy.current = true
    const my = gen.current
    stopPoll.current?.()
    setState({ phase: 'sending' })
    const sent = sentOf(input)
    let timer
    try {
      await Promise.race([Promise.resolve(save()).catch(() => {}), new Promise((done) => { timer = setTimeout(done, SAVE_WAIT_MS) })])
      clearTimeout(timer)
      if (my !== gen.current) return undefined
      const { submission } = await api.postLldSubmission(slug, submitBody(input, latest.current.design))
      if (my !== gen.current) return undefined
      rememberSubmit(window.localStorage, slug, userId, { id: submission.id, sent })
      follow(submission, { sent })
    } catch (err) {
      if (my !== gen.current) return undefined
      busy.current = false
      setState({ phase: 'error', message: submitErrorText(err) })
      // another tab's Submit is in the line: show that one instead of only refusing
      if (err.error === 'submission_pending') void readNewest()
    }
    return undefined
  }, [signedIn, inputNow, latest, save, slug, userId, follow, readNewest])

  return { ...state, solved, submit, busy: state.phase === 'sending' || state.phase === 'waiting' }
}

// Whether the shown result is for another design than the one on screen: true after an edit, or after a reload that found other files
export const submitStale = (state, files, canvas) => (state.phase === 'done' || state.phase === 'waiting') && (state.match === 'changed' || isStale(state.sent, files, canvas))
