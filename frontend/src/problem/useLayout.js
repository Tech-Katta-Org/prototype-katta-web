// useLayout: connects layout.js's pure rules to the reader: the stored value (tk-layout), full size with Esc, and whether the screen is narrow enough to
// stack the panels (FRONTEND.md 4.1). It holds no rules of its own.
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { DEFAULT_LAYOUT, LAYOUT_KEY, NARROW, openForFull, parseLayout, resetLayout, serializeLayout, toggleFold, toggleFull } from './layout.js'

// localStorage can throw (private mode); the layout then simply lasts for the visit.
const store = () => {
  try {
    return window.localStorage
  } catch {
    return null
  }
}
const readStored = () => {
  const s = store()
  try {
    return s ? parseLayout(s.getItem(LAYOUT_KEY)) : DEFAULT_LAYOUT
  } catch {
    return DEFAULT_LAYOUT
  }
}

// How long after the last change the layout is written: a divider drag changes it on every pointer move, and one write at the end is enough.
const SAVE_AFTER_MS = 250

const QUERY = `(max-width: ${NARROW - 1}px)`
const subscribeNarrow = (fn) => {
  const mq = window.matchMedia(QUERY)
  mq.addEventListener('change', fn)
  return () => mq.removeEventListener('change', fn)
}
// narrow = the stacked layout. The server render value is false (wide), though this app is client-only.
export const useNarrow = () => useSyncExternalStore(subscribeNarrow, () => window.matchMedia(QUERY).matches, () => false)

export const useLayout = () => {
  const [layout, setLayout] = useState(readStored)
  const [full, setFull] = useState(null)
  const narrow = useNarrow()
  const timer = useRef(0)

  // write the layout shortly after it stops changing
  useEffect(() => {
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => {
      const s = store()
      try {
        if (s) s.setItem(LAYOUT_KEY, serializeLayout(layout))
      } catch {
        /* quota or blocked: the layout lasts for this visit */
      }
    }, SAVE_AFTER_MS)
    return () => window.clearTimeout(timer.current)
  }, [layout])

  // Esc leaves full size (spec 4.1). Only while a panel is full, so Esc keeps its other jobs (closing the drawer, a card) the rest of the time.
  useEffect(() => {
    if (!full) return undefined
    // Why the check: the canvas uses the first Esc to close its panel or drop its selection, and only the next one leaves full size
    const onKey = (e) => e.key === 'Escape' && !e.defaultPrevented && setFull(null)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [full])

  // Narrow screens have no full size or folding (the column scrolls), so a full size left over from a wide window must not hide panels there.
  const effectiveFull = narrow ? null : full

  const fold = useCallback((panel) => {
    setLayout((l) => toggleFold(l, panel))
  }, [])
  const toggleFullSize = useCallback((panel) => {
    setLayout((l) => openForFull(l, panel))
    setFull((f) => toggleFull(f, panel))
  }, [])
  const reset = useCallback(() => {
    setLayout(resetLayout())
    setFull(null)
  }, [])
  const setH = useCallback((h) => setLayout((l) => (l.h === h ? l : { ...l, h })), [])
  const setV = useCallback((v) => setLayout((l) => (l.v === v ? l : { ...l, v })), [])
  return { layout, full: effectiveFull, narrow, fold, toggleFullSize, reset, setH, setV }
}
