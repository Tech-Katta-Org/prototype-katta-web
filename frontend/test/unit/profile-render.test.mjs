// The profile's drawing components (SolvedRing, Heatmap) rendered to static HTML through Vite's loader, as states.test.mjs does: what a reader sees without a browser.
import test, { before, after } from 'node:test'
import assert from 'node:assert/strict'
import react from '@vitejs/plugin-react'
import { createServer } from 'vite'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

let server
let Heatmap
let SolvedRing
before(async () => {
  server = await createServer({ configFile: false, plugins: [react()], server: { middlewareMode: true }, appType: 'custom', logLevel: 'silent', optimizeDeps: { noDiscovery: true, include: [] } })
  Heatmap = (await server.ssrLoadModule('/src/profile/Heatmap.jsx')).Heatmap
  SolvedRing = (await server.ssrLoadModule('/src/profile/SolvedRing.jsx')).SolvedRing
})
after(async () => server && server.close())

const solved = (e, m, h) => ({ all: { solved: e + m + h, total: 30 }, easy: { solved: e, total: 10 }, medium: { solved: m, total: 12 }, hard: { solved: h, total: 8 } })

// Intent: the ring says solved out of total in words for a screen reader, and shows each band's count against its own total
test('SolvedRing shows solved of total, the three bands and the acceptance rate', () => {
  const html = renderToStaticMarkup(createElement(SolvedRing, { solved: solved(4, 2, 1), attempting: 3, acceptance: { accepted: 5, submissions: 8, rate: 0.625 } }))
  assert.match(html, /aria-label="7 of 30 problems solved"/)
  for (const [name, n, of] of [['Easy', 4, 10], ['Medium', 2, 12], ['Hard', 1, 8]]) assert.match(html, new RegExp(`${name}</span><b class="mono">${n}<span class="muted">/${of}</span>`))
  assert.match(html, /62\.5%/)
  assert.match(html, /Attempting/)
  // three arcs: one per band that has anything solved
  assert.equal((html.match(/stroke-dasharray/g) || []).length, 3)
})

// Intent: a new reader gets an empty ring and a dash, never "NaN%" or a divide by zero; the attempting row is left out when it is 0
test('SolvedRing for a new reader is empty, with no arcs and a dash for the rate', () => {
  const html = renderToStaticMarkup(createElement(SolvedRing, { solved: solved(0, 0, 0), attempting: 0, acceptance: { accepted: 0, submissions: 0, rate: null } }))
  assert.equal((html.match(/stroke-dasharray/g) || []).length, 0)
  assert.doesNotMatch(html, /NaN|Infinity|Attempting/)
  assert.match(html, /<b class="mono">–<\/b>/)
  // no problems at all in the content must not divide by zero either
  const none = renderToStaticMarkup(createElement(SolvedRing, { solved: { all: { solved: 0, total: 0 }, easy: { solved: 0, total: 0 }, medium: { solved: 0, total: 0 }, hard: { solved: 0, total: 0 } }, attempting: 0, acceptance: { accepted: 0, submissions: 0, rate: null } }))
  assert.doesNotMatch(none, /NaN|Infinity/)
})

// Intent: 53 week columns by 7 rows of day squares for the past year, lit by level, with month labels, weekday labels and the legend
test('Heatmap draws the past year as week columns of day squares with labels and a legend', () => {
  const window = { from: '2025-12-19', to: '2026-12-18' }
  const html = renderToStaticMarkup(createElement(Heatmap, { window, days: [{ date: '2026-12-18', submissions: 9, accepted: 4 }, { date: '2026-12-10', submissions: 1, accepted: 1 }] }))
  assert.match(html, /--cols:53/)
  // 365 day squares in the grid plus the five legend squares; the empty slots of the first and last week are blanks
  assert.equal((html.match(/class="hm-cell l\d/g) || []).length, 365 + 5)
  assert.equal((html.match(/class="hm-blank"/g) || []).length, 53 * 7 - 365)
  assert.equal((html.match(/hm-cell l4"/g) || []).length, 2, 'one lit day at level 4, plus the legend\'s own')
  assert.equal((html.match(/hm-cell l1"/g) || []).length, 2)
  for (const m of ['Jan', 'Jun', 'Dec', 'Mon', 'Wed', 'Fri', 'Less', 'More']) assert.match(html, new RegExp(`>${m}<|>${m}\\s*<|${m}`))
  // reachable and named for keyboard and screen-reader readers
  assert.match(html, /tabindex="0"/)
  assert.match(html, /aria-label="Submission calendar\. Use the arrow keys/)
  // nothing is hovered at first, so no tooltip yet
  assert.doesNotMatch(html, /hm-tip/)
})
