import { useEffect, useRef, useState } from 'react'
import { startRun, waitForRun } from '../backend/engine.js'
import { addPassed, allPassed, readLast, readOpen, saveLast, saveOpen } from '../backend/designs.js'

// Why one hook: the bar's button and the Result panel show the same run
// state: null | { state: 'sending' } | { state: 'waiting', ahead } | { state: 'running', seconds }
export function useRun({ slug, version }) {
  const [state, setState] = useState(null)
  const [last, setLast] = useState(() => readLast(slug))
  const [failure, setFailure] = useState(null)
  const [saved, setSaved] = useState(true)
  const current = useRef(null)

  const follow = async (begin, text) => {
    const stop = new AbortController()
    current.current = stop
    setFailure(null)
    setState({ state: 'sending' })
    try {
      const id = await begin(stop.signal)
      const result = await waitForRun(id, { signal: stop.signal, onState: (now) => !stop.signal.aborted && setState(now) })
      if (stop.signal.aborted) return
      const next = { text, result }
      setLast(next)
      setSaved(saveLast(slug, next))
      if (allPassed(result)) addPassed(slug)
    } catch (error) {
      if (stop.signal.aborted) return
      setFailure(error.words ?? 'Something went wrong. Submit again.')
    }
    saveOpen(slug, null)
    setState(null)
  }

  useEffect(() => {
    const open = readOpen(slug)
    if (open) follow(async () => open.id, open.text)
    // leaving the page stops the asking; the run stays noted, so coming back finds it
    return () => current.current?.abort()
  }, [slug])

  return {
    state,
    last,
    failure,
    saved,
    submit: (text, drawing) =>
      follow(async (signal) => {
        const id = await startRun({ problem: slug, version, drawing }, { signal })
        saveOpen(slug, { id, text })
        return id
      }, text),
  }
}
