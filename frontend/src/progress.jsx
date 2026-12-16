// progress: the reader's ticks, fetched once per sign-in from one call (/v1/me/progress) and shared by the lists, the
// drawer and the pages, so no row ever makes a request of its own.
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import * as api from './api.js'
import { useAuth } from './auth.jsx'

const ProgressContext = createContext(null)
export const useProgress = () => useContext(ProgressContext)

const EMPTY = { articles: {}, problems: {} }

export const ProgressProvider = ({ children }) => {
  const { user } = useAuth()
  const userId = user ? user.id : null
  const [progress, setProgress] = useState(EMPTY)

  useEffect(() => {
    if (!userId) {
      setProgress(EMPTY)
      return undefined
    }
    let current = true
    api.getProgress().then(
      (p) => current && setProgress({ articles: p.articles || {}, problems: p.problems || {} }),
      () => {}, // ticks are a convenience: a failure leaves the lists without ticks rather than blocking them
    )
    return () => {
      current = false
    }
  }, [userId])

  // keep the shared copy in step with what the server was just told, so the ticks change without another fetch
  const setLocal = useCallback((kind, slug, entry) => {
    setProgress((p) => {
      const next = { ...p[kind] }
      if (entry) next[slug] = entry
      else delete next[slug]
      return { ...p, [kind]: next }
    })
  }, [])

  const value = useMemo(() => ({ progress, setLocal }), [progress, setLocal])
  return <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>
}
