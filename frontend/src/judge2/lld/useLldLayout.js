// useLldLayout: connects lldLayout.js's rules to the reader: the stored value (tk-lld-layout) and its actions. It holds no rules of its own.
import { useCallback, useEffect, useRef, useState } from 'react'
import { DEFAULT_LLD_LAYOUT, LLD_LAYOUT_KEY, parseLldLayout, serializeLldLayout, setPanelHeight, setPanelOpen, setWidth, toggleView } from '../../problem/lldLayout.js'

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
    return s ? parseLldLayout(s.getItem(LLD_LAYOUT_KEY)) : DEFAULT_LLD_LAYOUT
  } catch {
    return DEFAULT_LLD_LAYOUT
  }
}

// why a delay: a resize drag changes the value on every pointer move, and one write at the end is enough
const SAVE_AFTER_MS = 250

export const useLldLayout = () => {
  const [layout, setLayout] = useState(readStored)
  const timer = useRef(0)
  useEffect(() => {
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => {
      const s = store()
      try {
        if (s) s.setItem(LLD_LAYOUT_KEY, serializeLldLayout(layout))
      } catch {
        /* quota or blocked: the layout lasts for this visit */
      }
    }, SAVE_AFTER_MS)
    return () => window.clearTimeout(timer.current)
  }, [layout])

  const press = useCallback((view) => setLayout((l) => toggleView(l, view)), [])
  // a phone's drawer is not remembered (it is closed on each visit), so it only chooses the view
  const pick = useCallback((view) => setLayout((l) => (l.view === view ? l : { ...l, view })), [])
  const resize = useCallback((view, rem) => setLayout((l) => setWidth(l, view, rem)), [])
  const resizePanel = useCallback((rem) => setLayout((l) => setPanelHeight(l, rem)), [])
  const panelOpen = useCallback((open) => setLayout((l) => setPanelOpen(l, open)), [])
  // show a view without toggling it: a Run's result, a Submit's progress
  const show = useCallback((view) => setLayout((l) => (l.open && l.view === view ? l : { ...l, view, open: true })), [])
  return { layout, press, pick, show, resize, resizePanel, panelOpen }
}
