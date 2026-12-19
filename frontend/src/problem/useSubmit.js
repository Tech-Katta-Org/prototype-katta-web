// useSubmit: the page's Submit (FRONTEND.md 7.3) and the reader's submissions list (7.4) as React state. It saves first, sends the design with a new clientId, follows the
// submission once a second until it is done, and keeps the last 50 for the Submissions tab. The rules (polling, wording, first Accepted) are in submit.js; this file only
// connects them to the API and to React, and makes sure a late answer from an earlier page or an earlier press can never write into the current one.
import { useCallback, useEffect, useRef, useState } from 'react'
import * as api from '../api.js'
import { isFirstAccepted, isFirstHld, newClientId, pollSubmission, submissionBody, submitErrorText } from './submit.js'

// a real timer; the poller takes it as an argument only so tests can pass a fake
const sleep = (ms) => new Promise((resolve) => window.setTimeout(resolve, ms))

const NOT_SAVED = 'Your work could not be saved yet, so it was not submitted. Check the save status below and try again.'

// `read()` returns { canvas, files, fromSolution } (the design exactly as the server stores it, and the honest mark of Copy to Canvas) (called after the save, so it is the newest); `known()` is the shared map of Accepted marks and `knownHld()` the one of HLD marks; `onAccepted(submission)`
// updates the first map and the badge, `onHldAccepted(submission)` the second (called for Design Accepted and for Accepted).
export const useSubmit = ({ slug, signedIn, saveNow, read, known, knownHld = () => ({}), onAccepted, onHldAccepted = () => {} }) => {
  const [state, setState] = useState({ phase: 'idle' })
  const [list, setList] = useState({ state: 'idle', rows: [] })
  // `generation` ends every wait that belongs to an earlier press or page; `busy` is the one-pending rule (the server also refuses a second, 429 submission_pending)
  const generation = useRef(0)
  const busy = useRef(false)
  const latest = useRef({})
  latest.current = { saveNow, read, known, knownHld, onAccepted, onHldAccepted }

  const loadList = useCallback(async () => {
    if (!signedIn) {
      setList({ state: 'idle', rows: [] })
      return []
    }
    setList((l) => ({ ...l, state: 'loading' }))
    try {
      const rows = (await api.getSubmissions(slug)).submissions || []
      setList({ state: 'ready', rows })
      return rows
    } catch (err) {
      setList({ state: 'error', rows: [], message: submitErrorText(err) })
      return []
    }
  }, [slug, signedIn])

  // follow one submission to its end, whoever started it (this press, or a run found on the list after a reload)
  const follow = useCallback(
    async (id, my) => {
      const stale = () => my !== generation.current
      try {
        const done = await pollSubmission({
          get: () => api.getSubmission(slug, id).then((r) => r.submission),
          sleep,
          isCancelled: stale,
          onUpdate: (s) => s.status !== 'done' && setState({ phase: 'waiting', id, status: s.status }),
        })
        if (!done) return
        const first = isFirstAccepted(latest.current.known(), slug, done)
        const firstHld = isFirstHld(latest.current.knownHld(), slug, done)
        if (done.verdict === 'Accepted') latest.current.onAccepted(done)
        // Why Accepted too: the server sets the HLD time on both, so the page does the same and the mark needs no reload
        if (done.verdict === 'Design Accepted' || done.verdict === 'Accepted') latest.current.onHldAccepted(done)
        setState({ phase: 'done', submission: done, first, firstHld })
        void loadList()
      } catch (err) {
        if (!stale()) setState({ phase: 'error', message: submitErrorText(err) })
      } finally {
        if (!stale()) busy.current = false
      }
    },
    [slug, loadList],
  )

  // `phase` is the half the button judged ('hld' or 'lld'), sent as the server expects
  const submit = useCallback(async (phase) => {
    if (busy.current) return
    busy.current = true
    const my = ++generation.current
    const stale = () => my !== generation.current
    setState({ phase: 'saving' })
    try {
      // Why save first: the stored files must be what is judged (FRONTEND.md 7.3). If the save did not go through, nothing is sent.
      const saved = await latest.current.saveNow()
      if (stale()) return
      if (saved && saved.unsaved) {
        setState({ phase: 'error', message: NOT_SAVED })
        busy.current = false
        return
      }
      const { submission } = await api.postSubmission(slug, submissionBody(latest.current.read(), newClientId(), phase))
      if (stale()) return
      setState({ phase: 'waiting', id: submission.id, status: submission.status })
      void loadList()
      await follow(submission.id, my)
    } catch (err) {
      if (!stale()) {
        setState({ phase: 'error', message: submitErrorText(err) })
        busy.current = false
      }
    }
  }, [slug, follow, loadList])

  // A new problem or a new reader starts clean, and the list is read once. A submission still in flight (a reload during a wait) is picked up again, so Submit stays
  // disabled for it and its result appears, instead of the reader meeting a 429 on the next press.
  useEffect(() => {
    generation.current += 1
    const my = generation.current
    busy.current = false
    setState({ phase: 'idle' })
    let live = true
    loadList().then((rows) => {
      if (!live || busy.current) return
      const flying = rows.find((r) => r.status === 'queued' || r.status === 'running')
      if (!flying) return
      busy.current = true
      setState({ phase: 'waiting', id: flying.id, status: flying.status })
      void follow(flying.id, my)
    })
    return () => {
      live = false
      generation.current += 1
    }
  }, [slug, signedIn, loadList, follow])

  const pending = state.phase === 'saving' || state.phase === 'waiting'
  return { state, list, pending, submit, reloadList: loadList }
}
