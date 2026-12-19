// Intent of this file: the judge's verdict keeps its own colour. Every stylesheet loads on every page (main.jsx imports them all), so a rule for a bare
// `.verdict` anywhere also styles the Result tab's header; one did, and drew Accepted inside a red box (owner feedback, 2026-12-19).
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

const dir = new URL('../../src/styles/', import.meta.url)
const sheets = readdirSync(dir).filter((f) => f.endsWith('.css'))

// Intent: only `.result .verdict` (problem.css) may style the header; a global `.verdict` rule would paint every verdict, Accepted included, its colours
test('no stylesheet styles a bare .verdict outside the result panel', () => {
  for (const f of sheets) {
    const css = readFileSync(join(dir.pathname, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
    for (const rule of css.matchAll(/([^{}]+)\{/g)) {
      for (const sel of rule[1].split(',').map((s) => s.trim())) {
        if (/(^|[\s>+~])\.verdict(?![\w-])/.test(sel)) assert.match(sel, /\.result\s+\.verdict/, `${f}: "${sel}" styles every .verdict`)
      }
    }
  }
})

// Intent: Accepted is green (--ok) and a failed verdict red (--alert), as on LeetCode; a swap or a leak would tell a solver they failed
test('the result header paints Accepted green and broken verdicts red', () => {
  const css = readFileSync(join(dir.pathname, 'problem.css'), 'utf8')
  assert.match(css, /\.result \.tone-ok h3 \{ color: var\(--ok\); \}/)
  assert.match(css, /\.result \.tone-bad h3 \{ color: var\(--alert\); \}/)
})
