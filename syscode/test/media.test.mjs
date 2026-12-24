import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { FOLDED, NARROW, PHONE, STACKED } from '../src/useMedia.js'

const read = (file) => readFileSync(new URL(`../src/${file}`, import.meta.url), 'utf8')

// Why: the script mounts by these and the CSS lays out by them, so the two must not drift apart, nor reach the laptop
test('the queries stay under 1024, and the CSS repeats the phone width', () => {
  const widths = [...`${PHONE} ${FOLDED} ${NARROW}`.matchAll(/max-width: (\d+)px/g)].map((m) => Number(m[1]))
  assert.ok(widths.length === 4 && widths.every((w) => w < 1024))
  assert.ok(read('style.css').includes(`@media ${PHONE}`))
  assert.ok(read('profile/profile.css').includes(`@media ${NARROW}`))
  assert.ok(read('problem/problem.css').includes(`@media ${STACKED}`))
})

// Why: on a phone the page is long, so Run, Submit and the switch must stay at the top and outside the header they would leave with
test('the judge buttons stick to the top on a stacked page', () => {
  assert.match(read('problem/problem.css'), /\.actions \{ position: sticky; top: 0/)
  assert.match(read('problem/ProblemBar.jsx'), /\{stacked && actions\}/)
})

// Why: a phone must not download three.js for a drawing it never shows
test('the strip imports the 3D view lazily and a phone does not mount it', () => {
  const strip = read('problems/TodayStrip.jsx')
  assert.match(strip, /import\('\.\.\/scene\/view\.js'\)/)
  assert.doesNotMatch(strip, /from '[^']*scene\/|from 'three/)
  assert.match(strip, /\{!phone && <Hero \/>\}/)
})
