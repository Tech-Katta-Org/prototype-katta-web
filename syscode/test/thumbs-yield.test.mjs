// Why: the palette's pictures are drawn on the page's own thread, so there has to be a pause between them
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const thumbs = readFileSync(new URL('../src/scene/thumbs.js', import.meta.url), 'utf8')

// Why read as text: drawing needs WebGL, which Node does not have
test('each palette picture is drawn in its own task', () => {
  assert.match(thumbs, /for \(const part of missing\) \{\s+await breathe\(\)/)
})
