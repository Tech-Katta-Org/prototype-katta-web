// The Metrics panel's rules (src/problem/metrics.js): which tests get a chart, how a series becomes lines and bands, the colour of each part, and the geometry. Pure, so no browser.
import test from 'node:test'
import assert from 'node:assert/strict'
import { axisMax, bandHeight, bandTone, bandWord, baseOfRole, eventSpans, formatValue, gapsOf, metricTests, metricsOf, niceMax, pathOf, secondAt, secondsOf, tableRows, xOf, yOf } from '../../src/problem/metrics.js'
import { groupOf, groupedRows, hasGenericTests, scaleBlocks } from '../../src/problem/result.js'

// a series as the judge sends it for a Run, short (5 seconds) so the numbers can be read by eye
const series = (extra = {}) => ({
  seconds: 5, bands: false, scenario: 'api dies', events: [{ at: 2, until: 4, label: 'kill api' }], traffic: [1, 1, 1, 1, 1],
  parts: [{ part: 'api', name: 'api', busy: [0.2, 0.3, 1.4, 0.9, 0.3] }, { part: 'api2', name: 'api2', busy: [0.2, 0.3, 0.5, 0.4, 0.3] }, { part: 'q', name: 'queue', busy: [0.1, 0.1, 0.1, 0.1, 0.1], queue: [0, 0, 12, 6, 0] }],
  functions: [{ name: 'get', targetMs: 200, latency: [50, 60, null, 120, 60], errorRate: [0, 0, 0.5, 0.01, 0] }],
  ...extra,
})
const result = (s, hidden = []) => ({
  scale: { estimate: true, bands: false, series: { 'part-dies': s }, tests: [{ id: 'part-dies', title: 'A part dies', kind: 'chaos', hidden: false, group: 'generic', status: 'passed' }, ...hidden] },
})

// Intent: a series is charted only for a visible test of the result; a hidden chaos test is a title, and a series the result does not list is never drawn
test('metricTests lists visible series and only the titles of hidden chaos tests', () => {
  const r = result(series(), [{ id: 'slow-store', title: 'Slow store', kind: 'chaos', hidden: true, group: 'generic', status: 'failed' }])
  r.scale.series['slow-store'] = series()
  r.scale.series.stray = series()
  const m = metricTests(r)
  assert.deepEqual(m.withSeries.map((x) => x.id), ['part-dies'])
  assert.deepEqual(m.hiddenTitles, [{ id: 'slow-store', title: 'Slow store', status: 'failed', group: 'generic' }])
  assert.deepEqual(metricTests({}), { withSeries: [], hiddenTitles: [] })
  assert.deepEqual(metricTests({ scale: { tests: [{ id: 'a', kind: 'chaos', hidden: false }], series: { a: { weird: true } } } }).withSeries, [], 'a shape that is not a series is left out')
})

// Intent: parts keep the colour of their role, two parts of one role differ by dash, a function has its own colour, and queue lines are only the parts that have a queue
test('metricsOf colours parts by role and tells equal roles apart by dash', () => {
  const roles = { api: 'compute', api2: 'compute', q: 'queue' }
  const m = metricsOf(series(), (id) => roles[id])
  assert.deepEqual(m.busy.lines.map((l) => l.base), ['sky', 'sky', 'lemon'])
  assert.notEqual(m.busy.lines[0].dash, m.busy.lines[1].dash)
  assert.deepEqual(m.queue.lines.map((l) => l.key), ['p:q'])
  assert.equal(m.queue.lines[0].base, m.busy.lines[2].base, 'a part looks the same in both charts')
  assert.equal(m.latency.refs[0].at, 200)
  assert.equal(baseOfRole('nope'), 'mist')
})

// Intent: the axis reaches the biggest value or reference line and is a round number; busy always shows its 100 % line
test('axisMax is a round number above the data and the reference lines', () => {
  const m = metricsOf(series(), () => null)
  assert.equal(axisMax(m.busy), 2)
  assert.equal(axisMax(m.latency), 200)
  assert.equal(axisMax({ id: 'busy', lines: [{ values: [0.1] }], refs: [] }), 1)
  assert.equal(niceMax(0), 1)
  assert.equal(niceMax(130), 200)
  assert.equal(niceMax(2.1), 2.5)
})

// Intent: a missing value (requests timed out) is a gap in the line and a mark, never a line to zero
test('pathOf breaks the line at a missing second', () => {
  const d = pathOf([1, 2, null, 4], 4, 40, 40)
  assert.equal((d.match(/M/g) || []).length, 2)
  assert.equal(d, 'M5.0 30.0L15.0 20.0M35.0 0.0')
  assert.deepEqual(gapsOf([1, null, 3, null]), [1, 3])
  assert.equal(pathOf([null, null], 1, 10, 10), '')
})

test('geometry: a value is drawn in the middle of its second and clamped to the plot', () => {
  assert.equal(xOf(0, 60, 60), 0.5)
  assert.equal(yOf(5, 10, 100), 50)
  assert.equal(yOf(99, 10, 100), 0)
  assert.equal(yOf(-1, 10, 100), 100)
  assert.equal(secondAt(0, 60, 60), 0)
  assert.equal(secondAt(59.9, 60, 60), 59)
  assert.equal(secondAt(60, 60, 60), 59)
  assert.equal(secondAt(-1, 60, 60), null)
  assert.equal(secondAt(61, 60, 60), null)
  assert.equal(secondsOf(series()), 5)
})

// Intent: an event shades from its start to its end, an event with no end runs to the end of the run, and one outside the run has no band
test('eventSpans clamps events to the run', () => {
  assert.deepEqual(eventSpans([{ at: 2, until: 4, label: 'a' }, { at: 3, label: 'b' }, { at: 70, until: 80, label: 'c' }, { until: 10, label: 'd' }], 60).map((e) => [e.from, e.to, e.label]), [[2, 4, 'a'], [3, 60, 'b'], [0, 10, 'd']])
})

// Intent: bands are described in words and in height as well as colour, and a Submit's table says the words
test('bands have words, heights and tones', () => {
  assert.equal(bandWord('busy', 2), 'over 100 %')
  assert.equal(bandWord('latency', 1), 'over the target')
  assert.equal(bandWord('queue', 9), 'unknown')
  assert.ok(bandHeight('busy', 0) < bandHeight('busy', 1) && bandHeight('busy', 1) < bandHeight('busy', 2))
  assert.equal(bandTone('busy', 1), 'warn')
  assert.equal(bandTone('errors', 1), 'bad')
  assert.equal(bandTone('queue', 0), 'ok')
  const banded = metricsOf(series({ bands: true, parts: [{ part: 'a', name: 'a', busy: [0, 1, 2] }] }), () => null)
  assert.deepEqual(tableRows(banded.busy, 3, true).map((r) => r.cells[0]), ['under 70 %', '70 to 100 %', 'over 100 %'])
  assert.equal(tableRows(metricsOf(series(), () => null).latency, 5, false)[2].cells[0], 'timed out')
})

test('formatValue says shares as percent, latency in ms and a gap as timed out', () => {
  assert.equal(formatValue('percent', 0.1234), '12.3 %')
  assert.equal(formatValue('ms', 120.04), '120 ms')
  assert.equal(formatValue('messages', 12), '12')
  assert.equal(formatValue('ms', null), 'timed out')
})

// Intent: the two groups come from test.group; a test with no group (an older stored result) is the problem's own
test('groups: generic is only what says so', () => {
  assert.equal(groupOf({ group: 'generic' }), 'generic')
  assert.equal(groupOf({}), 'problem')
  assert.equal(hasGenericTests({ results: [{ group: 'problem' }] }), false)
  assert.equal(hasGenericTests({ results: [], scale: { tests: [{ group: 'generic' }] } }), true)
  const g = groupedRows([{ id: 'a' }, { id: 'b', group: 'generic' }, { id: 'c', group: 'problem' }])
  assert.deepEqual([g.problem.map((r) => r.id), g.generic.map((r) => r.id)], [['a', 'c'], ['b']])
  const r = { scale: { tests: [{ id: 'p', kind: 'load', group: 'problem' }, { id: 'g', kind: 'load', group: 'generic' }, { id: 'x', kind: 'stress' }] } }
  assert.deepEqual(scaleBlocks(r, 'generic').load.map((t) => t.id), ['g'])
  assert.deepEqual(scaleBlocks(r, 'problem').stress.map((t) => t.id), ['x'])
  assert.equal(scaleBlocks(r).load.length, 2)
})
