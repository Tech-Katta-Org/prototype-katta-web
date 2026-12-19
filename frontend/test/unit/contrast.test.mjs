// Colour contrast of the text pairs the site actually draws, in both themes (WCAG AA: 4.5:1 for text). The pairs are read from tokens.css
// itself, so changing a token cannot quietly drop a theme under the line: this is the test that would have caught it.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const css = readFileSync(new URL('../../src/styles/tokens.css', import.meta.url), 'utf8')
const [lightCss, darkCss] = css.split('[data-theme="dark"] {')

// token name -> '#rrggbb' for one theme block; the dark block only overrides some tokens, so it is layered over the light one
const read = (block, base = {}) => {
  const out = { ...base }
  for (const m of block.matchAll(/--([a-z0-9-]+):\s*(#[0-9a-fA-F]{6})\b/g)) out[m[1]] = m[2]
  return out
}
const light = read(lightCss)
const dark = read(darkCss.split('/* ---------- base')[0], light)

// WCAG relative luminance and contrast ratio
const lum = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
export const ratio = (a, b) => {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

// [text token, background token]: only pairs the stylesheets really put together (body text, muted text, links, buttons, status lines, alerts)
const PAIRS = [
  ['ink', 'page'], ['ink', 'card'], ['ink-2', 'page'], ['ink-2', 'card'], ['ink-3', 'page'], ['ink-3', 'card'], ['ink-3', 'sunken'],
  ['accent', 'page'], ['accent-ink', 'page'], ['accent-ink', 'card'], ['accent-ink', 'accent-soft'], ['on-accent', 'accent'], ['on-accent', 'accent-ink'],
  ['alert', 'page'], ['alert', 'card'], ['alert', 'alert-soft'],
  ['on-alert', 'alert'], ['on-ok', 'ok'],
  // why these were added with the move to tech.katta.cc's colours: the primary button is page-coloured text on an ink fill (so ink and page swap roles),
  // the problem page dims captions to --mute, code is a dark block in both themes with pastel syntax colours, the tap cue's red is used as text,
  // and part cards print --on-pastel on every pastel fill except the dark theme's mist (a known grey-on-grey, not listed)
  ['page', 'ink'], ['mute', 'card'], ['mute', 'sunken'], ['mute', 'page'],
  ['code-ink', 'code-bg'], ['code-mute', 'code-bg'], ['code-mute', 'code-gutter'], ['code-ink', 'code-gutter'],
  ['code-kw', 'code-bg'], ['code-str', 'code-bg'], ['code-num', 'code-bg'], ['code-fn', 'code-bg'], ['code-def', 'code-bg'],
  // the code editor's own set, which follows the theme (owner, 2026-12-19)
  ['ide-ink', 'ide-bg'], ['ide-mute', 'ide-bg'], ['ide-mute', 'ide-gutter'], ['ide-ink', 'ide-gutter'],
  ['ide-kw', 'ide-bg'], ['ide-str', 'ide-bg'], ['ide-num', 'ide-bg'], ['ide-fn', 'ide-bg'], ['ide-def', 'ide-bg'],
  ['ide-kw', 'ide-gutter'], ['ide-str', 'ide-gutter'], ['ide-num', 'ide-gutter'], ['ide-fn', 'ide-gutter'], ['ide-def', 'ide-gutter'],
  ['beacon-ink', 'page'],
  ['on-pastel', 'sky'], ['on-pastel', 'lilac'], ['on-pastel', 'peach'], ['on-pastel', 'mint'], ['on-pastel', 'lemon'], ['on-pastel', 'rose'], ['on-pastel', 'lime'],
  ['warn', 'page'], ['warn', 'warn-soft'], ['ok', 'page'], ['ok', 'card'], ['ok', 'ok-soft'],
]

for (const [name, theme] of [['light', light], ['dark', dark]]) {
  for (const [fg, bg] of PAIRS) {
    // Intent: every text pair is at least 4.5:1 in this theme
    test(`${name}: --${fg} on --${bg} is at least 4.5:1`, () => {
      const r = ratio(theme[fg], theme[bg])
      assert.ok(r >= 4.5, `${theme[fg]} on ${theme[bg]} is ${r.toFixed(2)}:1`)
    })
  }
}
