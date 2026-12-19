// progress: the reader's ticks, fetched once per sign-in from one call (/v1/me/progress) and shared by the lists, the
// drawer and the pages, so no row ever makes a request of its own.
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import * as api from './api.js'
import { useAuth } from './auth.jsx'
import { acceptedMap, mergeAccepted } from './problem/submit.js'

const ProgressContext = createContext(null)
export const useProgress = () => useContext(ProgressContext)

// `accepted` is the judge's own record ({ slug: time }, JUDGE.md 9.2), kept apart from the ticks so that unticking Solved never removes it
// `hldAccepted` is the same for the design half ({ slug: time }): set by Design Accepted and by Accepted
const EMPTY = { articles: {}, problems: {}, accepted: {}, hldAccepted: {} }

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
      (p) => current && setProgress({ articles: p.articles || {}, problems: p.problems || {}, accepted: acceptedMap(p.accepted), hldAccepted: acceptedMap(p.hldAccepted) }),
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

  // an Accepted submission marks the problem everywhere at once (the earliest time is kept, as the server keeps the earliest Accepted): the lists, the drawer, the dashboard and the sidebar all read this shared copy
  const setAccepted = useCallback((slug, at) => {
    setProgress((p) => ({ ...p, accepted: { ...p.accepted, [slug]: p.accepted[slug] || at || new Date().toISOString() } }))
  }, [])

  // a Design Accepted (or Accepted) submission marks the design half done everywhere at once, with the earliest time kept as for Accepted
  const setHldAccepted = useCallback((slug, at) => {
    setProgress((p) => ({ ...p, hldAccepted: { ...p.hldAccepted, [slug]: p.hldAccepted[slug] || at || new Date().toISOString() } }))
  }, [])

  // Why a merged `problems`: every consumer already reads problems[slug].status, and an Accepted problem is solved there (the server ticks it too); the raw
  // ticks stay in `ticks` for the one place that edits them. Memoised so the lists do not redraw on a change they do not read.
  const value = useMemo(
    () => ({ progress: { articles: progress.articles, problems: mergeAccepted(progress.problems, progress.accepted), accepted: progress.accepted, hldAccepted: progress.hldAccepted }, setLocal, setAccepted, setHldAccepted }),
    [progress, setLocal, setAccepted, setHldAccepted],
  )
  return <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>
}
