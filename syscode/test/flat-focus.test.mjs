// Why: Chromium draws its own ring on a clicked SVG item in drawing units, which covers the part; the stylesheet must switch it off
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const css = readFileSync(new URL('../src/canvas/canvas.css', import.meta.url), 'utf8')
const flat = readFileSync(new URL('../src/canvas/Flat.jsx', import.meta.url), 'utf8')

// Why both halves: no ring on any focus of an item, and a stroke that still shows the keyboard where it is
test('a focused item in 2D has a stroke and no browser ring', () => {
  assert.match(css, /\.flat \[role="button"\]:focus \{ outline: none \}/)
  for (const kind of ['node', 'box', 'arrow']) assert.match(css, new RegExp(`\\.flat \\.${kind}:focus-visible`))
})

// Why: Tab selects the next part, so Enter has to lead into the card, for parts, arrows and zones alike
test('parts, arrows and zones all open their settings with Enter', () => {
  for (const ref of ['partRef', 'arrowRef', 'zoneRef']) assert.match(flat, ref === 'arrowRef' ? /onKeyDown=\{enter\(ref\)\}/ : new RegExp(`onKeyDown=\\{enter\\(${ref}\\(`))
})

// Why: focus on the caller list would turn the C of "connect" into a change of caller
test('Enter focuses the card itself, not one of its fields', () => {
  assert.match(flat, /querySelector\('\.settings'\)\?\.focus\(\)/)
})
