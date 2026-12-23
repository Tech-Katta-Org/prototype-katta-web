// doc: pure functions over the canvas document (canvas format 1, API-DESIGN 3.3.1). No React, no DOM, no fetch,
// so every rule the server enforces is written, and tested, once here and the editor only calls these.
//
// Every operation returns { doc, id?, error? } and never mutates its input. A failed operation returns the SAME doc
// object with an `error` text, so React can skip the re-render and the UI can show why nothing happened.
// Untouched arrays keep their identity, which lets the page tell "the design changed" from "only the camera moved".

// The limits mirror backend/models/Canvas.js. They are repeated, not imported, because the browser cannot load that file;
// the unit test runs toSaveable output through the real validator, so a drift fails the build.
export const LIMITS = {
  nodes: 200,
  groups: 50,
  edges: 400,
  coord: 10000, // whole numbers within +-10,000 keep the document small and snapping exact
  groupDepth: 4, // a region in a zone in a network in a subnet is the deepest real diagram
  nodeLabel: 60,
  edgeLabel: 40,
  distMax: 1000,
  // 63 KB: the server's cap on the saved canvas, chosen so the whole request fits a keepalive fetch (64 KB)
  bytes: 64 * 1024 - 1024,
}
// the judge's file path (JUDGE.md 9.1) and client id; repeated here because the browser cannot load the API's models, and a test
// runs toSaveable output through the same patterns
export const FILE_PATH_REGEX = /^[a-z][a-z0-9_]{0,40}(\/[a-z][a-z0-9_]{0,40})?\.py$/
export const APP_REGEX = /^[a-z][a-z0-9_]{0,31}$/
// The HLD judge's Serves list (backend/models/Canvas.js ENDPOINT_KEY_REGEX and its bounds), repeated like the two above; a test runs toSaveable output through the real validator
export const ENDPOINT_KEY_REGEX = /^(GET|POST|PUT|PATCH|DELETE) \/[A-Za-z0-9_./{}-]*$/
export const SERVES_MAX = 32
export const SERVES_KEY_MAX = 120
// The two blocks whose code ends a request, the only parts the server accepts a Serves list on (the judge's `route: code`)
const SERVES_BLOCKS = ['server', 'function']
export const GROUP_KINDS = ['region', 'zone', 'network', 'subnet', 'group']
export const ID_REGEX = /^[A-Za-z0-9_-]{1,32}$/

// the same rounding the server applies to the camera and to `number` settings, so a value does not change when it comes back
const round2 = (v) => Math.round(v * 100) / 100
const clamp = (v, min, max) => Math.min(max, Math.max(min, v))
// Math.round(-0.4) is -0, and "-0" in JSON would read back as 0; adding 0 normalises it
const whole = (v, min = -LIMITS.coord, max = LIMITS.coord) => clamp(Math.round(Number.isFinite(v) ? v : 0), min, max) + 0

export const emptyDoc = () => ({ v: 1, nodes: [], groups: [], edges: [] })

// snap to a whole grid unit and keep inside the range the server accepts
export const snap = (n) => whole(n)

const fail = (doc, error) => ({ doc, error })

// ---- ids ----

// the lowest unused number after the prefix (n1, n2, ...): short and stable, and ids are shared by nodes and groups
// because the server requires one id space for both
// Ids no new part may take although no part has them now. Why: a removed part's code is saved under its id (judge2/lld/paths.js); giving the id to the
// next part would show that code as the new part's, and undo could not put both back. The problem page sets it; kept here so every way of adding obeys it
let kept = new Set()
export const keepIds = (ids) => {
  kept = ids
}

export const nextId = (doc, prefix) => {
  const used = new Set([...doc.nodes.map((n) => n.id), ...doc.groups.map((g) => g.id)])
  let i = 1
  while (used.has(`${prefix}${i}`) || kept.has(`${prefix}${i}`)) i += 1
  return `${prefix}${i}`
}

const nodeById = (doc, id) => doc.nodes.find((n) => n.id === id)
const groupById = (doc, id) => doc.groups.find((g) => g.id === id)

// ---- adding ----

// pos is [x, z] on the plane; y stays 0 for a new part (the 2D view never changes it)
export const addNode = (doc, component, pos) => {
  if (doc.nodes.length >= LIMITS.nodes) return fail(doc, `A canvas holds at most ${LIMITS.nodes} parts.`)
  const id = nextId(doc, 'n')
  const node = { id, component, pos: [snap(pos[0]), 0, snap(pos[1])] }
  return { doc: { ...doc, nodes: [...doc.nodes, node] }, id }
}

// Where a part added without a pointer (the sidebar's Add button: a keyboard or a tap, which have no drop point) should go: the free grid cell nearest `around`.
// WHY a free cell and not just `around`: every press would otherwise stack the new part exactly on the last one, and the reader could not tell them apart.
// The cell is a part's footprint (6 x 3 on the plane, as geometry.js's NODE_W and NODE_H, repeated because this file imports nothing) plus a gap, and the search
// is bounded so a canvas packed with 200 parts still answers (it then falls back to `around`).
const CELL_X = 8
const CELL_Z = 5
// half a part's size plus a little, so an arrow that only grazes a new part's edge still counts
const HALF_X = 3.5
const HALF_Z = 2
// whether the line from a to b passes through a part placed at (x, z): the line is cut to the part's span across, then down
const crosses = ([ax, az], [bx, bz], x, z) => {
  let from = 0
  let to = 1
  for (const [a, d, mid, half] of [[ax, bx - ax, x, HALF_X], [az, bz - az, z, HALF_Z]]) {
    if (d === 0) {
      if (Math.abs(a - mid) >= half) return false
      continue
    }
    const near = (mid - half - a) / d
    const far = (mid + half - a) / d
    from = Math.max(from, Math.min(near, far))
    to = Math.min(to, Math.max(near, far))
  }
  return from < to
}

export const freeSpot = (doc, around = [0, 0]) => {
  const free = (x, z) => doc.nodes.every((n) => Math.abs(n.pos[0] - x) >= CELL_X || Math.abs(n.pos[2] - z) >= CELL_Z)
  const cx = Math.round(around[0] / CELL_X) * CELL_X
  const cz = Math.round(around[1] / CELL_Z) * CELL_Z
  const ring = 8
  const cells = []
  for (let i = -ring; i <= ring; i += 1) for (let j = -ring; j <= ring; j += 1) cells.push([cx + i * CELL_X, cz + j * CELL_Z, i * i + j * j])
  // nearest first; ties keep the grid's own order, so the result is the same every time
  cells.sort((a, b) => a[2] - b[2])
  // Why both shapes: the flat view draws an arrow straight, the 3D view across then down, and a part on either reads as wired into it
  const at = new Map(doc.nodes.map((n) => [n.id, [n.pos[0], n.pos[2]]]))
  const lines = doc.edges.flatMap((e) => {
    const a = at.get(e.from)
    const b = at.get(e.to)
    if (!a || !b) return []
    const corner = [b[0], a[1]]
    return [[a, b], [a, corner], [corner, b]]
  })
  // Why a second choice: on a canvas full of arrows, a part on one is still better than a part on a part
  const hit = cells.find(([x, z]) => free(x, z) && !lines.some(([a, b]) => crosses(a, b, x, z))) ?? cells.find(([x, z]) => free(x, z))
  return hit ? [snap(hit[0]), snap(hit[1])] : [snap(around[0]), snap(around[1])]
}

export const addGroup = (doc, { kind = 'group', label = '', pos = [0, 0], size = [20, 12] } = {}) => {
  if (doc.groups.length >= LIMITS.groups) return fail(doc, `A canvas holds at most ${LIMITS.groups} groups.`)
  const id = nextId(doc, 'g')
  const group = { id, kind: GROUP_KINDS.includes(kind) ? kind : 'group' }
  const text = String(label).slice(0, LIMITS.nodeLabel)
  if (text) group.label = text
  group.pos = [snap(pos[0]), 0, snap(pos[1])]
  group.size = [whole(size[0], 1, LIMITS.coord), whole(size[1], 1, LIMITS.coord)]
  return { doc: { ...doc, groups: [...doc.groups, group] }, id }
}

// the arrow from -> to; one arrow per ordered pair and never a self-loop, as the server requires
export const connect = (doc, from, to) => {
  if (from === to) return fail(doc, 'A part cannot connect to itself.')
  if (!nodeById(doc, from) || !nodeById(doc, to)) return fail(doc, 'Both ends of an arrow must be parts.')
  if (doc.edges.some((e) => e.from === from && e.to === to)) return fail(doc, 'That arrow already exists.')
  if (doc.edges.length >= LIMITS.edges) return fail(doc, `A canvas holds at most ${LIMITS.edges} arrows.`)
  return { doc: { ...doc, edges: [...doc.edges, { from, to }] } }
}

// ---- moving ----

export const moveNode = (doc, id, pos) => {
  if (!nodeById(doc, id)) return { doc }
  const nodes = doc.nodes.map((n) => (n.id === id ? { ...n, pos: [snap(pos[0]), n.pos[1], snap(pos[1])] } : n))
  return { doc: { ...doc, nodes } }
}

// every group id below `id` (children, their children, ...); bounded by the number of groups, loops cannot hang it
export const descendantGroups = (doc, id) => {
  const found = new Set()
  let grew = true
  while (grew) {
    grew = false
    for (const g of doc.groups) {
      if (g.parent !== undefined && (g.parent === id || found.has(g.parent)) && !found.has(g.id) && g.id !== id) {
        found.add(g.id)
        grew = true
      }
    }
  }
  return found
}

// a group carries what is inside it: nodes and sub-groups move by the same distance, or the box would leave them behind
export const moveGroup = (doc, id, pos) => {
  const g = groupById(doc, id)
  if (!g) return { doc }
  const dx = snap(pos[0]) - g.pos[0]
  const dz = snap(pos[1]) - g.pos[2]
  if (dx === 0 && dz === 0) return { doc }
  const inside = descendantGroups(doc, id)
  inside.add(id)
  const shift = (p) => [clamp(p[0] + dx, -LIMITS.coord, LIMITS.coord), p[1], clamp(p[2] + dz, -LIMITS.coord, LIMITS.coord)]
  return {
    doc: {
      ...doc,
      groups: doc.groups.map((x) => (inside.has(x.id) ? { ...x, pos: shift(x.pos) } : x)),
      nodes: doc.nodes.map((n) => (n.parent !== undefined && inside.has(n.parent) ? { ...n, pos: shift(n.pos) } : n)),
    },
  }
}

// ---- removing ----

export const removeNode = (doc, id) => {
  if (!nodeById(doc, id)) return { doc }
  // an arrow cannot outlive an end, or the server would refuse the whole canvas
  return { doc: { ...doc, nodes: doc.nodes.filter((n) => n.id !== id), edges: doc.edges.filter((e) => e.from !== id && e.to !== id) } }
}

// deleting a box must not delete its contents (owner's rule): the children just lose their parent
export const removeGroup = (doc, id) => {
  if (!groupById(doc, id)) return { doc }
  const orphan = (item) => {
    const { parent, ...rest } = item
    return rest
  }
  return {
    doc: {
      ...doc,
      groups: doc.groups.filter((g) => g.id !== id).map((g) => (g.parent === id ? orphan(g) : g)),
      nodes: doc.nodes.map((n) => (n.parent === id ? orphan(n) : n)),
    },
  }
}

export const removeEdge = (doc, from, to) => {
  if (!doc.edges.some((e) => e.from === from && e.to === to)) return { doc }
  return { doc: { ...doc, edges: doc.edges.filter((e) => !(e.from === from && e.to === to)) } }
}

// ---- editing details ----

// sets a key, or removes it for null, so an unset field is absent (the saved form has no nulls)
const withoutKey = (item, key, value) => {
  const next = { ...item }
  if (value === null) delete next[key]
  else next[key] = value
  return next
}

// text fields: cut to the server's length, and an empty string means "no label" (the key is left out, like the server's copy)
const withLabel = (item, label, max) => {
  const { label: _old, ...rest } = item
  const text = String(label).slice(0, max)
  return text ? { ...rest, label: text } : rest
}
const withParent = (item, parent) => {
  const { parent: _old, ...rest } = item
  return parent ? { ...rest, parent } : rest
}

export const setNodeLabel = (doc, id, label) => ({
  doc: { ...doc, nodes: doc.nodes.map((n) => (n.id === id ? withLabel(n, label, LIMITS.nodeLabel) : n)) },
})

// Names the file that holds a part's code (null clears it). Only a pattern check here: which parts may have a file, and which
// may share one, is the card's rule (files.js) and the server's compile check, and toSaveable drops a file on a part without one.
export const setNodeFile = (doc, id, path) => {
  if (path !== null && !FILE_PATH_REGEX.test(path)) return fail(doc, 'A file name is lower case letters, digits and _, starts with a letter and ends in .py. It may sit in one folder, as folder/name.py.')
  return { doc: { ...doc, nodes: doc.nodes.map((n) => (n.id === id ? withoutKey(n, 'file', path) : n)) } }
}

// Names which of the problem's clients a client part is (null clears it); the judge file lists the client ids
export const setNodeApp = (doc, id, app) => {
  if (app !== null && !APP_REGEX.test(app)) return fail(doc, 'That is not a client of this problem.')
  return { doc: { ...doc, nodes: doc.nodes.map((n) => (n.id === id ? withoutKey(n, 'app', app) : n)) } }
}

// Sets which endpoints a server or function answers (the HLD judge's Serves list), kept on the node so it is saved and synced with the canvas. null clears it, which
// puts the part back on the starting list the page fills in from the arrows. Why an empty list is kept as it is: "serves nothing" is a real answer, not "unset".
// Why no block check here: toSaveable drops it on any other part, as it does a file or an app, so the editor never has to know which parts may have one.
export const setNodeServes = (doc, id, list) => {
  if (list !== null && (!Array.isArray(list) || list.some((k) => typeof k !== 'string'))) return fail(doc, 'A Serves list is a list of endpoints.')
  return { doc: { ...doc, nodes: doc.nodes.map((n) => (n.id === id ? withoutKey(n, 'serves', list === null ? null : [...list]) : n)) } }
}

export const setNodeParent = (doc, id, parent) => {
  if (parent && !groupById(doc, parent)) return fail(doc, 'That group does not exist.')
  return { doc: { ...doc, nodes: doc.nodes.map((n) => (n.id === id ? withParent(n, parent) : n)) } }
}

// Applies the same rules as the server to one setting (whole number for an int, 2 decimals for a number, clamped to the
// range) and keeps only values that differ from the default, so the saved copy is the same text the server would store.
export const coerceProp = (def, value) => {
  if (def.kind === 'bool') return Boolean(value)
  const v = Number(value)
  if (!Number.isFinite(v)) return undefined
  return def.kind === 'int' ? clamp(Math.round(v), def.min, def.max) : clamp(round2(v), def.min, def.max)
}

export const setNodeProp = (doc, id, def, value) => {
  const v = coerceProp(def, value)
  if (v === undefined) return { doc }
  const nodes = doc.nodes.map((n) => {
    if (n.id !== id) return n
    const props = { ...(n.props || {}) }
    if (v === def.default) delete props[def.key]
    else props[def.key] = v
    const { props: _old, ...rest } = n
    return Object.keys(props).length > 0 ? { ...rest, props } : rest
  })
  return { doc: { ...doc, nodes } }
}

export const setEdgeLabel = (doc, from, to, label) => ({
  doc: { ...doc, edges: doc.edges.map((e) => (e.from === from && e.to === to ? withLabel(e, label, LIMITS.edgeLabel) : e)) },
})

export const setGroupKind = (doc, id, kind) => {
  if (!GROUP_KINDS.includes(kind)) return { doc }
  return { doc: { ...doc, groups: doc.groups.map((g) => (g.id === id ? { ...g, kind } : g)) } }
}

export const setGroupLabel = (doc, id, label) => ({
  doc: { ...doc, groups: doc.groups.map((g) => (g.id === id ? withLabel(g, label, LIMITS.nodeLabel) : g)) },
})

export const setGroupSize = (doc, id, size) => ({
  doc: {
    ...doc,
    groups: doc.groups.map((g) => (g.id === id ? { ...g, size: [whole(size[0], 1, LIMITS.coord), whole(size[1], 1, LIMITS.coord)] } : g)),
  },
})

// how many boxes sit between a group and the top, counting the group itself (1 = a top-level group); stops at a loop
const depthOf = (doc, id) => {
  let depth = 1
  const seen = new Set([id])
  for (let g = groupById(doc, id); g && g.parent !== undefined; g = groupById(doc, g.parent)) {
    if (seen.has(g.parent)) return Infinity
    seen.add(g.parent)
    depth += 1
  }
  return depth
}
// how many levels the group's own subtree adds below it (1 = no sub-groups)
const heightOf = (doc, id, seen = new Set()) => {
  if (seen.has(id)) return Infinity
  const below = doc.groups.filter((g) => g.parent === id)
  return 1 + Math.max(0, ...below.map((g) => heightOf(doc, g.id, new Set([...seen, id]))))
}

// A group may sit inside another unless that makes a loop or goes deeper than the server allows (4 levels in all).
export const setGroupParent = (doc, id, parent) => {
  if (!groupById(doc, id)) return { doc }
  if (parent) {
    if (!groupById(doc, parent)) return fail(doc, 'That group does not exist.')
    if (parent === id || descendantGroups(doc, id).has(parent)) return fail(doc, 'A group cannot sit inside itself.')
    if (depthOf(doc, parent) + heightOf(doc, id) > LIMITS.groupDepth) return fail(doc, `Groups can nest at most ${LIMITS.groupDepth} deep.`)
  }
  return { doc: { ...doc, groups: doc.groups.map((g) => (g.id === id ? withParent(g, parent) : g)) } }
}

// the camera: only target, dist and the angles that came with the document are kept (2D never changes yaw or pitch)
export const setView = (doc, view) => ({ doc: { ...doc, view } })

// ---- loading and saving ----

// A document read from the server or from localStorage: the shape is trusted only as far as "it has the arrays", because a
// corrupted draft must open as an empty canvas, not crash the page. toSaveable cleans the rest before anything is sent.
export const normalise = (raw) => {
  if (!raw || typeof raw !== 'object' || raw.v !== 1) return emptyDoc()
  const list = (v) => (Array.isArray(v) ? v.filter((x) => x && typeof x === 'object') : [])
  const doc = { v: 1, nodes: list(raw.nodes), groups: list(raw.groups), edges: list(raw.edges) }
  if (raw.view && typeof raw.view === 'object') doc.view = raw.view
  return doc
}

const isId = (v) => typeof v === 'string' && ID_REGEX.test(v)
const text = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '')
const num3 = (p) => (Array.isArray(p) ? [whole(p[0]), whole(p[1]), whole(p[2])] : [0, 0, 0])

// settings in the block's declared order, values of the right kind only, clamped, defaults dropped (the server's canonical form)
const cleanProps = (input, defs) => {
  if (!input || typeof input !== 'object') return undefined
  const out = {}
  for (const def of defs) {
    if (!Object.hasOwn(input, def.key)) continue
    const raw = input[def.key]
    if (def.kind === 'bool' ? typeof raw !== 'boolean' : typeof raw !== 'number' || !Number.isFinite(raw)) continue
    if (def.kind === 'int' && !Number.isInteger(raw)) continue
    const v = coerceProp(def, raw)
    if (v !== def.default) out[def.key] = v
  }
  return Object.keys(out).length > 0 ? out : undefined
}

// A group's parent is kept only when it exists, is not a loop and is not deeper than the server allows; runs until stable
// because dropping one parent can fix the depth of the groups below it.
const cleanGroupParents = (groups) => {
  const ids = new Set(groups.map((g) => g.id))
  for (const g of groups) if (g.parent !== undefined && (!ids.has(g.parent) || g.parent === g.id)) delete g.parent
  const byId = new Map(groups.map((g) => [g.id, g]))
  for (let pass = 0; pass <= groups.length; pass += 1) {
    let changed = false
    for (const g of groups) {
      let depth = 1
      for (let up = g.parent; up !== undefined && depth <= LIMITS.groupDepth + 1; up = byId.get(up).parent) depth += 1
      if (depth > LIMITS.groupDepth) {
        delete g.parent
        changed = true
      }
    }
    if (!changed) break
  }
}

// The one place a document becomes what the server accepts: exactly canvas format 1, in the server's key order, with no extra
// fields, whole numbers in range, text cut to length, settings pruned against the block's defaults, and nothing that points at
// something missing. Anything a bug or a stale draft left behind is dropped here, so autosave can never send a document that
// the server refuses. `catalog` supplies the known component ids and each one's settings.
export const toSaveable = (doc, catalog) => {
  const ids = new Set()
  const claim = (id) => (isId(id) && !ids.has(id) ? (ids.add(id), true) : false)

  const nodes = []
  for (const n of doc.nodes) {
    if (nodes.length >= LIMITS.nodes) break
    if (!catalog.byId.has(n.component) || !claim(n.id)) continue
    const out = { id: n.id, component: n.component, pos: num3(n.pos) }
    const label = text(n.label, LIMITS.nodeLabel)
    if (label) out.label = label
    if (n.parent !== undefined) out.parent = n.parent
    const props = cleanProps(n.props, catalog.propsOf(n.component))
    if (props) out.props = props
    // the judge's two fields, in the server's order after props; kept only where the server accepts them (a file on a part
    // that has none, or an app on a non-client, would make the whole canvas a 400)
    if (typeof n.file === 'string' && FILE_PATH_REGEX.test(n.file) && catalog.fileKind && catalog.fileKind(n.component)) out.file = n.file
    if (typeof n.app === 'string' && APP_REGEX.test(n.app) && catalog.blockOf && catalog.blockOf(n.component) === 'client') out.app = n.app
    // the HLD judge's Serves list, last in the server's key order; only on a server or function (the server refuses it elsewhere), and cut to what the server
    // accepts (valid, distinct, at most 32), so a stale or hand-edited list loses its bad entries instead of making the whole canvas a 400
    if (Array.isArray(n.serves) && catalog.blockOf && SERVES_BLOCKS.includes(catalog.blockOf(n.component))) {
      // an empty list is kept: it says "this part serves nothing", which must not fall back to the starting list
      out.serves = [...new Set(n.serves.filter((k) => typeof k === 'string' && k.length <= SERVES_KEY_MAX && ENDPOINT_KEY_REGEX.test(k)))].slice(0, SERVES_MAX)
    }
    nodes.push(out)
  }

  const groups = []
  for (const g of doc.groups) {
    if (groups.length >= LIMITS.groups) break
    if (!claim(g.id)) continue
    const out = { id: g.id, kind: GROUP_KINDS.includes(g.kind) ? g.kind : 'group' }
    const label = text(g.label, LIMITS.nodeLabel)
    if (label) out.label = label
    out.pos = num3(g.pos)
    const size = Array.isArray(g.size) ? g.size : [20, 12]
    out.size = [whole(size[0], 1, LIMITS.coord), whole(size[1], 1, LIMITS.coord)]
    if (g.parent !== undefined) out.parent = g.parent
    groups.push(out)
  }
  cleanGroupParents(groups)
  const groupIds = new Set(groups.map((g) => g.id))
  for (const n of nodes) if (n.parent !== undefined && !groupIds.has(n.parent)) delete n.parent

  const nodeIds = new Set(nodes.map((n) => n.id))
  const pairs = new Set()
  const edges = []
  for (const e of doc.edges) {
    if (edges.length >= LIMITS.edges) break
    const pair = `${e.from}>${e.to}`
    if (!nodeIds.has(e.from) || !nodeIds.has(e.to) || e.from === e.to || pairs.has(pair)) continue
    pairs.add(pair)
    const out = { from: e.from, to: e.to }
    const label = text(e.label, LIMITS.edgeLabel)
    if (label) out.label = label
    edges.push(out)
  }

  const out = { v: 1, nodes, groups, edges }
  const v = doc.view
  if (v && typeof v === 'object' && Array.isArray(v.target)) {
    const n = (x, d) => (Number.isFinite(x) ? x : d)
    out.view = {
      target: [0, 1, 2].map((i) => round2(clamp(n(v.target[i], 0), -LIMITS.coord, LIMITS.coord))),
      dist: round2(clamp(n(v.dist, 30), 0.01, LIMITS.distMax)),
      yaw: round2(clamp(n(v.yaw, 0), -360, 360)),
      pitch: round2(clamp(n(v.pitch, 90), -90, 90)),
    }
  }
  return out
}

// What the autosave compares to decide "did it change": the text of the canonical copy. The camera is part of it, as it is
// part of the saved document.
export const fingerprint = (doc, catalog) => JSON.stringify(toSaveable(doc, catalog))

// the size the server measures (UTF-8 bytes of the canonical text), so the page can refuse an oversized save before sending
export const saveableBytes = (saveable) => new TextEncoder().encode(JSON.stringify(saveable)).length

// A new problem has no drawing; a drawing that is only the empty arrays counts as "nothing drawn" for the load rules.
export const isBlank = (doc) => doc.nodes.length === 0 && doc.groups.length === 0 && doc.edges.length === 0 && doc.view === undefined
