// Why a hook over feed.js: a page gets the data, the server's clock and a way to ask again, and leaves no timer behind
import { useCallback, useEffect, useRef, useState } from 'react'
import { createClock } from './clock.js'
import { createFeed } from './feed.js'

// Why the old data stays while `key` changes: the ranking's rows must not blank between pages
export function useFeed(load, plan, key) {
  const [state, setState] = useState({ data: null, error: null })
  const [clock] = useState(createClock)
  const feed = useRef(null)
  useEffect(() => {
    const current = createFeed({ load, plan, clock, onState: (patch) => setState((last) => ({ ...last, ...patch })) })
    feed.current = current
    setState((last) => ({ ...last, error: null }))
    current.reload()
    document.addEventListener('visibilitychange', current.wake)
    return () => {
      document.removeEventListener('visibilitychange', current.wake)
      current.stop()
    }
  }, [key])
  const reload = useCallback(() => feed.current.refresh(), [])
  const check = useCallback(() => feed.current.check(), [])
  return { ...state, clock, reload, check }
}
