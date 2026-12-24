// lldLayout: the code screen's layout rules as pure functions (FRONTEND.md 6.4): which sidebar view is open, how wide each view is and the bottom panel.
// No React and no window, so the unit tests walk every rule; useLldLayout.js connects them to pointers and storage. The HLD screen's own layout (layout.js,
// tk-layout) is not touched.

// Where the code screen's layout is kept: its own value, so the HLD screen's saved layout stays exactly as it was.
export const LLD_LAYOUT_KEY = 'tk-lld-layout'

// Sizes in rem (the site's unit, so they grow with the page): the default, the least and the most of each sidebar view and of the bottom panel.
// why separate widths: the Problem view holds prose and wants more room than the file tree, and each view keeps what the reader chose for it.
export const SIDE = Object.freeze({ files: { def: 15, min: 11, max: 32 }, problem: { def: 24, min: 16, max: 44 } })
export const PANEL = Object.freeze({ def: 12, min: 6, max: 30 })
export const VIEWS = Object.freeze(['files', 'problem'])
// why: a result is a page of text, and at the default height it shows only its headline
export const RESULT_SHARE = 0.45

export const DEFAULT_LLD_LAYOUT = Object.freeze({ view: 'files', open: true, widths: Object.freeze({ files: SIDE.files.def, problem: SIDE.problem.def }), panel: Object.freeze({ open: false, h: PANEL.def }) })

const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n))
const num = (v, fallback) => (typeof v === 'number' && Number.isFinite(v) ? v : fallback)

// Reads the stored value; anything that is not what serializeLldLayout wrote becomes the defaults, field by field, so a bad value never breaks the page.
export const parseLldLayout = (raw) => {
  let r = null
  try {
    r = JSON.parse(raw)
  } catch {
    return DEFAULT_LLD_LAYOUT
  }
  if (!r || typeof r !== 'object') return DEFAULT_LLD_LAYOUT
  const w = r.widths && typeof r.widths === 'object' ? r.widths : {}
  const p = r.panel && typeof r.panel === 'object' ? r.panel : {}
  const h = clamp(num(p.h, PANEL.def), PANEL.min, PANEL.max)
  // why the second test: a layout saved before `sized` existed holds a chosen height when it is not the default
  const sized = p.sized === true || (p.sized === undefined && h !== PANEL.def)
  return {
    view: VIEWS.includes(r.view) ? r.view : DEFAULT_LLD_LAYOUT.view,
    open: typeof r.open === 'boolean' ? r.open : DEFAULT_LLD_LAYOUT.open,
    widths: { files: clamp(num(w.files, SIDE.files.def), SIDE.files.min, SIDE.files.max), problem: clamp(num(w.problem, SIDE.problem.def), SIDE.problem.min, SIDE.problem.max) },
    panel: { open: typeof p.open === 'boolean' ? p.open : DEFAULT_LLD_LAYOUT.panel.open, h, ...(sized ? { sized } : {}) },
  }
}
export const serializeLldLayout = (l) => JSON.stringify({ view: l.view, open: l.open, widths: { files: Math.round(l.widths.files * 10) / 10, problem: Math.round(l.widths.problem * 10) / 10 }, panel: { open: l.panel.open, h: Math.round(l.panel.h * 10) / 10, sized: Boolean(l.panel.sized) } })

// The panel's height in rem as drawn: the reader's own choice; else, once there is a result, a good share of the window
export const panelHeight = (panel, hasResult, windowPx, remPx) => (panel.sized || !hasResult ? panel.h : clamp((windowPx * RESULT_SHARE) / remPx, PANEL.min, PANEL.max))

// A strip button: the open view's button closes the sidebar; the other one shows its view.
export const toggleView = (l, view) => (l.open && l.view === view ? { ...l, open: false } : { ...l, view, open: true })
export const setWidth = (l, view, rem) => {
  const next = clamp(rem, SIDE[view].min, SIDE[view].max)
  return l.widths[view] === next ? l : { ...l, widths: { ...l.widths, [view]: next } }
}
export const setPanelHeight = (l, rem) => {
  const next = clamp(rem, PANEL.min, PANEL.max)
  // why marked even at the same height: from here on the height is the reader's choice
  return l.panel.h === next && l.panel.sized ? l : { ...l, panel: { ...l.panel, h: next, sized: true } }
}
export const setPanelOpen = (l, open) => (l.panel.open === open ? l : { ...l, panel: { ...l.panel, open } })

// Keyboard on a resize handle: Home and End go to the limits, `grow` and `shrink` (key names) move it a rem. Returns the new size in rem, or null when the
// key is not a resize key.
export const nudgeSize = (value, key, { min, max }, grow, shrink) => {
  if (key === 'Home') return min
  if (key === 'End') return max
  if (key === grow) return clamp(value + 1, min, max)
  if (key === shrink) return clamp(value - 1, min, max)
  return null
}
