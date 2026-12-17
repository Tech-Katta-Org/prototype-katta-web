// The Metrics sub-tab's rules (FRONTEND.md 7.2): which tests have a 60 second series, how a series becomes lines or bands, the colours of the parts and the numbers a hover reads.
// Pure functions of the result, so the geometry, the colour choice and the "bands only, never an invented line" rule are unit-tested without a browser.

// Why 60: the judge's chaos run is 60 simulated seconds in 1 s steps (JUDGE.md 8.10); a series that says otherwise is drawn at its own length
export const SECONDS = 60

// Why a table from role to pastel: a part keeps the colour its kind has on the canvas (the --k-* tokens in tokens.css), so a legend chip is recognised at a glance.
// Several parts of one role are told apart by their dash, not by inventing more colours. A role the table does not know is mist, the canvas's neutral.
const ROLE_BASE = { compute: 'sky', proxy: 'lilac', cache: 'peach', 'edge-cache': 'peach', store: 'mint', queue: 'lemon', fanout: 'lime', source: 'mist', sink: 'rose' }
export const baseOfRole = (role) => ROLE_BASE[role] || 'mist'

// Why a fixed cycle for functions: a function is not a part, so it has no canvas colour; each gets the next pastel in the order the judge lists them (stable between Runs)
const FN_BASES = ['sky', 'lilac', 'peach', 'mint', 'lemon', 'rose', 'lime', 'mist']
// Why several dashes: two lines of one colour (two servers) must still differ without colour (WCAG 1.4.1)
const DASHES = ['', '6 3', '2 3', '8 3 2 3', '1 3']

// ---- which tests have something to draw ----

// The scale tests of a result, split for the picker: those with a series (visible chaos tests), and the hidden ones, of which only the title and status are known (JUDGE.md 7.2).
// Why the series is read through the test list and never taken from `scale.series` alone: a series whose test is hidden (or unknown) is dropped, so nothing of a hidden test is drawn.
export const metricTests = (result) => {
  const scale = result && result.scale
  const tests = (scale && Array.isArray(scale.tests) && scale.tests) || []
  const series = (scale && scale.series) || {}
  const withSeries = []
  const hiddenTitles = []
  for (const t of tests) {
    if (t.hidden) {
      if (t.kind === 'chaos') hiddenTitles.push({ id: t.id, title: t.title, status: t.status, group: t.group || 'problem' })
      continue
    }
    const s = series[t.id]
    if (s && isSeries(s)) withSeries.push({ id: t.id, title: t.title, status: t.status, group: t.group || 'problem', series: s })
  }
  return { withSeries, hiddenTitles }
}

// Why checked: the series comes from a stored submission or another version of the judge; a shape that is not the one drawn here must be left out, not crash the console
const isSeries = (s) => s && typeof s === 'object' && Array.isArray(s.parts) && Array.isArray(s.functions) && Array.isArray(s.events)

// ---- the four charts ----

// Which seconds a series covers: the longest array it holds (the judge sends all of them the same length)
export const secondsOf = (series) => {
  let n = 0
  for (const p of series.parts || []) n = Math.max(n, (p.busy || []).length, (p.queue || []).length)
  for (const f of series.functions || []) n = Math.max(n, (f.latency || []).length, (f.errorRate || []).length)
  return n || Number(series.seconds) || SECONDS
}

// The lines of each metric, from the series. `roleOf(partId)` is the part's role on the canvas (null when unknown). Every line has a stable `key` (the legend's toggle),
// a colour base and a dash, the label to read, and its values (null = no value that second, drawn as a gap and a mark).
export const metricsOf = (series, roleOf = () => null) => {
  const seen = new Map()
  const partStyle = (id) => {
    const base = baseOfRole(roleOf(id))
    const n = seen.get(base) || 0
    seen.set(base, n + 1)
    return { base, dash: DASHES[n % DASHES.length] }
  }
  const partLine = (p, field) => ({ key: `p:${p.part}`, label: p.name || p.part, values: p[field], ...styleFor.get(p.part) })
  // one style per part, in the order the judge lists them, so the busy chart and the queue chart give a part the same look
  const styleFor = new Map()
  for (const p of series.parts) styleFor.set(p.part, partStyle(p.part))
  const fnStyle = (i) => ({ base: FN_BASES[i % FN_BASES.length], dash: DASHES[Math.floor(i / FN_BASES.length) % DASHES.length] })
  const fns = series.functions.map((f, i) => ({ f, ...fnStyle(i) }))
  return {
    busy: { id: 'busy', title: 'Busy', unit: 'percent', lines: series.parts.map((p) => partLine(p, 'busy')), refs: [{ at: 1, label: '100 %' }] },
    latency: {
      id: 'latency',
      title: 'Latency',
      unit: 'ms',
      lines: fns.map(({ f, base, dash }) => ({ key: `f:${f.name}`, label: f.name, base, dash, values: f.latency })),
      // Why one dashed line per function at its own target: a function over its target is the whole point of the chart
      refs: fns.map(({ f, base }) => ({ at: f.targetMs, label: `${f.name} target ${f.targetMs} ms`, base, key: `f:${f.name}` })),
    },
    queue: { id: 'queue', title: 'Queue depth', unit: 'messages', lines: series.parts.filter((p) => Array.isArray(p.queue)).map((p) => partLine(p, 'queue')), refs: [] },
    errors: {
      id: 'errors',
      title: 'Error rate',
      unit: 'percent',
      lines: fns.map(({ f, base, dash }) => ({ key: `f:${f.name}`, label: f.name, base, dash, values: f.errorRate })),
      refs: [],
    },
  }
}

// ---- geometry ----

// A round maximum above `v` (1, 2, 2.5, 5, 10 times a power of ten), so the axis ends on a number a reader can say
export const niceMax = (v) => {
  if (!(v > 0) || !Number.isFinite(v)) return 1
  const pow = 10 ** Math.floor(Math.log10(v))
  return ([1, 2, 2.5, 5, 10].map((m) => m * pow).find((c) => c >= v - 1e-12)) || 10 * pow
}

// The top of a chart's axis: the highest value or reference line, never below the metric's own floor (busy shows the 100 % line, a queue at least 1)
export const axisMax = (metric) => {
  let top = 0
  for (const l of metric.lines) for (const v of l.values || []) if (Number.isFinite(v) && v > top) top = v
  for (const r of metric.refs) if (Number.isFinite(r.at) && r.at > top) top = r.at
  const floor = metric.id === 'busy' ? 1 : metric.id === 'errors' ? 0.01 : 1
  return niceMax(Math.max(top, floor))
}

// x of the middle of second `i` in a plot `w` wide with `n` seconds: a value is the average of its second, so it sits in the middle of it
export const xOf = (i, n, w) => ((i + 0.5) / n) * w
// y of value `v` in a plot `h` high that goes up to `max`; 0 is the bottom
export const yOf = (v, max, h) => h - (Math.min(Math.max(v, 0), max) / max) * h

// An SVG path through the values, broken at each missing value (null: the requests timed out), so a gap is a gap and never a line to zero.
// Returns '' when nothing can be drawn.
export const pathOf = (values, max, w, h) => {
  const n = values.length
  let d = ''
  let pen = false
  for (let i = 0; i < n; i++) {
    const v = values[i]
    if (!Number.isFinite(v)) {
      pen = false
      continue
    }
    d += `${pen ? 'L' : 'M'}${xOf(i, n, w).toFixed(1)} ${yOf(v, max, h).toFixed(1)}`
    pen = true
  }
  return d
}

// The seconds with no value, for the mark drawn where a latency has none
export const gapsOf = (values) => values.flatMap((v, i) => (Number.isFinite(v) ? [] : [i]))

// The second (0-based) under a pointer at `px` pixels from the plot's left edge, in a plot `w` pixels wide; null outside it
export const secondAt = (px, w, n) => {
  if (!(w > 0) || px < 0 || px > w) return null
  return Math.min(n - 1, Math.floor((px / w) * n))
}

// The shaded span of each event as fractions of the run, clamped to it; an event that ends before it starts has no span
export const eventSpans = (events, n) =>
  (events || [])
    .map((e) => ({ from: Math.max(0, Number(e.at) || 0), to: Math.min(n, Number.isFinite(e.until) ? e.until : n), label: e.label || '' }))
    .filter((e) => e.to > e.from)

// ---- the words ----

// A value as the reader says it: busy and error rates are shares, latency is milliseconds, a queue is a count
export const formatValue = (unit, v) => {
  if (!Number.isFinite(v)) return 'timed out'
  if (unit === 'percent') return `${Math.round(v * 1000) / 10} %`
  if (unit === 'ms') return `${Math.round(v * 10) / 10} ms`
  return String(Math.round(v * 10) / 10)
}

// What a band means for each metric (JUDGE.md 8.10): busy has three, the others two. The word is what the bar chart and its table say, so colour is never the only signal.
export const BAND_WORDS = {
  busy: ['under 70 %', '70 to 100 %', 'over 100 %'],
  latency: ['within the target', 'over the target'],
  queue: ['empty', 'backlog'],
  errors: ['within the limit', 'over the limit'],
}
export const bandWord = (metricId, v) => (BAND_WORDS[metricId] || [])[v] || 'unknown'
// the share of a bar's height each band fills, so height tells the band as well as colour: low, middle, full
export const bandHeight = (metricId, v) => (BAND_WORDS[metricId].length === 3 ? [0.3, 0.65, 1][v] || 0 : [0.3, 1][v] || 0)
// the tone of a band for its colour: the first is fine, the last is bad, the one between is amber
export const bandTone = (metricId, v) => (v <= 0 ? 'ok' : v >= BAND_WORDS[metricId].length - 1 ? 'bad' : 'warn')

// The rows of a metric's table alternative: one per second, one column per line (the same values the chart draws)
export const tableRows = (metric, n, banded) =>
  Array.from({ length: n }, (_, i) => ({
    second: i,
    cells: metric.lines.map((l) => (banded ? bandWord(metric.id, l.values[i]) : formatValue(metric.unit, l.values[i]))),
  }))
