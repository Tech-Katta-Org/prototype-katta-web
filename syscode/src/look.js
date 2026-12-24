// Why this file: light or dark follows the system until the visitor picks one, and the pick is remembered
import { readText, writeText } from './backend/store.js'

const KEY = 'look'
// the query that both the first paint and the live follow use
const DARK = '(prefers-color-scheme: dark)'
// only these two strings count; anything else in storage is ignored
const isLook = (value) => value === 'light' || value === 'dark'
// the pick of this visit, kept in memory so it holds even when storage refuses it
let picked = null

// Why: one answer to "did the visitor choose?", for the first look and for system changes
const chosen = () => picked ?? readText(KEY, isLook, null)

// Why: the same rule as the inline script of index.html
export const currentLook = () => chosen() ?? (matchMedia(DARK).matches ? 'dark' : 'light')

// Why: the tokens of theme.css hang off this attribute
const apply = (look) => {
  document.documentElement.dataset.look = look
  return look
}

// Why: flips what is on screen, not what is stored, so the button always does what it shows
export function toggleLook() {
  picked = document.documentElement.dataset.look === 'dark' ? 'light' : 'dark'
  writeText(KEY, picked)
  return apply(picked)
}

// Why: a visitor who never chose should see the page change with the system; returns the unsubscribe for React
export function followSystem(onChange) {
  const media = matchMedia(DARK)
  const changed = () => {
    if (!chosen()) onChange(apply(currentLook()))
  }
  media.addEventListener('change', changed)
  return () => media.removeEventListener('change', changed)
}
