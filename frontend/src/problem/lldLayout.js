// lldLayout: the code screen's layout rules as pure functions (FRONTEND.md 6.4): which sidebar view is open and how wide each view is, the bottom panel, the
// "can call" line, the Errors list, and the rows and keys of the file tree. No React and no window, so the unit tests walk every rule; useLldLayout.js
// connects them to pointers and storage. The HLD screen's own layout (layout.js, tk-layout) is not touched.
import { buildLayout, reach, wiringProblems } from './wiring.js'
import { scan } from './python-check.js'
import { stemOf } from './files.js'
import { fileState } from './result.js'

// Where the code screen's layout is kept: its own value, so the HLD screen's saved layout stays exactly as it was.
export const LLD_LAYOUT_KEY = 'tk-lld-layout'

// Sizes in rem (the site's unit, so they grow with the page): the default, the least and the most of each sidebar view and of the bottom panel.
// why separate widths: the Problem view holds prose and wants more room than the file tree, and each view keeps what the reader chose for it.
export const SIDE = Object.freeze({ files: { def: 15, min: 11, max: 32 }, problem: { def: 24, min: 16, max: 44 } })
export const PANEL = Object.freeze({ def: 12, min: 6, max: 30 })
export const VIEWS = Object.freeze(['files', 'problem'])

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
  return {
    view: VIEWS.includes(r.view) ? r.view : DEFAULT_LLD_LAYOUT.view,
    open: typeof r.open === 'boolean' ? r.open : DEFAULT_LLD_LAYOUT.open,
    widths: { files: clamp(num(w.files, SIDE.files.def), SIDE.files.min, SIDE.files.max), problem: clamp(num(w.problem, SIDE.problem.def), SIDE.problem.min, SIDE.problem.max) },
    panel: { open: typeof p.open === 'boolean' ? p.open : DEFAULT_LLD_LAYOUT.panel.open, h: clamp(num(p.h, PANEL.def), PANEL.min, PANEL.max) },
  }
}
export const serializeLldLayout = (l) => JSON.stringify({ view: l.view, open: l.open, widths: { files: Math.round(l.widths.files * 10) / 10, problem: Math.round(l.widths.problem * 10) / 10 }, panel: { open: l.panel.open, h: Math.round(l.panel.h * 10) / 10 } })

// A strip button: the open view's button closes the sidebar; the other one shows its view.
export const toggleView = (l, view) => (l.open && l.view === view ? { ...l, open: false } : { ...l, view, open: true })
export const setWidth = (l, view, rem) => {
  const next = clamp(rem, SIDE[view].min, SIDE[view].max)
  return l.widths[view] === next ? l : { ...l, widths: { ...l.widths, [view]: next } }
}
export const setPanelHeight = (l, rem) => {
  const next = clamp(rem, PANEL.min, PANEL.max)
  return l.panel.h === next ? l : { ...l, panel: { ...l.panel, h: next } }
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

// ---- the "can call" line ----

// The files this one may call: the files of every part reached from the parts that run it, by the arrows of the canvas, passing through proxies only.
// why reach: wiring.js already holds the rule for what a part may reach (the judge's own, JUDGE.md 5.2); this line only reads it, so it can never disagree.
export const canCall = (layout, path) => {
  const me = stemOf(path)
  const mine = layout.byStem.get(me)
  if (!mine) return []
  const names = new Set()
  for (const m of mine) {
    for (const id of reach(layout, m.id)) {
      const n = layout.nodes.get(id)
      if (n && n.stem && n.stem !== me) names.add(n.stem)
    }
  }
  return [...names].sort()
}

// ---- the Errors list ----

// Every problem the page finds in every file, as FilePane finds them (the tokenizer's errors, the wiring warnings): [{ path, line, col, message, severity }],
// files in their stored order, lines in order. why here: the bottom panel shows them for all files at once, and a click opens the file at the line.
export const lldErrors = ({ files, doc, catalog, judge }) => {
  const layout = buildLayout(doc, catalog)
  const externals = new Set(judge && judge.externals ? judge.externals.map((e) => e.name) : [])
  const out = []
  for (const path of Object.keys(files.files)) {
    const scanned = scan(files.files[path] || '')
    const found = [
      ...scanned.errors.map((e) => ({ ...e, severity: 'error' })),
      ...wiringProblems({ path, calls: scanned.calls, layout, externals }).map((w) => ({ ...w, severity: 'warning' })),
    ]
    found.sort((a, b) => a.line - b.line || a.col - b.col)
    for (const f of found) out.push({ path, line: f.line, col: f.col, message: f.message, severity: f.severity })
  }
  return out
}

// ---- tab names ----

// A tab shows the folder beside the file name (two servers may both have a routes.py). Flat names have no folder yet.
export const tabParts = (path) => {
  const i = path.lastIndexOf('/')
  return i < 0 ? { folder: '', name: path } : { folder: path.slice(0, i), name: path.slice(i + 1) }
}

// ---- the file tree ----

// The tree as nested nodes, in clear levels: a part row (its kind, its name, how many files), a folder row for the part's folder, its file rows (the first file
// with its endpoints under it, then the helpers), and "Endpoints with no server" and "Unused files" after them. A file with no folder (older work) stands under
// the part row on its own. Parts that need no code are left out (they are on the canvas).
// `names` is the canvas part names by id. Why part first: the reader thinks "the link server", and the file is where its code lives.
// `states` (optional) is the last Run's per-endpoint result (result.js endpointStates): each endpoint row and each file row then carries the state to mark.
export const treeNodes = (view, names, states = null) => {
  const stateOf = (r) => (states ? states.get(`${r.ep.method} ${r.ep.path}`) || null : null)
  const fileNode = (f, kind) => {
    const rows = kind === 'file' ? f.endpoints : []
    return {
      id: `file:${f.path}`,
      kind: 'file',
      path: f.path,
      label: tabParts(f.path).name,
      // one mark for the file, from its endpoints' states (result.js fileState); a helper or an unused file has none
      state: kind === 'file' ? fileState(rows.map((r) => stateOf(r))) : null,
      children: rows.map((r) => ({ id: `ep:${f.path}:${r.ep.name}`, kind: 'endpoint', row: r, state: stateOf(r), children: [] })),
    }
  }
  // one folder row per distinct folder, in first-seen order; a file with no folder stands on its own. A folder of a part can take a new file (`addable`);
  // the folder of an unused file cannot, because no part runs it.
  const group = (list, unused, tag) => {
    const out = []
    const dirs = new Map()
    const put = (f, kind) => {
      const dir = tabParts(f.path).folder
      if (!dir) return out.push(fileNode(f, kind))
      if (!dirs.has(dir)) {
        const d = { id: `dir:${tag}${dir}`, kind: 'folder', label: dir, dir, addable: !unused, children: [] }
        dirs.set(dir, d)
        out.push(d)
      }
      return dirs.get(dir).children.push(fileNode(f, kind))
    }
    for (const f of list) {
      put(f, unused ? 'unused' : 'file')
      for (const h of f.helpers || []) put({ path: h }, 'helper')
    }
    return out
  }
  // files that the same parts run share one part row (two copies of a server share a file)
  const byPart = new Map()
  for (const f of view.files) {
    const key = f.parts.map((n) => n.id).join('+')
    if (!byPart.has(key)) byPart.set(key, { files: [], kind: f.kind, parts: f.parts })
    byPart.get(key).files.push(f)
  }
  const nodes = [...byPart].map(([key, g]) => ({ id: `part:${key}`, kind: 'part', fileKind: g.kind, label: g.parts.map((n) => names.get(n.id)).join(', '), count: g.files.reduce((n, f) => n + 1 + (f.helpers || []).length, 0), children: group(g.files, false, `${key}:`) }))
  const lost = view.endpoints.filter((r) => r.unreached)
  if (lost.length) nodes.push({ id: 'group:lost', kind: 'folder', label: 'Endpoints with no server', note: 'Draw an arrow from its caller to a server.', children: lost.map((r) => ({ id: `lost:${r.ep.name}`, kind: 'endpoint', row: r, lost: true, children: [] })) })
  if (view.unused.length) nodes.push({ id: 'group:unused', kind: 'folder', label: 'Unused files', note: 'Their part is gone from the design. Your code is kept.', children: group(view.unused.map((path) => ({ path })), true, 'unused:') })
  return nodes
}

// The files the "Go to file" box can reach: every file of a part and every unused file, as { path }. The box is only shown past FILE_BOX files.
export const FILE_BOX = 8
export const allFiles = (view) => [...view.files.flatMap((f) => [f.path, ...(f.helpers || [])]).map((path) => ({ path })), ...view.unused.map((path) => ({ path }))]
export const matchFiles = (view, query) => {
  const q = query.trim().toLowerCase()
  return q ? allFiles(view).filter((f) => f.path.toLowerCase().includes(q)) : []
}

// The rows on screen, top to bottom: a node's children follow it unless it is closed. `closed` is a Set of ids. Folders are open by default (the set starts empty).
export const flattenTree = (nodes, closed) => {
  const rows = []
  const walk = (list, level, parent) => {
    list.forEach((n, i) => {
      const expandable = n.children.length > 0
      const expanded = expandable ? !closed.has(n.id) : undefined
      rows.push({ ...n, level, setSize: list.length, posInSet: i + 1, parent, expandable, expanded })
      if (expandable && expanded) walk(n.children, level + 1, n.id)
    })
  }
  walk(nodes, 1, null)
  return rows
}

// What a key does on the tree (WAI-ARIA tree pattern): { index, toggle ('open' | 'close' | null), activate }. `index` is the row to focus next.
export const treeKey = (rows, index, key) => {
  const last = rows.length - 1
  const row = rows[index]
  const stay = { index, toggle: null, activate: false }
  if (!row) return stay
  if (key === 'ArrowDown') return { ...stay, index: Math.min(index + 1, last) }
  if (key === 'ArrowUp') return { ...stay, index: Math.max(index - 1, 0) }
  if (key === 'Home') return { ...stay, index: 0 }
  if (key === 'End') return { ...stay, index: last }
  if (key === 'Enter' || key === ' ') return { ...stay, activate: true }
  if (key === 'ArrowRight') {
    if (row.expandable && !row.expanded) return { ...stay, toggle: 'open' }
    if (row.expandable && rows[index + 1] && rows[index + 1].parent === row.id) return { ...stay, index: index + 1 }
    return stay
  }
  if (key === 'ArrowLeft') {
    if (row.expandable && row.expanded) return { ...stay, toggle: 'close' }
    const p = rows.findIndex((r) => r.id === row.parent)
    return p >= 0 ? { ...stay, index: p } : stay
  }
  return stay
}
