// Heatmap: the submission calendar of the profile page (FRONTEND.md 3.10): week columns by seven rows, month labels, a tooltip on hover, tap or
// keyboard, and a legend. It only draws what heatmap.js computed. It is plain DOM and CSS (no canvas, no library): about 370 small boxes.
import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { CELL, GAP, MINI_CELL, MINI_GAP, buildGrid, cellCenter, moveActive, tooltipText } from './heatmap.js'
import { rem, uiScale } from '../scale.js'

const ROW_LABELS = ['', 'Mon', '', 'Wed', '', 'Fri', '']
const LEVELS = [0, 1, 2, 3, 4]
// half the widest tooltip, in design px: scaled by uiScale() where used, since the tip's text grows with the root size
const TIP_HALF = 96

// `mini` draws the small version (smaller squares, no weekday labels, no legend) for the narrow right column of the lists and the dashboard; the rules and the keyboard are the same.
export const Heatmap = ({ window: range, days, mini = false }) => {
  const size = mini ? MINI_CELL : CELL
  const gap = mini ? MINI_GAP : GAP
  // why: CELL and GAP are design px. The squares are drawn in rem (so they grow with the page), while the tooltip is placed by script in real px, so the same sizes times the scale
  const u = uiScale()
  const grid = useMemo(() => buildGrid({ from: range.from, to: range.to, days }), [range.from, range.to, days])
  const [active, setActive] = useState(-1)
  const scrollRef = useRef(null)

  // Why scroll to the end after every new grid: on a phone the map is wider than the screen and the reader cares about the latest weeks, so it
  // must start at the right edge; where it all fits there is nothing to scroll and this does nothing. useLayoutEffect so the first paint is already there.
  useLayoutEffect(() => {
    const el = scrollRef.current
    if (el) el.scrollLeft = el.scrollWidth
    setActive(-1)
  }, [grid])

  const cell = active >= 0 ? grid.flat[active] : null

  // Why delegation: one handler on the box instead of 370 closures; each cell carries its reading index in data-i.
  // A mouse shows the tooltip while over a cell; a finger shows it on tap (and a second tap on the same cell hides it).
  const indexOf = (e) => {
    const i = e.target instanceof Element ? e.target.getAttribute('data-i') : null
    return i === null ? -1 : Number(i)
  }
  const onPointerOver = (e) => {
    if (e.pointerType !== 'mouse') return
    const i = indexOf(e)
    if (i >= 0) setActive(i)
  }
  const onClick = (e) => {
    const i = indexOf(e)
    setActive((now) => (i < 0 || i === now ? -1 : i))
  }
  // Why a focusable box and arrow keys instead of 370 tab stops: a keyboard reader needs to reach every day without tabbing through a year
  const onKeyDown = (e) => {
    const next = moveActive(active, e.key, grid.flat.length)
    if (next === null) return
    e.preventDefault()
    setActive(next)
    // keep the day in view when it is off the visible part of a scrolled phone map
    const el = scrollRef.current
    const target = grid.flat[next]
    if (el && target) {
      const x = cellCenter(target, size * u, gap * u).x
      if (x < el.scrollLeft || x > el.scrollLeft + el.clientWidth - 40 * u) el.scrollLeft = Math.max(0, x - el.clientWidth / 2)
    }
  }

  // Why clamp to the part of the map in view and not to the whole map: on a phone the box is scrolled, and a tooltip centred on a square near the visible edge
  // would be cut off by the box. TIP_HALF is half the widest tooltip ("No submissions on 28 Sep 2026"), so a clamped tip is always whole.
  const tip = cell && (() => {
    const { x, y } = cellCenter(cell, size * u, gap * u)
    const el = scrollRef.current
    const lo = (el ? el.scrollLeft : 0) + TIP_HALF * u
    const hi = (el ? el.scrollLeft + el.clientWidth : grid.cols * (size + gap) * u) - TIP_HALF * u
    return { left: Math.min(Math.max(x, lo), Math.max(lo, hi)), top: y }
  })()

  return (
    <div className={`hm${mini ? ' mini' : ''}`} style={{ '--cell': rem(size), '--gap': rem(gap), '--cols': grid.cols }}>
      <div className="hm-body">
        <div className="hm-axis" aria-hidden="true">
          {ROW_LABELS.map((label, i) => <span key={i}>{label}</span>)}
        </div>
        <div
          className="hm-scroll"
          ref={scrollRef}
          tabIndex={0}
          role="group"
          aria-label="Submission calendar. Use the arrow keys to move between days."
          onKeyDown={onKeyDown}
          onBlur={() => setActive(-1)}
        >
          <div className="hm-inner" onPointerOver={onPointerOver} onPointerLeave={(e) => { if (e.pointerType === 'mouse') setActive(-1) }} onClick={onClick}>
            <div className="hm-months" aria-hidden="true">
              {grid.months.map((m) => <span key={m.col} style={{ '--col': m.col }}>{m.text}</span>)}
            </div>
            <div className="hm-grid">
              {grid.weeks.map((week, c) => week.map((day, r) => (day
                ? <i key={`${c}-${r}`} className={`hm-cell l${day.level}${day.index === active ? ' on' : ''}`} data-i={day.index} />
                : <i key={`${c}-${r}`} className="hm-blank" />)))}
            </div>
            {/* the top two rows have no room above them inside the scrolling box (it would clip the tip), so their tooltip opens below the square */}
            {cell && <div className={`hm-tip${cell.row < 2 ? ' below' : ''}`} style={{ left: tip.left, top: tip.top }} aria-hidden="true">{tooltipText(cell)}</div>}
          </div>
        </div>
      </div>
      {/* the same words for a screen reader, since the boxes are not read one by one */}
      <p className="sr-only" role="status" aria-live="polite">{cell ? tooltipText(cell) : ''}</p>
      {!mini && (
        <div className="hm-legend small muted" aria-hidden="true">
          Less
          {LEVELS.map((l) => <i key={l} className={`hm-cell l${l}`} />)}
          More
        </div>
      )}
    </div>
  )
}
