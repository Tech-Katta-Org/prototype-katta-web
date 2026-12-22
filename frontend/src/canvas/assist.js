// assist: one-gesture improvements to a design (owner: the problem page asked the reader to do too much). D2 drops a part onto an arrow and puts it in the
// middle, D3 wires a new part to the part it belongs next to, D5 is the part card's one-click patterns (Add a cache, Add a copy, Add a queue). Pure (no React,
// no DOM), so both views and the card share one rule and it is unit-tested; every function returns a whole new document, so the caller makes it ONE undo step.
//
// Why the rules follow the judge and not only the picture (JUDGE.md, judge/core/hld.js): a server must reach its database, queue and outside service through
// load balancers and gateways only. So a cache is wired beside the database (cache-aside: server -> cache AND server -> database), and a queue between a server and
// its database or outside service comes with a background worker that does the work, while the server keeps its own arrow. A plain "A -> new -> B" there would
// turn a working design into a Design Error, which is the opposite of help.
import { addNode, connect, freeSpot, removeEdge, setNodeProp } from './doc.js'
import { edgeLine } from './geometry.js'
import { capFor } from '../problem/caps.js'

// The coarse kind of a part, from its block's role (catalog.js): the only thing these rules need. null for a part no rule here places (a data pipeline moves
// data between stores and has no place in a request's path). Why a worker is its own kind: it reads a queue, where a server answers requests.
export const kindOf = (catalog, component) => {
  const role = catalog.roleOf(component)
  const block = catalog.blockOf(component)
  switch (role) {
    case 'source':
      return 'client'
    case 'proxy':
      return 'proxy'
    case 'edge-cache':
      return 'edge'
    case 'compute':
      return block === 'worker' ? 'worker' : 'server'
    case 'cache':
      return 'cache'
    case 'store':
      return 'store'
    case 'queue':
      return 'queue'
    case 'fanout':
      return block === 'data-pipeline' ? null : 'queue'
    case 'sink':
      return 'external'
    default:
      return null
  }
}

// Where a new part of each kind may go on an arrow A -> B, and how it is wired (D2). `between`: A -> new -> B replaces A -> B. `aside`: A -> new is added and
// A -> B stays (a cache, see the top). `worker`: A -> queue -> worker -> B is added and A -> B stays (a queue needs a reader, and the server still reaches B).
// Kinds missing here (client, store, cache on other arrows, outside service) never sit in the middle: a client in the middle of a call makes no sense.
const INSERT = Object.freeze({
  proxy: [{ from: ['client', 'edge', 'proxy'], to: ['server', 'proxy'], mode: 'between' }],
  edge: [{ from: ['client'], to: ['proxy', 'server'], mode: 'between' }],
  server: [{ from: ['client', 'edge', 'proxy'], to: ['store', 'cache', 'queue', 'external'], mode: 'between' }],
  cache: [{ from: ['server', 'worker'], to: ['store'], mode: 'aside' }],
  queue: [
    { from: ['server'], to: ['worker'], mode: 'between' },
    { from: ['server', 'worker'], to: ['store', 'external'], mode: 'worker' },
  ],
  worker: [{ from: ['queue'], to: ['store', 'external'], mode: 'between' }],
})

const nodeOf = (doc, id) => doc.nodes.find((n) => n.id === id)

// The generic (no provider) component that is the block `block`, or null. Why looked up: the catalog comes from the API, and a missing block must turn a
// pattern off rather than add a part the server refuses (as kit.js does).
export const componentOf = (catalog, block) => {
  const c = catalog && Array.isArray(catalog.components) ? catalog.components.find((x) => x.provider === null && catalog.blockOf(x.id) === block) : null
  return c ? c.id : null
}

// How a part of `component` would sit on the arrow `edge`, or null when it may not (D2). Why the worker mode needs the catalog's worker: without it the
// queue would have no reader, which the judge calls a Design Error.
export const insertMode = (doc, catalog, component, edge) => {
  if (!edge) return null
  const a = nodeOf(doc, edge.from)
  const b = nodeOf(doc, edge.to)
  if (!a || !b) return null
  const rules = INSERT[kindOf(catalog, component)]
  if (!rules) return null
  const ka = kindOf(catalog, a.component)
  const kb = kindOf(catalog, b.component)
  const rule = rules.find((r) => r.from.includes(ka) && r.to.includes(kb))
  if (!rule) return null
  if (rule.mode === 'worker' && !componentOf(catalog, 'worker')) return null
  return rule.mode
}

// The arrow whose 2D line passes within `tol` units of (x, z), the last drawn first, or null. Why the drawn line (edgeLine, offset half a unit): the reader
// aims at what they see. The 3D view uses scene3d's edgeAt, which tests its L-shaped path.
export const edgeNear2d = (doc, x, z, tol = 0.9) => {
  const nodes = new Map(doc.nodes.map((n) => [n.id, n]))
  for (let i = doc.edges.length - 1; i >= 0; i -= 1) {
    const e = doc.edges[i]
    const a = nodes.get(e.from)
    const b = nodes.get(e.to)
    if (!a || !b) continue
    const l = edgeLine(a, b)
    const dx = l.x2 - l.x1
    const dz = l.z2 - l.z1
    const len2 = dx * dx + dz * dz
    const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, ((x - l.x1) * dx + (z - l.z1) * dz) / len2))
    if (Math.hypot(x - (l.x1 + t * dx), z - (l.z1 + t * dz)) <= tol) return e
  }
  return null
}

// A part's readable name for the notes: its label, the role's title on a Client, else its component's title. Why the role: the canvas shows a Client by its role.
const nameOf = (doc, catalog, id, roles) => {
  const n = nodeOf(doc, id)
  if (!n) return id
  if (n.label) return n.label
  if (n.app && roles && roles.get(n.app)) return roles.get(n.app)
  const c = catalog.byId.get(n.component)
  return c ? c.title : n.component
}

// The note shown after an assisted edit: the arrows drawn for the reader, by name. Why every arrow is named: the reader must see what changed to trust it.
// Why "for you": "Connected A → B" alone did not say the page had drawn it
const noteFor = (doc, catalog, edges, roles, lead = 'Connected') => (edges.length ? `${lead} ${edges.map(([f, t]) => `${nameOf(doc, catalog, f, roles)} → ${nameOf(doc, catalog, t, roles)}`).join(', ')} for you` : '')

// Adds each arrow that is not there yet and returns the document and the arrows actually drawn. Why skip a refused one: a duplicate arrow is already the
// wiring wanted, and a limit leaves the rest of the edit standing.
const link = (doc, pairs) => {
  const drawn = []
  for (const [f, t] of pairs) {
    const r = connect(doc, f, t)
    if (!r.error) {
      doc = r.doc
      drawn.push([f, t])
    }
  }
  return { doc, drawn }
}

// Where a part added for the reader goes: near `around`, on a free cell. Why `below`: a lane under the design keeps the main left-to-right row readable.
const spotNear = (doc, around, below = 0) => freeSpot(doc, [around[0], around[1] + below])
const centre = (doc, id) => {
  const n = nodeOf(doc, id)
  return n ? [n.pos[0], n.pos[2]] : [0, 0]
}
// How far below a part the worker of a new queue sits. Why 5: one grid cell (doc.js CELL_Z), so it lands right under the queue.
const LANE = 5

// What a new background worker on the arrow A -> B must reach: B, and what the workers already there reach (their database, queue, outside service). Why: the
// judge plays every worker with one handler profile (the judge file's hldHandler), so a new worker that reached less than the others would be a Design Error.
// With no worker yet, a worker taking over an outside call also reaches the database A uses, since a handler writes by default.
const workerReach = (doc, catalog, edge) => {
  const out = new Set([edge.to])
  const kindAt = (id) => kindOf(catalog, (nodeOf(doc, id) || {}).component)
  const workers = copiesOf(doc, catalog, 'worker')
  if (workers) for (const t of arrowsOf(doc, catalog, workers[0].id, 'worker').out) out.add(t)
  else if (kindAt(edge.to) !== 'store') for (const e of doc.edges) if (e.from === edge.from && kindAt(e.to) === 'store') out.add(e.to)
  return [...out]
}

// D2: adds `component` at `pos` (or a free spot by the arrow when pos is null) on the arrow `edge`. Returns { doc, id, note, drawn } or null when the part may
// not sit there (the caller then adds it the ordinary way). `drawn` lists the arrows made, for the note's Undo.
export const insertOnEdge = (doc, catalog, component, edge, pos = null, roles = null) => {
  const mode = insertMode(doc, catalog, component, edge)
  if (!mode) return null
  const [ax, az] = centre(doc, edge.from)
  const [bx, bz] = centre(doc, edge.to)
  const at = pos || spotNear(doc, [(ax + bx) / 2, (az + bz) / 2], mode === 'between' ? 0 : LANE)
  const added = addNode(doc, component, at)
  if (!added.id) return { doc, error: added.error }
  let next = added.doc
  const id = added.id
  let pairs
  if (mode === 'between') {
    // the arrow's label moves to the first half, so the reader's words stay on the call they wrote them for
    const old = doc.edges.find((e) => e.from === edge.from && e.to === edge.to)
    next = removeEdge(next, edge.from, edge.to).doc
    pairs = [[edge.from, id], [id, edge.to]]
    const r = link(next, pairs)
    next = r.doc
    if (old && old.label) next = { ...next, edges: next.edges.map((e) => (e.from === edge.from && e.to === id ? { ...e, label: old.label } : e)) }
    return { doc: next, id, drawn: r.drawn, note: `Put ${nameOf(next, catalog, id, roles)} between ${nameOf(next, catalog, edge.from, roles)} and ${nameOf(next, catalog, edge.to, roles)}` }
  }
  if (mode === 'aside') {
    const r = link(next, [[edge.from, id]])
    return { doc: r.doc, id, drawn: r.drawn, note: noteFor(r.doc, catalog, r.drawn, roles) }
  }
  // worker: the queue takes the work, a new background worker reads it and does what the server did on B
  const w = addNode(next, componentOf(catalog, 'worker'), spotNear(next, centre(next, id), LANE))
  if (!w.id) return { doc, error: w.error }
  const r = link(w.doc, [[edge.from, id], [id, w.id], ...workerReach(doc, catalog, edge).map((t) => [w.id, t])])
  return { doc: r.doc, id, drawn: r.drawn, note: noteFor(r.doc, catalog, r.drawn, roles, 'Added a background worker:') }
}

// The arrows of one part that do not touch a part of its own kind, as "in" and "out" id lists, sorted. Why without its own kind: two server copies may call
// each other, and that must not make them look different.
const arrowsOf = (doc, catalog, id, kind) => {
  const same = (x) => {
    const n = nodeOf(doc, x)
    return n && kindOf(catalog, n.component) === kind
  }
  return {
    in: doc.edges.filter((e) => e.to === id && !same(e.from)).map((e) => e.from).sort(),
    out: doc.edges.filter((e) => e.from === id && !same(e.to)).map((e) => e.to).sort(),
  }
}

// The parts of `kind` (but `except`) when they are copies of one another: the same component and the same arrows. Why: then wiring a new one like them is
// unambiguous; two different services would make a guess, and a wrong guess is worse than no arrow (D3). null when there are none or they differ.
export const copiesOf = (doc, catalog, kind, except = null) => {
  const parts = doc.nodes.filter((n) => n.id !== except && kindOf(catalog, n.component) === kind)
  if (parts.length === 0) return null
  const sig = (n) => JSON.stringify([n.component, arrowsOf(doc, catalog, n.id, kind)])
  const first = sig(parts[0])
  return parts.every((n) => sig(n) === first) ? parts : null
}

// D3: the arrows that join a part just added off any arrow to the part it belongs next to, or [] when the choice is not clear. A second server sits behind the
// same load balancer and calls what the first calls; a database, from the server(s); a cache, from the server(s) that call a database; a worker, from the one
// queue to the one database (or like the workers already there). Other kinds get none: nothing on the canvas says where they go.
export const autoWirePairs = (doc, catalog, id) => {
  const n = nodeOf(doc, id)
  if (!n) return []
  const kind = kindOf(catalog, n.component)
  const servers = () => copiesOf(doc, catalog, 'server', id)
  const like = (group) => {
    const a = arrowsOf(doc, catalog, group[0].id, kind)
    return [...a.in.map((f) => [f, id]), ...a.out.map((t) => [id, t])]
  }
  if (kind === 'server' || kind === 'worker') {
    const group = copiesOf(doc, catalog, kind, id)
    // a copy of what is there, but only if it is the same component (a Function next to a Server is a new service, not a copy)
    if (group && group[0].component === n.component) return like(group)
    if (kind === 'server' || group) return []
    const queues = doc.nodes.filter((x) => kindOf(catalog, x.component) === 'queue')
    if (queues.length !== 1) return []
    const stores = doc.nodes.filter((x) => kindOf(catalog, x.component) === 'store')
    return [[queues[0].id, id], ...(stores.length === 1 ? [[id, stores[0].id]] : [])]
  }
  if (kind === 'store') {
    const group = servers()
    return group ? group.map((s) => [s.id, id]) : []
  }
  if (kind === 'cache') {
    const group = servers()
    if (!group) return []
    const callsStore = doc.edges.some((e) => e.from === group[0].id && kindOf(catalog, (nodeOf(doc, e.to) || {}).component) === 'store')
    return callsStore ? group.map((s) => [s.id, id]) : []
  }
  return []
}

// D3 applied: { doc, drawn, note } with the arrows drawn, or null when none were (no note to show).
export const autoWire = (doc, catalog, id, roles = null) => {
  const r = link(doc, autoWirePairs(doc, catalog, id))
  if (!r.drawn.length) return null
  return { doc: r.doc, drawn: r.drawn, note: noteFor(r.doc, catalog, r.drawn, roles) }
}

// D2 + D3, the one entry both views and the sidebar's + call: puts `component` on the arrow `edge` when it fits there, else at `pos` (a free spot when null)
// and, with `wire` on, joins it to its neighbour. Returns { doc, id, note, drawn, auto, error }. Why one entry: the same drop does the same thing in 2D and 3D.
export const addPart = (doc, catalog, component, { pos = null, edge = null, wire = true, around = [0, 0], roles = null } = {}) => {
  if (wire && edge) {
    const r = insertOnEdge(doc, catalog, component, edge, pos, roles)
    if (r && r.error) return { doc, error: r.error }
    if (r) return r
  }
  const added = addNode(doc, component, pos || freeSpot(doc, around))
  if (!added.id) return { doc, error: added.error }
  const w = wire ? autoWire(added.doc, catalog, added.id, roles) : null
  // `auto` marks arrows D3 drew on its own, which the note's Undo can take back while keeping the part
  return w ? { ...w, id: added.id, auto: true } : { doc: added.doc, id: added.id, note: '', drawn: [] }
}

// ---- D5: one-click patterns ----

// The buttons the card shows for a selection, in order, at most three: [{ id, label, disabled?, title? }]. Why each condition: a button that would do nothing, or
// something the judge refuses, is a button the reader learns to distrust. `judge` (optional) carries the problem's caps; a button at its cap stays visible but disabled.
export const patternsFor = (doc, catalog, selection, judge = null) => {
  if (!selection) return []
  const out = []
  const cache = componentOf(catalog, 'cache')
  const queue = componentOf(catalog, 'queue')
  if (selection.type === 'node') {
    const n = nodeOf(doc, selection.id)
    if (!n) return []
    const kind = kindOf(catalog, n.component)
    if (kind === 'store' && cache) out.push({ id: 'cache', label: 'Add a cache' })
    // the button says what it does: a store whose block has read replicas gets one more replica (applyPattern below), anything else gets a copy of itself
    if (kind === 'server' || kind === 'worker' || kind === 'store') {
      const blocked = copyBlock(doc, catalog, n, judge)
      out.push({ id: 'copy', label: copyIsReplica(catalog, n) ? 'Add a replica' : 'Add a copy', ...(blocked ? { disabled: true, title: blocked } : {}) })
    }
  } else if (selection.type === 'edge') {
    if (cache && insertMode(doc, catalog, cache, selection) === 'aside') out.push({ id: 'cache', label: 'Add a cache' })
    if (queue && insertMode(doc, catalog, queue, selection) === 'worker') out.push({ id: 'queue', label: 'Add a queue' })
  }
  return out.slice(0, 3)
}

// Whether "copy" on this part adds a replica setting and not a new part: a store whose block declares `replicas`. One rule for the label and for applyPattern, so the
// button never says one thing and does another.
const copyIsReplica = (catalog, n) => kindOf(catalog, n.component) === 'store' && catalog.propsOf(n.component).some((d) => d.key === 'replicas')

// Why the copy button is blocked by the problem's caps, or '' when it is not. One rule for the button (patternsFor) and the action (applyPattern), so a disabled button
// can never be got round. A replica is a setting, capped by caps.replicas (the judge clamps it, so going over only earns a note after Submit). A copy is a new part,
// and the judge counts copies as the parts sharing one file, so caps.instances limits those; a part with no file is not counted by the judge, so it is not capped.
// Problems without caps are never blocked.
export const copyBlock = (doc, catalog, n, judge) => {
  if (copyIsReplica(catalog, n)) {
    const cap = capFor(judge, 'replicas')
    // a store whose component has no replicas setting starts at 0, so the rule never reads a missing default
    const def = catalog.propsOf(n.component).find((d) => d.key === 'replicas')
    const now = n.props && typeof n.props.replicas === 'number' ? n.props.replicas : def ? def.default : 0
    return cap !== null && now + 1 > cap ? `This problem allows at most ${cap} ${cap === 1 ? 'replica' : 'replicas'}` : ''
  }
  const cap = capFor(judge, 'instances')
  if (cap === null || !n.file) return ''
  const sharing = doc.nodes.filter((x) => x.file === n.file).length
  return sharing + 1 > cap ? `This problem allows at most ${cap} ${cap === 1 ? 'copy' : 'copies'}` : ''
}

// A copy of a part beside it, with the same settings, file and arrows (D5 "Add a copy" on a server or worker, and on a store without replicas). Why the file
// too: two servers running the same file are two copies of one service, which is what the judge counts as more capacity.
const duplicate = (doc, catalog, id, roles) => {
  const n = nodeOf(doc, id)
  const added = addNode(doc, n.component, spotNear(doc, [n.pos[0], n.pos[2]], LANE))
  if (!added.id) return { doc, error: added.error }
  const copy = added.id
  let next = { ...added.doc, nodes: added.doc.nodes.map((x) => (x.id === copy ? { ...x, ...(n.props ? { props: { ...n.props } } : {}), ...(n.file ? { file: n.file } : {}), ...(n.parent ? { parent: n.parent } : {}) } : x)) }
  const pairs = [...doc.edges.filter((e) => e.to === id).map((e) => [e.from, copy]), ...doc.edges.filter((e) => e.from === id).map((e) => [copy, e.to])]
  const r = link(next, pairs)
  next = r.doc
  return { doc: next, id: copy, drawn: r.drawn, note: r.drawn.length ? `Added a copy of ${nameOf(next, catalog, id, roles)} with the same arrows` : `Added a copy of ${nameOf(next, catalog, id, roles)}` }
}

// D5 applied to the selection: { doc, id?, note, drawn, error }. `id` is the part to select afterwards (the new one), or absent to keep the selection.
export const applyPattern = (doc, catalog, selection, pattern, roles = null, judge = null) => {
  const offered = patternsFor(doc, catalog, selection, judge).find((p) => p.id === pattern)
  if (!offered) return { doc, error: 'That does not fit here.' }
  // a disabled button cannot be clicked, but a keyboard shortcut or a stale card could still ask: refuse with the same words the title gives
  if (offered.disabled) return { doc, error: offered.title }
  if (pattern === 'queue') return insertOnEdge(doc, catalog, componentOf(catalog, 'queue'), selection, null, roles)
  if (pattern === 'cache') {
    const cache = componentOf(catalog, 'cache')
    if (selection.type === 'edge') return insertOnEdge(doc, catalog, cache, selection, null, roles)
    // on a store: the cache goes in front of it, beside every server or worker that calls it (cache-aside, see the top)
    const callers = doc.edges.filter((e) => e.to === selection.id && ['server', 'worker'].includes(kindOf(catalog, (nodeOf(doc, e.from) || {}).component))).map((e) => e.from)
    const [sx, sz] = centre(doc, selection.id)
    const [cx, cz] = callers.length ? centre(doc, callers[0]) : [sx - 10, sz]
    const added = addNode(doc, cache, spotNear(doc, [(sx + cx) / 2, (sz + cz) / 2], -LANE))
    if (!added.id) return { doc, error: added.error }
    const r = link(added.doc, callers.map((c) => [c, added.id]))
    return { doc: r.doc, id: added.id, drawn: r.drawn, note: r.drawn.length ? noteFor(r.doc, catalog, r.drawn, roles) : `Added ${nameOf(r.doc, catalog, added.id, roles)}` }
  }
  // copy: a store whose block has read replicas gets one more (the cheaper, truer copy of a database); anything else is duplicated
  const n = nodeOf(doc, selection.id)
  const replicas = copyIsReplica(catalog, n) ? catalog.propsOf(n.component).find((d) => d.key === 'replicas') : null
  if (replicas) {
    const now = n.props && typeof n.props.replicas === 'number' ? n.props.replicas : replicas.default
    if (now >= replicas.max) return { doc, error: `${nameOf(doc, catalog, n.id, roles)} already has the most replicas (${replicas.max}).` }
    const r = setNodeProp(doc, n.id, replicas, now + 1)
    return { doc: r.doc, drawn: [], note: `${nameOf(doc, catalog, n.id, roles)} now has ${now + 1} ${now + 1 === 1 ? 'replica' : 'replicas'}` }
  }
  return duplicate(doc, catalog, selection.id, roles)
}
