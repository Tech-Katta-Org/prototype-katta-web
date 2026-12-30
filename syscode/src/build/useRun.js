import { useEffect, useRef, useState } from 'react'
import { startRun, waitForRun } from '../backend/engine.js'
import { addPassed, allPassed, readLast, readOpen, saveLast, saveOpen } from '../backend/designs.js'

// Why one hook: the bar's button and the Result panel show the same run
// state: null | { state: 'sending' } | { state: 'waiting', ahead } | { state: 'running', seconds }
// A `quick` run plays only the tests in which nothing breaks, so it never counts as passed. `onDone` gets { result, quick } of each run that ends
export function useRun({ slug, version, onDone }) {
  const [state, setState] = useState(null)
  const [last, setLast] = useState(() => readLast(slug))
  const [failure, setFailure] = useState(null)
  const [saved, setSaved] = useState(true)
  const current = useRef(null)

  const follow = async (begin, text, quick = false) => {
    const stop = new AbortController()
    current.current = stop
    setFailure(null)
    setState({ state: 'sending', quick })
    try {
      const id = await begin(stop.signal)
      const result = await waitForRun(id, { signal: stop.signal, onState: (now) => !stop.signal.aborted && setState({ ...now, quick }) })
      if (stop.signal.aborted) return
      const next = { text, result, ...(quick && { quick }) }
      setLast(next)
      setSaved(saveLast(slug, next))
      if (!quick && allPassed(result)) addPassed(slug)
      onDone?.({ text, result, quick })
    } catch (error) {
      if (stop.signal.aborted) return
      setFailure(error.words ?? 'Something went wrong. Submit again.')
    }
    saveOpen(slug, null)
    setState(null)
  }

  useEffect(() => {
    const open = readOpen(slug)
    if (open) follow(async () => open.id, open.text, open.quick === true)
    // leaving the page stops the asking; the run stays noted, so coming back finds it
    return () => current.current?.abort()
  }, [slug])

  return {
    state,
    last,
    failure,
    saved,
    // the judge goes on by itself; only the asking ends
    stop: () => {
      current.current?.abort()
      saveOpen(slug, null)
      setState(null)
    },
    submit: (text, drawing, quick = false) =>
      follow(async (signal) => {
        const id = await startRun({ problem: slug, version, drawing, quick }, { signal })
        saveOpen(slug, { id, text, ...(quick && { quick }) })
        return id
      }, text, quick),
  }
}
