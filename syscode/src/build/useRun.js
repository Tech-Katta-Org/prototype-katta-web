import { useEffect, useRef, useState } from 'react'
import { startRun, waitForRun } from '../backend/engine.js'
import { addPassed, allPassed, readLast, readOpen, saveLast, saveOpen } from '../backend/designs.js'

// Why beside the hook: the problem pages and the Build pages follow the same runs, and must say the same of them

// Why from two minutes on: a heavy design takes up to five (the judge's limit), and "a minute or two" then read as a hang
const LONG = 120

export const progress = ({ state, ahead, seconds, quick }) => {
  // Why said: beside "Run is quick" a long wait read as a hang. A large design ahead takes minutes, and no time is promised
  if (state === 'waiting') return `${ahead === 1 ? 'One design is' : `${ahead} designs are`} before yours. A large one can take some minutes.`
  if (state !== 'running') return 'Sending your design.'
  const usual = quick ? 'This takes under a minute.' : 'It takes about a minute, sometimes two.'
  return `Running your design for ${seconds} s. ${seconds >= LONG ? 'Heavier designs take up to five minutes.' : usual}`
}

// Why one hook: the bar's button and the Result panel show the same run
// state: null | { state: 'sending' } | { state: 'waiting', ahead } | { state: 'running', seconds }
// A `quick` run plays only the tests in which nothing breaks, so it never counts as passed. `onDone` gets { result, quick } of each run that ends
export function useRun({ slug, version, onDone }) {
  const [state, setState] = useState(null)
  const [last, setLast] = useState(() => readLast(slug))
  const [failure, setFailure] = useState(null)
  const [saved, setSaved] = useState(true)
  const current = useRef(null)

  const follow = async (begin, text, quick = false, parts) => {
    const stop = new AbortController()
    current.current = stop
    setFailure(null)
    setState({ state: 'sending', quick })
    try {
      const id = await begin(stop.signal)
      const result = await waitForRun(id, { signal: stop.signal, onState: (now) => !stop.signal.aborted && setState({ ...now, quick }) })
      if (stop.signal.aborted) return
      const next = { text, result, ...(quick && { quick }), ...(parts && { parts }) }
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
    if (open) follow(async () => open.id, open.text, open.quick === true, open.parts)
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
    // `parts` are kept with the result, which can then tell whether the drawing is still its own (engine/belongs.js)
    submit: (text, drawing, quick = false, parts) =>
      follow(async (signal) => {
        const id = await startRun({ problem: slug, version, drawing, quick }, { signal })
        saveOpen(slug, { id, text, ...(quick && { quick }), ...(parts && { parts }) })
        return id
      }, text, quick, parts),
  }
}
