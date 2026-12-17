// Metrics: the "Metrics" sub-tab of the Test Result console (FRONTEND.md 7.2). For each visible chaos test, four small charts over its 60 simulated seconds (busy per part,
// latency per function against its target, queue depth, error rate), the events shaded and named, a hover readout, and the legend as chips in the parts' canvas colours.
// Hand-written SVG on theme tokens (no chart library), keyboard and screen-reader reachable (arrow keys read each second, and every chart has its table). A Run draws exact lines
// (an estimate); a Submit draws bands only, as banded bars, and a hidden test is a title: nothing is drawn that the judge did not send (JUDGE.md 7.2, 8.10).
import { useMemo, useState } from 'react'
import {
  BAND_WORDS,
  axisMax,
  bandHeight,
  bandTone,
  bandWord,
  eventSpans,
  formatValue,
  gapsOf,
  metricTests,
  metricsOf,
  pathOf,
  secondAt,
  secondsOf,
  tableRows,
  xOf,
  yOf,
} from './metrics.js'

// Why these numbers: a viewBox of this size is read at 1:1 or larger in the console's usual width, so the 9-unit labels stay legible, and the plot keeps room for the axis labels
const W = 360
const ML = 34
const MR = 6
const MT = 16
const MB = 16
const PW = W - ML - MR
const ROW_H = 14

const colorOf = (base) => `var(--${base}-edge)`

// Why a tick label only at 0 and the top: small multiples are read for their shape, and the readout gives the exact number
const Axis = ({ metric, max, h, unit }) => (
  <g className="mx-axis" aria-hidden="true">
    <line x1={ML} x2={W - MR} y1={MT + h} y2={MT + h} />
    <line x1={ML} x2={W - MR} y1={MT} y2={MT} className="grid" />
    <text x={ML - 4} y={MT + 3} textAnchor="end">{formatValue(unit, max)}</text>
    <text x={ML - 4} y={MT + h} textAnchor="end">{formatValue(unit, 0)}</text>
    {[0, 20, 40, 60].map((s) => (
      <text key={s} x={ML + (s / 60) * PW} y={MT + h + 11} textAnchor="middle">{s} s</text>
    ))}
    <title>{metric.title}</title>
  </g>
)

// The shaded stretch of each event with its name, behind the lines. Why labelled inside the chart: a band nobody can name is decoration; the label is clipped to its own band so
// neighbouring events never overprint.
const EventBands = ({ spans, n, h, idPrefix }) => (
  <g className="mx-events" aria-hidden="true">
    {spans.map((e, i) => {
      const x = ML + (e.from / n) * PW
      const w = ((e.to - e.from) / n) * PW
      return (
        <g key={i}>
          <clipPath id={`${idPrefix}-ev${i}`}><rect x={x} y={0} width={w} height={MT + h} /></clipPath>
          <rect x={x} y={MT} width={w} height={h} className="band" />
          <text x={x + 2} y={MT - 4} clipPath={`url(#${idPrefix}-ev${i})`}>{e.label}</text>
        </g>
      )
    })}
  </g>
)

// What a pointer or the arrow keys are reading: a thin line at that second
const Cursor = ({ t, n, h }) => (t === null ? null : <line className="mx-cursor" x1={ML + xOf(t, n, PW)} x2={ML + xOf(t, n, PW)} y1={MT} y2={MT + h} aria-hidden="true" />)

// the chart's table alternative: the same values as words, one row a second. Why folded: 60 rows is a lot, but a screen reader and a reader who wants the number have it.
const DataTable = ({ metric, n, banded }) => (
  <details className="mx-table">
    <summary>Table of values</summary>
    <div className="mx-table-scroll">
      <table>
        <caption className="sr-only">{metric.title} by second{banded ? ', as bands' : ''}</caption>
        <thead>
          <tr>
            <th scope="col">Second</th>
            {metric.lines.map((l) => <th scope="col" key={l.key}>{l.label}</th>)}
          </tr>
        </thead>
        <tbody>
          {tableRows(metric, n, banded).map((r) => (
            <tr key={r.second}>
              <th scope="row">{r.second}</th>
              {r.cells.map((c, i) => <td key={i}>{c}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  </details>
)

// The one reading line under a chart's title: the second, each shown line's value, and the events on at that second. Why text and not only a tooltip: it is the screen reader's
// view of the chart and works without a pointer.
const Readout = ({ metric, t, spans, shown, banded }) => {
  if (t === null) return <p className="mx-readout muted small">Point at the chart, or focus it and use the arrow keys, to read each second.</p>
  const on = spans.filter((e) => t >= e.from && t < e.to).map((e) => e.label)
  return (
    <p className="mx-readout small" aria-live="off">
      <strong>{t} s</strong>
      {shown.map((l) => (
        <span key={l.key}> · {l.label} {banded ? bandWord(metric.id, l.values[t]) : formatValue(metric.unit, l.values[t])}</span>
      ))}
      {on.length > 0 && <span className="muted"> · {on.join(', ')}</span>}
    </p>
  )
}

// moves the read second with the keys; Escape lets go. Why Home and End: a 60 s chart is quicker to scan from its ends.
const keyMove = (e, t, n, setT) => {
  const to = { ArrowLeft: Math.max(0, (t === null ? n : t) - 1), ArrowRight: t === null ? 0 : Math.min(n - 1, t + 1), Home: 0, End: n - 1, Escape: null }[e.key]
  if (to === undefined) return
  e.preventDefault()
  setT(to)
}

// A line chart: every shown line over the seconds, its reference lines (the 100 % mark, a function's target), the events behind, a mark at each second with no value
const LineChart = ({ metric, n, spans, hiddenKeys, t, setT, idPrefix }) => {
  const h = 88
  const max = axisMax(metric)
  const shown = metric.lines.filter((l) => !hiddenKeys.has(l.key))
  const refs = metric.refs.filter((r) => r.at <= max && !(r.key && hiddenKeys.has(r.key)))
  const onMove = (e) => {
    const r = e.currentTarget.getBoundingClientRect()
    const px = ((e.clientX - r.left) / r.width) * W - ML
    setT(secondAt(px, PW, n))
  }
  return (
    <figure className="mx-chart" data-testid={`chart-${metric.id}`}>
      <figcaption><strong>{metric.title}</strong> <span className="muted small">({metric.unit})</span></figcaption>
      <Readout metric={metric} t={t} spans={spans} shown={shown} banded={false} />
      <svg
        viewBox={`0 0 ${W} ${MT + h + MB}`}
        role="img"
        tabIndex={0}
        aria-label={`${metric.title} over ${n} seconds, ${shown.length} lines. Use the arrow keys to read each second; a table of the values is below.`}
        onPointerMove={onMove}
        onPointerLeave={() => setT(null)}
        onKeyDown={(e) => keyMove(e, t, n, setT)}
        onBlur={() => setT(null)}
      >
        <EventBands spans={spans} n={n} h={h} idPrefix={idPrefix} />
        <Axis metric={metric} max={max} h={h} unit={metric.unit} />
        <g transform={`translate(${ML} ${MT})`}>
          {refs.map((r, i) => (
            <line key={i} x1={0} x2={PW} y1={yOf(r.at, max, h)} y2={yOf(r.at, max, h)} className="mx-ref" style={r.base ? { stroke: colorOf(r.base) } : undefined}><title>{r.label}</title></line>
          ))}
          {shown.map((l) => (
            <g key={l.key}>
              <path d={pathOf(l.values, max, PW, h)} className="mx-line" style={{ stroke: colorOf(l.base) }} strokeDasharray={l.dash || undefined} />
              {gapsOf(l.values).map((i) => (
                <text key={i} x={xOf(i, n, PW)} y={4} textAnchor="middle" className="mx-gap" style={{ fill: colorOf(l.base) }}>×</text>
              ))}
            </g>
          ))}
        </g>
        <Cursor t={t} n={n} h={h} />
      </svg>
      <DataTable metric={metric} n={n} banded={false} />
    </figure>
  )
}

// The same chart for a Submit: one strip of bars a line (one bar a second), its height and colour both the band, never a line through numbers the judge did not send.
const BandChart = ({ metric, n, spans, hiddenKeys, t, setT, idPrefix }) => {
  const shown = metric.lines.filter((l) => !hiddenKeys.has(l.key))
  const h = Math.max(shown.length, 1) * ROW_H
  const onMove = (e) => {
    const r = e.currentTarget.getBoundingClientRect()
    setT(secondAt(((e.clientX - r.left) / r.width) * W - ML, PW, n))
  }
  return (
    <figure className="mx-chart" data-testid={`chart-${metric.id}`}>
      <figcaption><strong>{metric.title}</strong> <span className="muted small">({BAND_WORDS[metric.id].join(', ')})</span></figcaption>
      <Readout metric={metric} t={t} spans={spans} shown={shown} banded />
      <svg
        viewBox={`0 0 ${W} ${MT + h + MB}`}
        role="img"
        tabIndex={0}
        aria-label={`${metric.title} over ${n} seconds as bands, one bar a second. Use the arrow keys to read each second; a table is below.`}
        onPointerMove={onMove}
        onPointerLeave={() => setT(null)}
        onKeyDown={(e) => keyMove(e, t, n, setT)}
        onBlur={() => setT(null)}
      >
        <EventBands spans={spans} n={n} h={h} idPrefix={idPrefix} />
        <g className="mx-axis" aria-hidden="true">
          {[0, 20, 40, 60].map((s) => <text key={s} x={ML + (s / 60) * PW} y={MT + h + 11} textAnchor="middle">{s} s</text>)}
        </g>
        {shown.map((l, row) => (
          <g key={l.key} transform={`translate(0 ${MT + row * ROW_H})`}>
            <text x={ML - 4} y={ROW_H - 4} textAnchor="end" className="mx-rowlabel" aria-hidden="true">{l.label.length > 6 ? `${l.label.slice(0, 5)}…` : l.label}</text>
            {l.values.map((v, i) => {
              const bh = (ROW_H - 3) * bandHeight(metric.id, v)
              return <rect key={i} x={ML + (i / n) * PW} y={ROW_H - 1 - bh} width={PW / n - 0.4} height={bh} className={`mx-bar bar-${bandTone(metric.id, v)}`} />
            })}
          </g>
        ))}
        <Cursor t={t} n={n} h={h} />
      </svg>
      <DataTable metric={metric} n={n} banded />
    </figure>
  )
}

// a legend chip in the line's own colour and dash; pressing it hides or shows the line. Why a button with aria-pressed: the chip is the only way to cut a crowded chart down.
const Chip = ({ line, off, onToggle }) => (
  <button type="button" className={`mx-chip ${off ? 'off' : ''}`} aria-pressed={!off} onClick={onToggle} style={{ '--c': `var(--${line.base})`, '--e': colorOf(line.base) }}>
    <svg width="18" height="8" viewBox="0 0 18 8" aria-hidden="true"><line x1="0" x2="18" y1="4" y2="4" stroke="var(--e)" strokeWidth="2" strokeDasharray={line.dash || undefined} /></svg>
    {line.label}
  </button>
)

// Why `roleOf` and `nameOf` come from the page: the series names parts by canvas id, and the colour of a part is its role's (catalog), which the result does not carry
export const Metrics = ({ result, roleOf }) => {
  const { withSeries, hiddenTitles } = useMemo(() => metricTests(result), [result])
  const [pick, setPick] = useState(null)
  const [hiddenKeys, setHiddenKeys] = useState(() => new Set())
  const [t, setT] = useState(null)
  const current = withSeries.find((x) => x.id === pick) || withSeries[0] || null
  const metrics = useMemo(() => (current ? metricsOf(current.series, roleOf) : null), [current, roleOf])

  if (!withSeries.length) {
    return (
      <div className="metrics" data-testid="metrics">
        <p className="muted small">
          {result && result.scale ? 'No metrics over time for this result.' : 'Metrics over time appear when the design reaches the scale stage.'}
          {' '}They come from the problem&apos;s chaos tests, which kill, slow or cut a part for a few seconds while traffic runs.
        </p>
        {hiddenTitles.map((h) => <p key={h.id} className="small" data-testid="hidden-metric">Hidden test {h.title}: <span className={h.status === 'passed' ? 'ok-text' : 'bad-text'}>{h.status}</span> (no chart for a hidden test)</p>)}
      </div>
    )
  }

  const { series } = current
  const banded = series.bands === true
  const n = secondsOf(series)
  const spans = eventSpans(series.events, n)
  const toggle = (key) => setHiddenKeys((s) => { const next = new Set(s); if (next.has(key)) next.delete(key); else next.add(key); return next })
  const Chart = banded ? BandChart : LineChart
  const prefix = `mx-${current.id}`.replace(/[^a-zA-Z0-9_-]/g, '_')
  // the legend: parts (busy, queue) and functions (latency, errors); a metric with no lines (no queue in this design) is left out
  const partLines = metrics.busy.lines
  const fnLines = metrics.latency.lines
  const groups = withSeries.reduce((acc, x) => ((acc[x.group] = acc[x.group] || []).push(x), acc), {})

  return (
    <div className="metrics" data-testid="metrics">
      <div className="mx-head">
        <label>
          <span className="small muted">Test </span>
          <select value={current.id} onChange={(e) => { setPick(e.target.value); setT(null) }} aria-label="Test to chart">
            {Object.entries(groups).map(([g, list]) => (
              <optgroup key={g} label={g === 'generic' ? 'Generic' : 'Problem'}>
                {list.map((x) => <option key={x.id} value={x.id}>{x.title}{x.status === 'failed' ? ' (failed)' : ''}</option>)}
              </optgroup>
            ))}
          </select>
        </label>
        <p className="small muted">
          {series.scenario ? `${series.scenario}. ` : ''}
          {banded ? 'Submit shows bands only, not the exact figures.' : 'Estimate: Submit also measures your code on hidden inputs.'}
        </p>
      </div>
      <div className="mx-legend" role="group" aria-label="Lines shown">
        {partLines.map((l) => <Chip key={l.key} line={l} off={hiddenKeys.has(l.key)} onToggle={() => toggle(l.key)} />)}
        {fnLines.map((l) => <Chip key={l.key} line={l} off={hiddenKeys.has(l.key)} onToggle={() => toggle(l.key)} />)}
      </div>
      <div className="mx-grid">
        <Chart metric={metrics.busy} n={n} spans={spans} hiddenKeys={hiddenKeys} t={t} setT={setT} idPrefix={`${prefix}-busy`} />
        <Chart metric={metrics.latency} n={n} spans={spans} hiddenKeys={hiddenKeys} t={t} setT={setT} idPrefix={`${prefix}-lat`} />
        {metrics.queue.lines.length > 0 && <Chart metric={metrics.queue} n={n} spans={spans} hiddenKeys={hiddenKeys} t={t} setT={setT} idPrefix={`${prefix}-q`} />}
        <Chart metric={metrics.errors} n={n} spans={spans} hiddenKeys={hiddenKeys} t={t} setT={setT} idPrefix={`${prefix}-err`} />
      </div>
      {!banded && <p className="small muted">× marks a second when the requests timed out (no latency to draw).</p>}
      {hiddenTitles.map((h) => <p key={h.id} className="small" data-testid="hidden-metric">Hidden test {h.title}: <span className={h.status === 'passed' ? 'ok-text' : 'bad-text'}>{h.status}</span> (no chart for a hidden test)</p>)}
    </div>
  )
}
