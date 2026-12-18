// layout: the problem page's panel rules as pure functions (FRONTEND.md 4.1): divider limits, fold, full size, what is remembered and the grid tracks
// they produce. No React and no window, so the unit tests walk every rule; useLayout.js only connects them to pointers, storage and the screen size.

import { rem } from '../scale.js'

// Where the layout is kept: one small JSON value for the reader, the same for every problem (spec 4.1).
export const LAYOUT_KEY = 'tk-layout'

// Spec defaults: the problem gets 38% of the width, the console 30% of the right side's height.
export const DEFAULT_LAYOUT = Object.freeze({ h: 38, v: 30, folded: Object.freeze({ problem: false, design: false, console: false }) })

// Minimum sizes in design px, the px of a 16 px root (spec 4.1): below these a panel stops being usable (a canvas under 360 x 240 cannot be worked in; a console under 120 hides its tab bar).
export const MIN = Object.freeze({ problem: 300, design: Object.freeze({ w: 360, h: 240 }), console: 120 })

// The thickness of a divider and the grey gutter around the panels, and of a folded panel's bar: 8 px as on LeetCode, 36 px so a bar is a real touch target.
// why: these are design px, not real ones: the stylesheet is rem, so on a wide screen a panel's minimum and the gutter are bigger in real pixels. The tracks below
// are therefore written in rem, and the drag maths (Divider.jsx) converts the pointer to design px before comparing with MIN, so a divider stops where the CSS says.
export const GUTTER = 8
export const BAR = 36

// Under this width the panels stack in one scrolling column (spec 4.1); also the narrowest width at which the side-by-side minimums (300 + 360) fit with gutters.
export const NARROW = 900

export const PANELS = Object.freeze(['problem', 'design', 'console'])

const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n))
const num = (v, fallback) => (typeof v === 'number' && Number.isFinite(v) ? v : fallback)

// The problem panel's width as a percent of the page, kept so both the problem (300 px) and the right side (360 px) keep their minimum. `width` is the
// space the two share. If the window is too small for both minimums, the problem's minimum yields, so the result is always a number inside 0..100.
export const clampH = (pct, width) => {
  if (!(width > 0)) return clamp(pct, 10, 90)
  const lo = ((MIN.problem + GUTTER) / width) * 100
  const hi = 100 - ((MIN.design.w + GUTTER) / width) * 100
  return lo > hi ? clamp(pct, 10, 90) : clamp(pct, lo, hi)
}

// The console's height as a percent of the right side, kept so the design keeps 240 px and the console 120 px.
export const clampV = (pct, height) => {
  if (!(height > 0)) return clamp(pct, 10, 90)
  const lo = ((MIN.console + GUTTER) / height) * 100
  const hi = 100 - ((MIN.design.h + GUTTER) / height) * 100
  return lo > hi ? clamp(pct, 10, 90) : clamp(pct, lo, hi)
}

// Reads the stored value. Anything that is not what writeLayout wrote (a hand edit, an older shape, garbage) becomes the defaults, field by field, so
// a bad value never crashes the page or leaves a panel with no size. Pure: `raw` is the stored string.
export const parseLayout = (raw) => {
  let r = null
  try {
    r = JSON.parse(raw)
  } catch {
    return DEFAULT_LAYOUT
  }
  if (!r || typeof r !== 'object') return DEFAULT_LAYOUT
  const folded = { problem: r.folded && r.folded.problem === true, design: r.folded && r.folded.design === true, console: r.folded && r.folded.console === true }
  // a stored layout with every panel folded would open to nothing; the page cannot recover from that by itself, so it is dropped
  if (folded.problem && folded.design && folded.console) return DEFAULT_LAYOUT
  return { h: clamp(num(r.h, DEFAULT_LAYOUT.h), 5, 95), v: clamp(num(r.v, DEFAULT_LAYOUT.v), 5, 95), folded }
}

export const serializeLayout = (layout) => JSON.stringify({ h: Math.round(layout.h * 10) / 10, v: Math.round(layout.v * 10) / 10, folded: layout.folded })

// Fold or open a panel. The last open panel cannot be folded (the page would be empty with nothing to click but bars), so that request changes nothing.
export const toggleFold = (layout, panel) => {
  const open = PANELS.filter((p) => !layout.folded[p])
  if (!layout.folded[panel] && open.length === 1) return layout
  return { ...layout, folded: { ...layout.folded, [panel]: !layout.folded[panel] } }
}

// Full size is for this visit only (Esc leaves it), so it is not part of the stored layout: pressing the button of the panel that is full size leaves it,
// pressing another panel's button moves full size there.
export const toggleFull = (full, panel) => (full === panel ? null : panel)

// A folded panel has no room to be full size, so unfolding comes with it: asking for full size on a folded panel shows it open.
export const openForFull = (layout, panel) => (layout.folded[panel] ? { ...layout, folded: { ...layout.folded, [panel]: false } } : layout)

// "Layout" in the top bar: back to the defaults, full size left too.
export const resetLayout = () => DEFAULT_LAYOUT

// The grid tracks for the side-by-side layout. `full` (a panel id or null) makes that panel take the page and drops the others to nothing; otherwise the
// problem column is `h`% (or a bar when folded) and the right column's rows are design, divider, console in fr units so the divider never moves them by rounding.
export const tracks = (layout, full) => {
  if (full === 'problem') return { cols: 'minmax(0, 1fr) 0px 0px', rows: 'minmax(0, 1fr) 0px 0px', hide: { design: true, console: true, dividerH: true, dividerV: true } }
  if (full === 'design') return { cols: '0px 0px minmax(0, 1fr)', rows: 'minmax(0, 1fr) 0px 0px', hide: { problem: true, console: true, dividerH: true, dividerV: true } }
  if (full === 'console') return { cols: '0px 0px minmax(0, 1fr)', rows: '0px 0px minmax(0, 1fr)', hide: { problem: true, design: true, dividerH: true, dividerV: true } }
  // why: a bar and a gutter as rem, so they grow with the rest of the page (the 0px tracks above are nothing, in any unit)
  const BARr = rem(BAR), GUTr = rem(GUTTER)
  const f = layout.folded
  const rightFolded = f.design && f.console
  const cols = `${f.problem ? BARr : rightFolded ? 'minmax(0, 1fr)' : `minmax(0, ${layout.h}fr)`} ${GUTr} ${rightFolded ? BARr : f.problem ? 'minmax(0, 1fr)' : `minmax(0, ${100 - layout.h}fr)`}`
  const design = f.design ? BARr : f.console ? 'minmax(0, 1fr)' : `minmax(0, ${100 - layout.v}fr)`
  const cons = f.console ? BARr : f.design ? 'minmax(0, 1fr)' : `minmax(0, ${layout.v}fr)`
  return { cols, rows: `${design} ${GUTr} ${cons}`, hide: {} }
}

// A divider between two open panels can be dragged; next to a folded panel it has nothing to move. (The horizontal one also has nothing to move when the
// whole right side is folded to bars.)
export const canDragH = (layout, full) => !full && !layout.folded.problem && !(layout.folded.design && layout.folded.console)
export const canDragV = (layout, full) => !full && !layout.folded.design && !layout.folded.console

// The new percent for a divider dragged to a pointer position: `pos` is the pointer's offset from the start of the shared space, `size` that space's length.
// The vertical divider measures the console from the bottom, hence the 100 - .
export const dragH = (pos, size) => clampH((pos / size) * 100, size)
export const dragV = (pos, size) => clampV(100 - (pos / size) * 100, size)

// Keyboard on a divider (arrow keys move it 2%, Home / End to the limits): the divider is a separator a keyboard reader can adjust (FRONTEND.md 8: every control is reachable).
export const nudge = (value, key, limits) => {
  const [lo, hi] = limits
  if (key === 'Home') return lo
  if (key === 'End') return hi
  const step = key === 'ArrowLeft' || key === 'ArrowUp' ? -2 : key === 'ArrowRight' || key === 'ArrowDown' ? 2 : 0
  return clamp(value + step, lo, hi)
}

// The lowest and highest percent a divider may take at the current size, for the keyboard (Home / End) and for aria-valuemin / aria-valuemax.
export const limitsH = (width) => [clampH(0, width), clampH(100, width)]
export const limitsV = (height) => [clampV(0, height), clampV(100, height)]
