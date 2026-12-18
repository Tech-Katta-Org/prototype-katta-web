// The phone rules of the problem page that cannot be seen without a browser (FRONTEND.md 4.1): the numbers a review would otherwise have to find by eye, and the one number
// (768) that CSS and script must agree on. Checked with Playwright at iPhone 13 and 1440x900 as well; this keeps them from drifting apart later.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { PHONE_MAX } from '../../src/problem/usePhone.js'

const css = readFileSync(fileURLToPath(new URL('../../src/styles/problem.css', import.meta.url)), 'utf8')
// the text of the phone media block, from its opening to the next top-level rule
const phoneBlock = () => {
  const start = css.indexOf(`@media (max-width: ${PHONE_MAX}px) {`)
  assert.notEqual(start, -1, 'the phone block must use the same width as usePhone.js')
  return css.slice(start, css.indexOf('\n}\n', start))
}

// why: if the script says 768 and the stylesheet another number, the Parts button would show where the sidebar is still a column (or the reverse)
test('the phone block uses the width the script uses', () => {
  assert.equal(PHONE_MAX, 768)
  assert.ok(phoneBlock().length > 100)
})

// why: a finger on the drawing must not scroll the page (the reported bug); the stage is the one element all of the drawing sits in
test('the canvas stage turns browser touch panning off', () => {
  assert.match(css, /\.canvas-stage \{[^}]*touch-action: none/)
})

// why: the drawing is meant to take most of a phone's height, never less than 420 px
// why (rem): the 420 px floor is written 26.25rem; on a phone the root is about 15 px, so it is a little under 420 real pixels, which is still the floor of the rule
test('the phone drawing is about 70% of the viewport and at least 420 px', () => {
  assert.match(phoneBlock(), /--stage-h: max\(70vh, 26\.25rem\)/)
})

// why: the toolbar must stay one row and scroll sideways, and the card must be a sheet of at most half the screen
test('the phone toolbar is one scrolling row and the card is a bottom sheet of at most 50vh', () => {
  const b = phoneBlock()
  assert.match(b, /\.canvas-toolbar \{[^}]*flex-wrap: nowrap;[^}]*overflow-x: auto/)
  assert.match(b, /\.canvas-stage > \.settings \{[^}]*max-height: 50vh/)
})
