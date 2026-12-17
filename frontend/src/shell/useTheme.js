// useTheme: the reader's theme as React state, kept in tk-theme and painted on <html data-theme>. The pure rules are in
// ../theme.js; this file only connects them to localStorage, the media query and the document.
import { useCallback, useEffect, useSyncExternalStore } from 'react'
import { THEME_KEY, nextPref, normalisePref, readPref, resolveTheme, writePref } from '../theme.js'

// Our own event, because the `storage` event only fires in OTHER tabs: without it the header button and the problem page's
// copy of it would not follow each other in the same tab.
const CHANGED = 'tk-theme-change'

const subscribePref = (fn) => {
  const onStorage = (e) => (e.key === THEME_KEY || e.key === null) && fn()
  window.addEventListener(CHANGED, fn)
  window.addEventListener('storage', onStorage)
  return () => {
    window.removeEventListener(CHANGED, fn)
    window.removeEventListener('storage', onStorage)
  }
}
// Set only when storage refused the write (blocked cookies): the choice then lasts for this visit instead of the button doing nothing.
let memoryPref = null
const prefSnapshot = () => memoryPref || readPref(window.localStorage)

// "system" has to follow the device while the page is open (a laptop switching to night mode)
const DARK_QUERY = '(prefers-color-scheme: dark)'
const subscribeSystem = (fn) => {
  const mq = window.matchMedia(DARK_QUERY)
  mq.addEventListener('change', fn)
  return () => mq.removeEventListener('change', fn)
}
const systemSnapshot = () => window.matchMedia(DARK_QUERY).matches

export const useTheme = () => {
  const pref = useSyncExternalStore(subscribePref, prefSnapshot, () => 'dark')
  const systemDark = useSyncExternalStore(subscribeSystem, systemSnapshot, () => true)
  const theme = resolveTheme(pref, systemDark)

  // index.html already set the attribute before first paint; this keeps it right after a change (every consumer writes the
  // same value, which is harmless and means no single component has to be mounted for the page to follow the choice)
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
  }, [theme])

  const setPref = useCallback((next) => {
    memoryPref = writePref(window.localStorage, next) ? null : normalisePref(next)
    window.dispatchEvent(new Event(CHANGED))
  }, [])
  const toggle = useCallback(() => setPref(nextPref(pref, systemDark)), [pref, systemDark, setPref])
  return { pref, theme, setPref, toggle }
}
