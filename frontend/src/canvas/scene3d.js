// scene3d: how a canvas document becomes a 3D scene (FRONTEND.md 5.2) and how 3D screen points become document edits. Pure (no three.js, no DOM), so the
// role-to-model table and the camera maths are unit-tested and the React view only forwards what this returns to the engine.

import { MAX_DIST, MIN_DIST } from './geometry.js'

// The document's units are the 2D editor's (a part is a 6 x 3 box, so parts sit at least 6 apart); the models are about 1.5 wide, so the scene is drawn at 0.6 of the
// document so a part and its neighbour look close enough to read as one system. Every conversion goes through this one constant.
export const S3 = 0.6

// Role to model (the table of FRONTEND.md 5.2). A block id wins over its role where the table gives one block a different model than its role's.
const BY_BLOCK = { client: 'laptop', scheduler: 'server', worker: 'consumer', function: 'consumer', 'data-pipeline': 'small' }
const BY_ROLE = { source: 'laptop', 'edge-cache': 'globe', proxy: 'lb', compute: 'server', cache: 'cache', store: 'db', queue: 'queue', fanout: 'kafka', sink: 'small' }

// The generic block a component is or fills (a cloud service draws as its block: AWS ElastiCache is a cache), or null for an id the catalog does not know (a retired part).
const blockOf = (catalog, componentId) => {
  const c = catalog.byId.get(componentId)
  if (!c) return null
  return c.provider === null ? c : catalog.byId.get(c.block) || null
}

// A setting's value on a part: the part's own, else the block's default, else undefined.
const setting = (catalog, node, key) => {
  if (node.props && node.props[key] !== undefined) return node.props[key]
  const def = catalog.propsOf(node.component).find((p) => p.key === key)
  return def ? def.default : undefined
}

// The model of a component and the settings that change its shape: stacked discs (two when the database has replicas, one otherwise) and one log per partition.
// An unknown component is the small block, so a stale design still draws.
export const modelOf = (node, catalog) => {
  const block = blockOf(catalog, node.component)
  if (!block) return { kind: 'small' }
  const kind = BY_BLOCK[block.id] || BY_ROLE[block.role] || 'small'
  if (kind === 'db') return { kind, layers: Number(setting(catalog, node, 'replicas')) > 0 ? 2 : 1 }
  // at most 8 logs: the model is 0.72 per log wide, and a stream with 200 partitions would be a wall
  if (kind === 'kafka') return { kind, partitions: Math.max(1, Math.min(8, Math.round(Number(setting(catalog, node, 'partitions')) || 3))) }
  return { kind }
}

// The kind alone, for a component that is not on the canvas yet (the sidebar thumbnail).
export const kindOfComponent = (componentId, catalog) => modelOf({ component: componentId }, catalog).kind

// The text on a part: its own label, else its component's title (a cloud service shows the service's name, because that is the component's title).
// `roles` (optional, a Map of client id -> title from the judge file): a Client whose role was chosen and that has no label of its own shows the role's title
// ("Customer app"). Why: a reader who picked "Customer app" in Settings saw "Client" stay on the canvas, and could not tell two clients apart (K1).
export const titleOf = (node, catalog, roles) => {
  if (node.label) return node.label
  if (node.app && roles && roles.has(node.app)) return roles.get(node.app)
  const c = catalog.byId.get(node.component)
  return c ? c.title : node.component
}

// The scene's data for the engine: parts, paths and group boxes in the engine's units. An edge whose end is missing is skipped (a half-loaded document must not throw).
// `roles` as for titleOf, so the 3D names follow a Client's role like the 2D ones
// `names` (optional, problem/names.js partNames): the numbered names the results use, so two unnamed servers read "App server 1" and "App server 2" here too
export const toSystem = (doc, catalog, roles, names = null) => {
  const parts = {}
  for (const n of doc.nodes) parts[n.id] = { ...modelOf(n, catalog), x: n.pos[0] * S3, z: n.pos[2] * S3, name: names?.get(n.id) || titleOf(n, catalog, roles) }
  const paths = {}
  for (const e of doc.edges) if (parts[e.from] && parts[e.to]) paths[`${e.from}>${e.to}`] = [e.from, e.to]
  const byId = new Map(doc.groups.map((g) => [g.id, g]))
  const depth = (g) => {
    let d = 0
    for (let p = g.parent, guard = 0; p !== undefined && byId.has(p) && guard < 8; guard += 1) {
      d += 1
      p = byId.get(p).parent
    }
    return d
  }
  const groups = {}
  for (const g of doc.groups) groups[g.id] = { x: g.pos[0] * S3, z: g.pos[2] * S3, w: g.size[0] * S3, d: g.size[1] * S3, label: `${g.kind}: ${g.label || g.id}`, depth: depth(g) }
  return { parts, paths, groups }
}

// Labels (FRONTEND.md 5.2): one pill per part, [value, tone, name] as the engine takes them. Parts that are the same component with the same name share one pill, on the first of them,
// reading "name ×2": two copies are drawn as two models, but the reader sees one box in the list of what they built.
const STATUS_TONE = { ok: 'ok', hot: 'warn', overloaded: 'alert' }
// `codeLeft` (optional): ids of parts whose code is still to write (#143); a pill that stands for any of them carries a fourth entry, true, and the engine adds a small
// "Code left" tag to it. Copies merged into one "×2" pill share their code only when they share a file, so one copy without code is enough to show the tag.
// `roles` as for titleOf: two Clients with different roles are two pills ("Customer app", "Courier app"), not one "Client ×2"
// `names` as for toSystem: numbered names are each one of a kind, so nothing is merged under "×2"
export const toLabels = (doc, catalog, run, codeLeft, roles, names = null) => {
  const nameFor = (n) => names?.get(n.id) || titleOf(n, catalog, roles)
  const seen = new Map()
  for (const n of doc.nodes) {
    const key = `${n.component}\u0000${nameFor(n)}`
    seen.set(key, (seen.get(key) || 0) + 1)
  }
  const labels = {}
  const used = new Map()
  for (const n of doc.nodes) {
    const name = nameFor(n)
    const key = `${n.component}\u0000${name}`
    const left = !!(codeLeft && codeLeft.has(n.id))
    if (used.has(key)) {
      // a later copy without code still marks the pill that stands for all of them
      if (left) used.get(key)[3] = true
      continue
    }
    const sim = run && run.nodes && run.nodes[n.id]
    const value = sim && Number.isFinite(sim.utilisation) ? `${Math.round(sim.utilisation * 100)}%` : ''
    const label = [value, sim ? STATUS_TONE[sim.status] || '' : '', seen.get(key) > 1 ? `${name} ×${seen.get(key)}` : name]
    // the fourth entry only when true, so labels without a code part keep the three-entry shape the landing and its tests use
    if (left) label[3] = true
    used.set(key, label)
    labels[n.id] = label
  }
  return labels
}

// The run overlay (FRONTEND.md 5.5): a part that failed glows coral, a busy one amber, a healthy one gets the green halo; the arrow into a part takes that part's colour
// (the engine reads a path's state under its target's id), so the call that failed is the one that glows.
export const toStates = (doc, run) => {
  const parts = {}
  const paths = {}
  if (run && run.nodes) {
    for (const n of doc.nodes) {
      const sim = run.nodes[n.id]
      const tone = sim && STATUS_TONE[sim.status]
      if (tone === 'alert' || tone === 'warn' || tone === 'ok') {
        parts[n.id] = tone
        paths[n.id] = tone
      }
    }
  }
  return { parts, paths }
}

// What is selected, in the engine's terms.
export const toSelected = (selection) => {
  if (!selection) return { parts: [], paths: [], groups: [] }
  if (selection.type === 'node') return { parts: [selection.id], paths: [], groups: [] }
  if (selection.type === 'group') return { parts: [], paths: [], groups: [selection.id] }
  return { parts: [], paths: [`${selection.from}>${selection.to}`], groups: [] }
}

// A selection that the document no longer holds (undo removed the part) must be dropped, or the settings panel would edit nothing.
export const selectionExists = (doc, selection) => {
  if (!selection) return true
  if (selection.type === 'node') return doc.nodes.some((n) => n.id === selection.id)
  if (selection.type === 'group') return doc.groups.some((g) => g.id === selection.id)
  return doc.edges.some((e) => e.from === selection.from && e.to === selection.to)
}

// ---- the camera ----
// The document stores one camera for both views: target, dist, and yaw / pitch in degrees (API-DESIGN 3.3.1). 2D looks straight down (pitch 90) and never changes the angles; 3D
// writes its own. A pitch at or above 85 is therefore "never orbited" and 3D opens at its default angle instead of looking down at the floor.
export const DEFAULT_ANGLE = Object.freeze({ az: 32, el: 34 })
export const EL_MIN = 12
export const EL_MAX = 80
export const clampEl = (el) => Math.min(EL_MAX, Math.max(EL_MIN, el))

// the camera the engine takes ({ t: [x, z], dist, az, el }) for a saved view, or null when there is none (the caller then frames the parts)
export const cameraFromView = (view) => {
  if (!view || !Array.isArray(view.target)) return null
  const flat = !(view.pitch < 85) || !Number.isFinite(view.yaw)
  return {
    t: [view.target[0] * S3, view.target[2] * S3],
    dist: view.dist * S3,
    az: flat ? DEFAULT_ANGLE.az : view.yaw,
    el: flat ? DEFAULT_ANGLE.el : clampEl(view.pitch),
  }
}

// the document's view for an engine camera; `prev` keeps the height (target y) the document came with
export const viewFromCamera = (cam, prev) => ({
  target: [cam.t[0] / S3, prev && prev.target ? prev.target[1] : 0, cam.t[1] / S3],
  dist: cam.dist / S3,
  yaw: cam.az,
  pitch: cam.el,
})

// the engine's units back to the document's grid: snapped to a whole unit, as every edit is
export const toDocXZ = (x, z, snap) => [snap(x / S3), snap(z / S3)]

// ---- picking in document units (the engine picks parts itself; boxes and arrows are flat shapes on the floor, so a floor point decides) ----

// The group whose header band (the top 1.8 units, as in 2D) holds a floor point, the innermost first; a press inside a box but below its header is the floor, so parts and panning still work.
export const groupHeaderAt = (doc, x, z) => {
  for (let i = doc.groups.length - 1; i >= 0; i -= 1) {
    const g = doc.groups[i]
    const left = g.pos[0] - g.size[0] / 2
    const top = g.pos[2] - g.size[1] / 2
    if (x >= left && x <= left + g.size[0] && z >= top && z <= top + 1.8) return g
  }
  return null
}

// distance from a point to a segment
const distToSegment = (px, pz, ax, az, bx, bz) => {
  const dx = bx - ax
  const dz = bz - az
  const len2 = dx * dx + dz * dz
  const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / len2))
  return Math.hypot(px - (ax + t * dx), pz - (az + t * dz))
}

// The arrow near a floor point. 3D draws an arrow as the engine's L-shaped path (along x, then along z), so that is the shape tested, not the 2D straight line.
export const edgeAt = (doc, x, z, tol = 0.9) => {
  const nodes = new Map(doc.nodes.map((n) => [n.id, n]))
  for (let i = doc.edges.length - 1; i >= 0; i -= 1) {
    const e = doc.edges[i]
    const a = nodes.get(e.from)
    const b = nodes.get(e.to)
    if (!a || !b) continue
    const [ax, az] = [a.pos[0], a.pos[2]]
    const [bx, bz] = [b.pos[0], b.pos[2]]
    if (Math.min(distToSegment(x, z, ax, az, bx, az), distToSegment(x, z, bx, az, bx, bz)) <= tol) return e
  }
  return null
}

// ---- camera gestures (pure: the view only forwards pointer deltas) ----

// The engine's field of view is 22 degrees (world.js) and it stands back by max(1, 1.45 / aspect) of the camera distance on a wide screen (phones: capped at 1.3); this is
// how many floor units one pixel covers at the target, which is what a pan needs to make the floor follow the pointer.
const FOV_HALF_TAN = Math.tan((22 / 2) * (Math.PI / 180))
export const unitsPerPixel = (cam, size) => {
  const aspect = size.w / Math.max(1, size.h)
  const stand = size.w <= 760 ? Math.min(1.3, 1.45 / Math.max(aspect, 0.6)) : Math.max(1, 1.45 / Math.max(aspect, 0.6))
  return (2 * cam.dist * stand * FOV_HALF_TAN) / Math.max(1, size.h)
}

// Dragging the floor by (dx, dy) px moves the picture with the pointer, so the target moves the other way. "Up" on the screen is away from the camera along the floor, and a pixel there covers
// 1 / sin(elevation) floor units because the floor is seen at a slant.
export const panCamera = (cam, dx, dy, size) => {
  const k = unitsPerPixel(cam, size)
  const az = (cam.az * Math.PI) / 180
  const right = [Math.cos(az), -Math.sin(az)]
  const away = [-Math.sin(az), -Math.cos(az)]
  const slant = Math.sin((cam.el * Math.PI) / 180) || 1
  return { ...cam, t: [cam.t[0] - dx * k * right[0] + dy * (k / slant) * away[0], cam.t[1] - dx * k * right[1] + dy * (k / slant) * away[1]] }
}

// Right-drag (or two fingers) orbits: sideways turns the scene, up and down tilts it, never to the floor's edge-on or straight down.
export const orbitCamera = (cam, dx, dy) => ({ ...cam, az: cam.az - dx * 0.4, el: clampEl(cam.el + dy * 0.3) })

// The wheel and a pinch zoom by a factor; the distance stays within what the server accepts (4 to 1000 document units).
export const zoomCamera = (cam, factor) => ({ ...cam, dist: Math.min(MAX_DIST * S3, Math.max(MIN_DIST * S3, cam.dist * factor)) })
