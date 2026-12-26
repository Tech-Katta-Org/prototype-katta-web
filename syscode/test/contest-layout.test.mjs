// Why: the contest pages' layout rules that need no browser: the picture, the podium, the rows, the drawer's segments, the route and what is
// hidden before the start
import './jsx.mjs'
import './alias.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

globalThis.location ??= new URL('https://prototype.katta.cc/p/syscode/')

const { artOf, HUES } = await import('../src/contest/art.js')
const { ContestArt } = await import('../src/contest/ContestArt.jsx')
const { featured, myRun, pinnedRows, podiumOf, segments, tileOf, TILES, topRows } = await import('../src/contest/rows.js')
const { Podium } = await import('../src/contest/Podium.jsx')
const { ProblemsCard } = await import('../src/contest/ProblemsCard.jsx')
const { gone, Ring } = await import('../src/contest/Ring.jsx')
const { Countdown } = await import('../src/contest/Countdown.jsx')
const { ContestProblems } = await import('../src/contest/ContestProblems.jsx')
const { onSecond } = await import('../src/contest/ticker.js')
const { parseRoute } = await import('../src/router.js')

const row = (name, rank) => ({ name, rank, points: rank ? 100 : 0, seconds: rank ? 60 : null, halves: [] })
const html = (component, props) => renderToStaticMarkup(createElement(component, props))

// Intent: a contest looks the same on every visit, and two contests do not look alike
test('the picture is made from the id alone', () => {
  assert.deepEqual(artOf('weekly-1'), artOf('weekly-1'))
  assert.notDeepEqual(artOf('weekly-1'), artOf('weekly-2'))
  const hues = new Set(Array.from({ length: 40 }, (_, i) => artOf(`weekly-${i}`).hue))
  assert.equal(hues.size, HUES)
})

// Why: the picture is decoration, so it is hidden from readers, stays light, and no two parts stand on one place
test('the picture is small, hidden and without overlap', () => {
  for (let i = 0; i < 30; i++) {
    const id = `weekly-${i}`
    const { nodes } = artOf(id)
    assert.equal(new Set(nodes.map((n) => `${n.x}.${n.y}`)).size, nodes.length, id)
    const markup = html(ContestArt, { id })
    assert.match(markup, /aria-hidden="true"/)
    assert.ok([...markup.matchAll(/<(path|ellipse|circle)/g)].length <= 60, id)
  }
  assert.ok(!html(ContestArt, { id: 'weekly-1', still: true }).includes('apacket'))
})

// Intent: the winner stands in the middle, only the places that exist are shown, and readers without points have none
test('the podium is second, first, third', () => {
  const names = (rows) => podiumOf(rows).steps.map((r) => r.name)
  assert.deepEqual(names([row('a', 1), row('b', 2), row('c', 3)]), ['b', 'a', 'c'])
  assert.deepEqual(names([row('a', 1), row('b', 2)]), ['b', 'a'])
  assert.deepEqual(names([row('a', 1), row('z', null)]), ['a'])
  assert.deepEqual(names([row('z', null)]), [])
  const many = Array.from({ length: 12 }, (_, i) => row(`r${i}`, i + 1))
  assert.deepEqual(podiumOf(many).rest.map((r) => r.rank), [4, 5, 6, 7, 8])
})

// Why: tied readers share the API's rank, so the podium shows that rank and height, not the position in the list
test('ties stand on the same rank', () => {
  const markup = html(Podium, { steps: podiumOf([row('a', 1), row('b', 1), row('c', 3)]).steps })
  assert.equal([...markup.matchAll(/class="step1"/g)].length, 2)
  assert.equal([...markup.matchAll(/class="step2"/g)].length, 0)
  assert.equal([...markup.matchAll(/class="step3"/g)].length, 1)
  assert.ok(tileOf('quiet_otter') < TILES && tileOf('quiet_otter') === tileOf('quiet_otter'))
})

// Intent: the own row is always in sight and never twice
test('the own row is pinned on top, and added below a short list', () => {
  const rows = [row('ann', 1), row('bob', 2), row('cat', 3)]
  const here = { rows, own: { ...row('cat', 3), page: 1 }, page: 1 }
  assert.deepEqual(pinnedRows(here).map((r) => r.name), ['cat', 'ann', 'bob'])
  assert.deepEqual(pinnedRows({ rows, own: { ...row('zed', 99), page: 3 }, page: 1 }).map((r) => r.name), ['zed', 'ann', 'bob', 'cat'])
  assert.deepEqual(pinnedRows({ rows, own: null, page: 1 }), rows.map((r) => ({ ...r, mine: false })))
  assert.equal(topRows(here, 2).extra.name, 'cat')
  assert.equal(topRows(here, 3).extra, null)
  assert.equal(topRows({ rows, own: { ...row('zed', 99), page: 3 }, page: 1 }, 2).extra.name, 'zed')
})

// Why: one piece per half, filled by this run's solves only, and none filled when the run's state is unknown
test('the drawer has a segment for each half', () => {
  const half = (state) => ({ state })
  const problems = [
    { slug: 'p', own: { live: { hld: half('solved'), lld: half('open') }, virtual: null } },
    { slug: 'q', own: { live: { hld: half('pending'), lld: half('open') }, virtual: null } },
  ]
  assert.deepEqual(segments(problems, 'live').map((s) => s.filled), [true, false, false, false])
  assert.deepEqual(segments(problems, 'virtual').map((s) => s.filled), [false, false, false, false])
  assert.equal(segments(problems, null).length, 4)
})

// Intent: at most two cards, the running contest first; a reader's live run is the one shown
test('the cards and the own run are chosen', () => {
  const list = [{ id: 'a', state: 'ended' }, { id: 'b', state: 'before' }, { id: 'c', state: 'running' }, { id: 'd', state: 'before' }]
  const { cards, later } = featured(list)
  assert.deepEqual([cards.map((c) => c.id), later.map((c) => c.id)], [['c', 'b'], ['d']])
  assert.deepEqual(featured([list[0]]), { cards: [], later: [] })
  const runs = [{ id: 'a', kind: 'virtual' }, { id: 'a', kind: 'live' }, { id: 'b', kind: 'virtual' }]
  assert.equal(myRun(runs, 'a').kind, 'live')
  assert.equal(myRun(runs, 'b').kind, 'virtual')
  assert.equal(myRun(runs, 'z'), null)
})

// Why: "ranking" also has the shape of a problem's slug, so it must win, and only with the flag
test('the ranking has its own address', () => {
  assert.deepEqual(parseRoute('/p/syscode/contest/weekly-1/ranking', true), { page: 'contestRanking', slug: 'weekly-1' })
  assert.deepEqual(parseRoute('/p/syscode/contest/weekly-1/ranking'), { page: 'notFound' })
  assert.deepEqual(parseRoute('/p/syscode/contest/Weekly/ranking', true), { page: 'notFound' })
})

// Intent: nobody learns a problem before the start: only how many and how hard
test('before the start the problems card names nothing', () => {
  const markup = html(ProblemsCard, { data: { count: 2, difficulties: ['easy', 'hard'] } })
  assert.match(markup, /2 problems: easy, hard\. Shown at the start\./)
  assert.ok(!markup.includes('<a'))
})

// Why: the ring never runs backwards or past full
test('the share of the time gone stays between none and all', () => {
  const at = (iso) => gone('2027-01-01T10:00:00Z', '2027-01-01T12:00:00Z', Date.parse(iso))
  assert.deepEqual([at('2027-01-01T09:00:00Z'), at('2027-01-01T11:00:00Z'), at('2027-01-01T13:00:00Z')], [0, 0.5, 1])
})

// Intent: any number of clocks on a page share one interval, which ends with the last of them
test('one timer for every clock', (t) => {
  t.mock.timers.enable({ apis: ['setInterval'] })
  const counts = [0, 0]
  const stops = counts.map((_, i) => onSecond(() => counts[i]++))
  t.mock.timers.tick(1000)
  assert.deepEqual(counts, [1, 1])
  stops[0]()
  t.mock.timers.tick(1000)
  assert.deepEqual(counts, [1, 2])
  stops[1]()
  t.mock.timers.tick(5000)
  assert.deepEqual(counts, [1, 2])
})

// Intent: the last five minutes of a running time are warned; a time until the start never is
test('the countdown warns only near an end', () => {
  const now = Date.parse('2027-01-01T11:56:00Z')
  const clock = { now: () => now }
  const at = (props) => html(Countdown, { to: '2027-01-01T12:00:00Z', label: 'x', clock, onTick() {}, ...props })
  assert.match(at({ ending: true }), /clast/)
  assert.ok(!at({ ending: false }).includes('clast'))
  assert.ok(!at({ ending: true, to: '2027-01-01T13:00:00Z' }).includes('clast'))
  assert.match(html(Ring, { start: '2027-01-01T10:00:00Z', end: '2027-01-01T12:00:00Z', clock, onTick() {} }), /tring clast/)
})

// Why: a row is read as "Q1. title", and the short "pts" still says "points" to a screen reader
test('a problem row is numbered and says its points', () => {
  const problem = { slug: 'p', title: 'A title', difficulty: 'easy', hld: 100, lld: 200, own: { live: null } }
  const markup = html(ContestProblems, { problems: [problem], to: () => '/problems/p' })
  assert.match(markup, /Q(<!-- -->)?1(<!-- -->)?\. (<!-- -->)?A title/)
  assert.match(markup, /<span class="sr">points<\/span>/)
})

// Intent: readers know this as a "virtual contest"; the old wordings must not come back on screen (comments and the unseen run name may)
test('the pages say "virtual contest"', () => {
  const dir = new URL('../src/contest/', import.meta.url)
  const shown = readdirSync(dir)
    .filter((file) => file.endsWith('.jsx'))
    .map((file) => readFileSync(new URL(file, dir), 'utf8').replace(/^\s*(\/\/|\{\/\*).*$|const NAME = .*$/gm, ''))
    .join('\n')
  assert.ok(!/take it yourself|private run|private result/i.test(shown))
  assert.match(shown, /Start virtual contest/)
})
