// useSettings: the reader's settings (settings.js) as React state, kept in tk-settings. Every component that reads them (the editor, the top bar, the panel) sees a change at
// once, and so does the 3D engine, which listens for the same event. The rules are in ../settings.js; this file only connects them to storage and React.
import { useCallback, useSyncExternalStore } from 'react'
import { DEFAULTS, SETTINGS_EVENT, SETTINGS_KEY, normaliseSettings, readSettings, writeSettings } from '../settings.js'

// Set only when storage refused the write (blocked cookies): the choice then lasts for this visit instead of the control doing nothing.
let memory = null
// Why a cached snapshot: useSyncExternalStore compares snapshots with Object.is, and a fresh object per read would re-render forever
let cache = { text: undefined, value: DEFAULTS }

const snapshot = () => {
  if (memory) return memory
  let text = null
  try {
    text = window.localStorage.getItem(SETTINGS_KEY)
  } catch {
    text = null
  }
  if (cache.text !== text) cache = { text, value: readSettings(window.localStorage) }
  return cache.value
}

const subscribe = (fn) => {
  const onStorage = (e) => (e.key === SETTINGS_KEY || e.key === null) && fn()
  window.addEventListener(SETTINGS_EVENT, fn)
  window.addEventListener('storage', onStorage)
  return () => {
    window.removeEventListener(SETTINGS_EVENT, fn)
    window.removeEventListener('storage', onStorage)
  }
}

export const useSettings = () => {
  const settings = useSyncExternalStore(subscribe, snapshot, () => DEFAULTS)
  // one field at a time, merged into the newest copy, so two controls changing close together never overwrite each other
  const update = useCallback((patch) => {
    const next = normaliseSettings({ ...snapshot(), ...patch })
    memory = writeSettings(window.localStorage, next) ? null : next
    window.dispatchEvent(new Event(SETTINGS_EVENT))
  }, [])
  return { settings, update }
}
