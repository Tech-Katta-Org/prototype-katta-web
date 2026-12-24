import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { FOLDED, PHONE } from '../src/useMedia.js'

const read = (file) => readFileSync(new URL(`../src/${file}`, import.meta.url), 'utf8')

// Why: the script mounts by these and the CSS lays out by them, so the two must not drift apart, nor reach the laptop
test('the queries stay under 1024, and the CSS repeats the phone width', () => {
  const widths = [...`${PHONE} ${FOLDED}`.matchAll(/max-width: (\d+)px/g)].map((m) => Number(m[1]))
  assert.ok(widths.length === 3 && widths.every((w) => w < 1024))
  assert.ok(read('style.css').includes(`@media ${PHONE}`))
})

// Why: a phone must not download three.js for a drawing it never shows
test('the strip imports the 3D view lazily and a phone does not mount it', () => {
  const strip = read('problems/TodayStrip.jsx')
  assert.match(strip, /import\('\.\.\/scene\/view\.js'\)/)
  assert.doesNotMatch(strip, /from '[^']*scene\/|from 'three/)
  assert.match(strip, /\{!phone && <Hero \/>\}/)
})
