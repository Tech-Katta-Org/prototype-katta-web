// Why this file: the site is dark until the visitor picks light (owner, 2026-12-24), and the pick is remembered.
// The first look is set by the inline script of index.html, before the first paint; this only changes it
import { writeText } from './backend/store.js'

const KEY = 'look'

// Why: flips what is on screen, not what is stored, so the button always does what it shows, also when storage refuses the pick
export function toggleLook() {
  const root = document.documentElement
  const look = root.dataset.look === 'dark' ? 'light' : 'dark'
  writeText(KEY, look)
  // the tokens of theme.css hang off this attribute
  root.dataset.look = look
  return look
}
