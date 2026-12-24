// Why one hook: every read through the seam has the same loading, error and "Try again" states
import { useEffect, useState } from 'react'

// `load` is called again when `key` changes or on retry
export function useLoad(load, key) {
  const [state, setState] = useState({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    // an answer that arrives after the reader moved on is dropped
    let live = true
    setState({ status: 'loading' })
    load().then(
      (data) => live && setState({ status: 'ready', data }),
      (error) => live && setState({ status: 'error', code: error?.status, error: error?.error ?? 'Something went wrong.' }),
    )
    return () => {
      live = false
    }
  }, [key, attempt])
  return { ...state, retry: () => setAttempt((n) => n + 1) }
}
