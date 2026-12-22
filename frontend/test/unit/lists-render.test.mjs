// The drawing pieces of the problems list and the dashboard (StatusMark, PathCards, the mini Heatmap, SideColumn) rendered to static HTML through Vite's loader, as profile-render.test.mjs does.
import test, { before, after } from 'node:test'
import assert from 'node:assert/strict'
import react from '@vitejs/plugin-react'
import { createServer } from 'vite'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { buildLearnIndex } from '../../src/learn/order.js'

let server
let ui
let PathCards
let Heatmap
let SideColumn
before(async () => {
  server = await createServer({ configFile: false, plugins: [react()], server: { middlewareMode: true }, appType: 'custom', logLevel: 'silent', optimizeDeps: { noDiscovery: true, include: [] } })
  ui = await server.ssrLoadModule('/src/ui.jsx')
  PathCards = (await server.ssrLoadModule('/src/side/PathCards.jsx')).PathCards
  Heatmap = (await server.ssrLoadModule('/src/profile/Heatmap.jsx')).Heatmap
  SideColumn = (await server.ssrLoadModule('/src/side/SideColumn.jsx')).SideColumn
})
after(async () => server && server.close())

const art = (slug, section, title) => ({ slug, section, group: section === 'concepts' ? 'core' : 'start', title, dek: '', updated: '2026-12-01', readingMinutes: 1 })
const learn = buildLearnIndex([art('c1', 'concepts', 'Caching: how it works'), art('c2', 'concepts', 'Queues: basics'), art('g1', 'interview-questions', 'Design a thing')])
const problems = [{ slug: 'p1' }, { slug: 'p2' }]

// Intent: each status has its own words for a screen reader, and "accepted" and "started" change the words and not the icon
test('StatusMark names each status and draws a tick only for solved', () => {
  const html = (props) => renderToStaticMarkup(createElement(ui.StatusMark, props))
  assert.match(html({ status: 'solved' }), /aria-label="Solved"[\s\S]*<path d="M6\.4/)
  assert.match(html({ status: 'solved', accepted: true }), /aria-label="Accepted \(old judge\)"/)
  assert.match(html({ status: 'attempted', started: true }), /aria-label="Started on this device"/)
  assert.match(html({ status: 'attempted' }), /aria-label="Attempted"/)
  assert.doesNotMatch(html({ status: 'todo' }), /<path/)
  assert.match(html({ status: 'todo' }), /aria-label="Not started"/)
})

// Intent: one card per section that has articles, with its own read count and the next unread title; the Problems card only where asked
test('PathCards draw a card per section with counts, the next unread and an optional problems card', () => {
  const read = { c1: { status: 'read' } }
  const html = renderToStaticMarkup(createElement(PathCards, { learn, articleMap: read, problems, problemMap: { p1: { status: 'solved' } }, withProblems: true, weakest: true, grid: true }))
  // components and real systems have no articles in this fixture, so they are not drawn
  assert.equal((html.match(/class="path-card"/g) || []).length, 3)
  assert.match(html, /Concepts[\s\S]*?1<span class="muted">\/2<\/span>/)
  assert.match(html, /Next: Queues/)
  assert.match(html, /Next: Design a thing/)
  assert.match(html, /Weakest/)
  assert.match(html, /1<span class="muted">\/2<\/span> <span class="muted">solved/)
  assert.match(html, /path-row grid/)
  const plain = renderToStaticMarkup(createElement(PathCards, { learn, articleMap: read, problems, problemMap: {} }))
  assert.equal((plain.match(/class="path-card"/g) || []).length, 2)
  assert.doesNotMatch(plain, /Weakest/)
})

// Intent: the mini map is the small version: no weekday labels, no legend, the smaller squares
// why (rem): the squares are written as rem (11 design px = 0.6875rem) so they grow with the page; the test pins the same small size
test('the mini Heatmap leaves out the legend and uses the small squares', () => {
  const html = renderToStaticMarkup(createElement(Heatmap, { window: { from: '2026-08-29', to: '2026-12-18' }, days: [{ date: '2026-12-18', submissions: 2, accepted: 1 }], mini: true }))
  assert.match(html, /class="hm mini"/)
  assert.match(html, /--cell:0\.6875rem/)
  assert.doesNotMatch(html, /Less|More/)
  assert.equal((html.match(/class="hm-cell l2"/g) || []).length, 1)
})

// Intent: signed out, the column is one invitation to sign in and makes no claim about solved problems
test('SideColumn signed out shows only the sign-in card', () => {
  const idle = { data: null, error: null, loading: false, retry() {} }
  const html = renderToStaticMarkup(createElement(SideColumn, { user: null, status: 'out', side: { stats: idle, activity: idle } }))
  assert.match(html, /Sign in/)
  assert.doesNotMatch(html, /side-progress|side-streak/)
  // while the session is still being checked nothing flashes
  assert.doesNotMatch(renderToStaticMarkup(createElement(SideColumn, { user: null, status: 'loading', side: { stats: idle, activity: idle } })), /Sign in/)
})
