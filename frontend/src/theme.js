// theme: the pure rules for tk-theme (dark | light | system, dark by default as on tech.katta.cc and LeetCode). No React and no
// DOM at import time, so the unit tests run them under plain Node. The tiny script in index.html repeats resolveTheme by hand
// (it must run before any bundle loads); a unit test runs that script against these rules so the two cannot drift.

export const THEME_KEY = 'tk-theme'
export const PREFS = Object.freeze(['dark', 'light', 'system'])

// Anything stored that is not one of the three (an old value, a hand edit) means "never chosen", which is dark.
export const normalisePref = (value) => (PREFS.includes(value) ? value : 'dark')

// the theme actually painted: system follows the device, and only then
export const resolveTheme = (pref, systemDark) => {
  const p = normalisePref(pref)
  if (p === 'system') return systemDark ? 'dark' : 'light'
  return p
}

// The header button cycles dark -> light (FRONTEND.md 3.2). From "system" it flips what is on screen, so one press always
// changes the page. The switch is the only theme control (owner, 2026-12-19), so a stored "system" lasts until the reader presses it.
export const nextPref = (pref, systemDark) => (resolveTheme(pref, systemDark) === 'dark' ? 'light' : 'dark')

// storage can throw (blocked cookies, private modes); a reader without storage simply gets the default each visit
export const readPref = (storage) => {
  try {
    return normalisePref(storage.getItem(THEME_KEY))
  } catch {
    return 'dark'
  }
}
// false when storage refused, so the caller can keep the choice in memory for this visit instead of ignoring the click
export const writePref = (storage, pref) => {
  try {
    storage.setItem(THEME_KEY, normalisePref(pref))
    return true
  } catch {
    return false
  }
}
