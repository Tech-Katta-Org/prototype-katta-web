// Why: the "?" list lies over the drawing, so the keyboard needs a way to put it away
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const canvas = readFileSync(new URL('../src/canvas/Canvas.jsx', import.meta.url), 'utf8')

// Why each part: capture and stopPropagation keep Escape from also letting go or leaving full screen, a dialog, the user menu and another full screen panel keep their own Escape, and focus must not be lost
test('Escape closes only the keys panel and returns to its button', () => {
  assert.match(canvas, /dialog\[open\].*closest\?\.\('\.user'\).*!full\.contains\(helpButton\.current\)\)\) return\n\s+event\.preventDefault\(\)\n\s+event\.stopPropagation\(\)\n\s+setHelp\(false\)/)
  assert.match(canvas, /helpButton\.current\.focus\(\)/)
  assert.match(canvas, /addEventListener\('keydown', shut, true\)/)
  assert.match(canvas, /<button ref=\{helpButton\}[^>]*aria-label="Keyboard keys"/)
})
