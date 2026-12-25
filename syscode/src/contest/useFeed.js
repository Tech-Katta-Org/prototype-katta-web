// Why a hook over feed.js: a page gets the data, the server's clock and a way to ask again, and leaves no timer behind
import { useCallback, useEffect, useRef, useState } from 'react'
import { createClock } from './clock.js'
import { createFeed } from './feed.js'

// Why the old data stays while `key` changes: the ranking's rows must not blank between pages
export function useFeed(load, plan, key) {
  const [state, setState] = useState({ data: null, error: null })
  const [clock] = useState(createClock)
  const feed = useRef(null)
  // Why kept over the feeds: a new feed whose first request fails must know that old rows are still shown, or nobody would ask again
  const has = useRef(false)
  useEffect(() => {
    const current = createFeed({
      load,
      plan,
      clock,
      shown: () => has.current,
      onState: (patch) => {
        if (patch.data) has.current = true
        setState((last) => ({ ...last, ...patch }))
      },
    })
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
