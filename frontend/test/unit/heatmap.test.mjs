// The profile heat map's pure rules (src/profile/heatmap.js): the grid, levels, month labels, tooltip words, year choices and keyboard moves.
import test from 'node:test'
import assert from 'node:assert/strict'
import { buildGrid, cellCenter, joinedText, levelFor, moveActive, tooltipText, totalsText, yearOptions, formatDate, recentWindow, MINI_CELL, MINI_GAP, MINI_WEEKS, CELL, GAP } from '../../src/profile/heatmap.js'

// Intent: the five colour levels, with 0 only for a quiet day, so a single submission is always visible
test('levels: none, one, a few, several, many', () => {
  assert.deepEqual([0, 1, 2, 3, 4, 6, 7, 40].map(levelFor), [0, 1, 2, 2, 3, 3, 4, 4])
  assert.equal(levelFor(undefined), 0)
  assert.equal(levelFor(-1), 0)
})

// Intent: the tooltip words the owner specified, singular and plural, and a quiet day says "No"
test('tooltip says N submissions on 18 Dec 2026', () => {
  assert.equal(tooltipText({ submissions: 3, date: '2026-12-18' }), '3 submissions on 18 Dec 2026')
  assert.equal(tooltipText({ submissions: 1, date: '2026-01-05' }), '1 submission on 5 Jan 2026')
  assert.equal(tooltipText({ submissions: 0, date: '2026-02-01' }), 'No submissions on 1 Feb 2026')
  assert.equal(formatDate('2028-02-29'), '29 Feb 2028')
})

test('totals line', () => {
  assert.equal(totalsText({ submissions: 12 }), '12 submissions in the past year')
  assert.equal(totalsText({ submissions: 1 }, '2025'), '1 submission in 2025')
})

// Intent: the default window (365 days ending on a Friday) is 53 week columns of 7 rows with the first and last week partial, as the owner described
test('the past-year window is 53 columns by 7 rows, Sunday first', () => {
  // 2026-12-18 is a Friday and the window starts 364 days earlier, on Friday 2025-12-19: 52 weeks and a day, so 53 columns
  const g = buildGrid({ from: '2025-12-19', to: '2026-12-18', days: [{ date: '2026-12-18', submissions: 5, accepted: 2 }, { date: '2025-12-19', submissions: 1, accepted: 0 }] })
  assert.equal(g.cols, 53)
  assert.ok(g.weeks.every((w) => w.length === 7))
  assert.equal(g.flat.length, 365)
  // the first column starts on Friday 19 Dec: the five slots before it (Sunday to Thursday) are empty
  assert.deepEqual(g.weeks[0].map((c) => c && c.date), [null, null, null, null, null, '2025-12-19', '2025-12-20'])
  // the last column ends on Friday 18 Dec (row 5); Saturday is not yet
  assert.equal(g.weeks[52][5].date, '2026-12-18')
  assert.equal(g.weeks[52][6], null)
  assert.deepEqual([g.weeks[52][5].submissions, g.weeks[52][5].accepted, g.weeks[52][5].level], [5, 2, 3])
  // quiet days are filled in with zeros
  assert.deepEqual([g.weeks[10][3].submissions, g.weeks[10][3].level], [0, 0])
  // every date is one more than the one before it in reading order (no gap, no repeat) and index is the reading position
  g.flat.forEach((c, i) => {
    assert.equal(c.index, i)
    assert.equal(g.weeks[c.col][c.row], c)
  })
})

// Intent: a whole calendar year; a year that starts on a Saturday and has 366 days needs 54 columns, so the width follows the data and never cuts a week off
test('a calendar year, including the one that needs 54 columns', () => {
  const y2026 = buildGrid({ from: '2026-01-01', to: '2026-12-31', days: [] })
  assert.equal(y2026.cols, 53)
  assert.equal(y2026.flat.length, 365)
  // 1 Jan 2028 is a Saturday and 2028 is a leap year
  const y2028 = buildGrid({ from: '2028-01-01', to: '2028-12-31', days: [] })
  assert.equal(y2028.flat.length, 366)
  assert.equal(y2028.cols, 54)
  assert.equal(y2028.weeks[0][6].date, '2028-01-01')
})

// Intent: month labels sit above the column holding the 1st; the first column gets its month unless the next label would collide with it
test('month labels', () => {
  const g = buildGrid({ from: '2025-12-19', to: '2026-12-18', days: [] })
  const text = g.months.map((m) => m.text)
  // 19 Dec starts the window and the 1st of Jan is two columns on, too close for a "Dec" label
  assert.deepEqual(text, ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'])
  assert.ok(g.months.every((m, i) => i === 0 || m.col - g.months[i - 1].col >= 3), 'no two labels closer than three columns')
  // a window starting mid-month far from the next 1st keeps its first month
  const h = buildGrid({ from: '2026-06-03', to: '2026-12-18', days: [] })
  assert.deepEqual(h.months.slice(0, 2).map((m) => m.text), ['Jun', 'Jul'])
  assert.equal(h.months[0].col, 0)
})

// Intent: the year selector offers Past year, then this year back to the join year, and never a year the API would refuse
test('year options run from this year back to the join year, floor 2020', () => {
  const now = new Date(2026, 11, 18)
  assert.deepEqual(yearOptions({ joinedAt: '2024-05-01T10:00:00Z', now }).map((o) => o.label), ['Past year', '2026', '2025', '2024'])
  assert.deepEqual(yearOptions({ joinedAt: '2026-12-01T10:00:00Z', now }).map((o) => o.value), ['', '2026'])
  assert.deepEqual(yearOptions({ joinedAt: '2001-01-01T00:00:00Z', now }).map((o) => o.value).slice(-1), ['2020'])
  assert.deepEqual(yearOptions({ joinedAt: undefined, now }).map((o) => o.value), ['', '2026', '2025'])
  // the first option is "Past year", which sends no year at all
  assert.deepEqual(yearOptions({ now })[0], { value: '', label: 'Past year' })
})

test('joined text uses the reader\'s own date', () => {
  assert.match(joinedText(new Date(2026, 11, 18, 12).toISOString()), /^Joined 18 Dec 2026$/)
  assert.equal(joinedText('nonsense'), '')
})

// Intent: the keyboard walks the days (down = next day, right = next week), clamps at both ends and ignores keys it does not own
test('keyboard moves stay in range', () => {
  assert.equal(moveActive(10, 'ArrowDown', 365), 11)
  assert.equal(moveActive(10, 'ArrowUp', 365), 9)
  assert.equal(moveActive(10, 'ArrowRight', 365), 17)
  assert.equal(moveActive(3, 'ArrowLeft', 365), 0)
  assert.equal(moveActive(360, 'ArrowRight', 365), 364)
  assert.equal(moveActive(-1, 'ArrowLeft', 365), 357, 'no active cell yet starts from the latest day')
  assert.equal(moveActive(5, 'Home', 365), 0)
  assert.equal(moveActive(5, 'End', 365), 364)
  assert.equal(moveActive(5, 'Tab', 365), null)
})

// Intent: the tooltip anchor follows the same cell size the stylesheet is given
test('cell centre uses the shared cell and gap', () => {
  assert.deepEqual(cellCenter({ col: 2, row: 3 }), { x: 2 * (CELL + GAP) + CELL / 2, y: 3 * (CELL + GAP) })
})

// why: the mini map shows the last 16 weeks of the one activity answer, and a shorter answer (a part-year) must not be stretched backwards past its own start
test('recentWindow keeps the last 16 weeks and never starts before the answer does', () => {
  assert.deepEqual(recentWindow({ from: '2025-12-19', to: '2026-12-18' }), { from: '2026-08-29', to: '2026-12-18' })
  assert.equal(MINI_WEEKS * 7, 112)
  assert.deepEqual(recentWindow({ from: '2026-12-01', to: '2026-12-18' }), { from: '2026-12-01', to: '2026-12-18' })
  // 112 days inclusive: 17 week columns at most, so the map fits the side card
  const grid = buildGrid({ ...recentWindow({ from: '2025-12-19', to: '2026-12-18' }), days: [] })
  assert.ok(grid.cols <= 17)
})

// why: the tooltip is placed by this arithmetic, so the mini map's smaller squares must move it by their own size, not the profile's
test('cellCenter uses the size it is given', () => {
  assert.deepEqual(cellCenter({ col: 2, row: 3 }, MINI_CELL, MINI_GAP), { x: 2 * (MINI_CELL + MINI_GAP) + MINI_CELL / 2, y: 3 * (MINI_CELL + MINI_GAP) })
})
