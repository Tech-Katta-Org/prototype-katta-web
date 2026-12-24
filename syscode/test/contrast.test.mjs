import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const css = readFileSync(new URL('../src/theme.css', import.meta.url), 'utf8')

// Why: the test reads the real tokens, so a changed colour is judged without anyone copying it here
const tokens = (look) => {
  const block = css.match(new RegExp(`html\\[data-look=${look}\\] \\{([^}]*)\\}`))[1]
  return Object.fromEntries([...block.matchAll(/--([a-z0-9-]+):\s*(#[0-9A-Fa-f]{6})\b/g)].map((m) => [m[1], m[2]]))
}

// Why: relative luminance, as WCAG defines it
const luminance = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const ratio = (a, b) => {
  const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y)
  return (high + 0.05) / (low + 0.05)
}

// every text colour on every surface it is written on, plus the two filled buttons
const PAIRS = [
  ...['ink', 'muted', 'accent-line', 'pass', 'med', 'fail'].flatMap((text) => ['panel', 'page', 'bar'].map((surface) => [text, surface])),
  ['btn-ink', 'btn-bg'],
  ['accent-ink', 'accent'],
  // Why both surfaces: code is read on the editor's sheet and on the line the cursor is in
  ...['keyword', 'string', 'number', 'function', 'type', 'comment'].flatMap((token) => ['panel', 'active-line'].map((surface) => [`syn-${token}`, surface])),
  ...['ink', 'muted'].map((text) => [text, 'active-line']),
]

// Why: 4.5:1 is the plan's floor for text in both looks
for (const look of ['light', 'dark']) {
  test(`text contrast is at least 4.5:1 in ${look}`, () => {
    const t = tokens(look)
    const failures = PAIRS.filter(([text, surface]) => !(ratio(t[text], t[surface]) >= 4.5)).map(([text, surface]) => `${text} ${t[text]} on ${surface} ${t[surface]}`)
    assert.deepEqual(failures, [])
  })
}
