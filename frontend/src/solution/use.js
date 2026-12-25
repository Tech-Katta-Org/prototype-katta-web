// use: what "Use this solution" puts in the reader's workspace, as pure functions: the solution's drawing as a canvas document of the page's own form and its
// files at the paths the code screen saves them under. Nothing of a solution may be dropped in silence, so whatever cannot be held throws; a unit test runs every problem.
import { LIMITS, APP_REGEX, fingerprint, toSaveable } from '../canvas/doc.js'
import { NODE_H, NODE_W } from '../canvas/geometry.js'
import { zoneNames } from '../judge2/hld/design.js'
import { SIZE_PROPS } from '../judge2/sizes.js'
import { BLOCKS } from '../judge2/lld/kinds.js'
import { untouched } from '../judge2/lld/notes.js'
import { nodeKey, ownPath, parsePath } from '../judge2/lld/paths.js'
import { checkFiles, emptyFiles, filesDiffer } from '../problem/files.js'
import { isKit } from '../problem/kit.js'
import { addKept, readKept, takeKept } from '../problem/solution.js'
import { toDoc } from './layout.js'

// Why left out on purpose: the canvas has no setting for a cache's replicas. A lost replica halves what a cache node can read, so a solution's drawing must pass Submit without it (syscode/test/lld-copied.mjs)
const UNHELD = Object.freeze({ cache: ['replicas'] })

// Why one way out: the page shows one sentence for any of these, and the test names the problem and the part
const cannot = (what) => {
  throw new Error(`this solution cannot be put on the canvas: ${what}`)
}

// Why checked here: doc.js would clamp a setting out of range on save without a word, and the design would then fail its tests
const checkPart = (part, catalog) => {
  const component = part.component || part.kind
  if (catalog.blockOf(component) !== part.kind) cannot(`${part.id} is a ${component} the catalog does not have as ${part.kind}`)
  if (part.caller && !APP_REGEX.test(part.caller)) cannot(`${part.id} has the caller ${part.caller}`)
  if (part.id.length > LIMITS.nodeLabel) cannot(`the name ${part.id} is too long`)
  const held = Object.entries(SIZE_PROPS[part.kind] || {})
  for (const [size, value] of Object.entries(part.sizes || {})) {
    if (UNHELD[part.kind]?.includes(size)) continue
    const prop = held.find(([, s]) => s === size)?.[0]
    const def = catalog.propsOf(component).find((d) => d.key === prop)
    if (!def || !Number.isInteger(value) || value < def.min || value > def.max) cannot(`${part.id} has ${size} ${value}`)
  }
  // only `source` is drawn as an arrow; any other setting would be lost
  if (Object.keys(part.settings || {}).some((k) => k !== 'source')) cannot(`${part.id} has settings ${Object.keys(part.settings)}`)
}

// Why added: the page reads a worker's source from the arrow into it, so a drawing that only names it in the settings needs the arrow
const withSourceArrows = (parts, arrows) => {
  const out = [...arrows]
  for (const p of parts) {
    const from = p.settings?.source
    if (from === undefined) continue
    if (!parts.some((q) => q.id === from)) cannot(`${p.id} reads ${from}, which is not a part`)
    if (!out.some((a) => a.from === from && a.to === p.id)) out.push({ from, to: p.id })
  }
  return out
}

// Room between a zone box and the centre of its parts. Why more above: the box's name is written inside its top edge and must not lie on a part
const BOX = Object.freeze({ side: NODE_W / 2 + 1, above: 4, below: 2 })
// two rectangles [left, top, right, bottom] that share more than an edge
const meet = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3]

// One zone box round the parts of each zone, and each part's box as its parent. Why it throws on an overlap: a box over another box or over a part of no zone
// would say that part is in the zone
const zoneBoxes = (parts, nodes) => {
  const names = [...new Set(parts.map((p) => p.zone).filter(Boolean))]
  const groups = []
  const rects = []
  names.forEach((zone, i) => {
    const inside = nodes.filter((n, j) => parts[j].zone === zone)
    const xs = inside.map((n) => n.pos[0])
    const zs = inside.map((n) => n.pos[2])
    const rect = [Math.min(...xs) - BOX.side, Math.min(...zs) - BOX.above, Math.max(...xs) + BOX.side, Math.max(...zs) + BOX.below]
    const covered = nodes.some((n, j) => parts[j].zone !== zone && meet(rect, [n.pos[0] - NODE_W / 2, n.pos[2] - NODE_H / 2, n.pos[0] + NODE_W / 2, n.pos[2] + NODE_H / 2]))
    if (covered || rects.some((r) => meet(r, rect))) cannot(`the box of zone ${zone} would cover other parts`)
    rects.push(rect)
    groups.push({ id: `g${i + 1}`, kind: 'zone', label: zone, pos: [(rect[0] + rect[2]) / 2, 0, (rect[1] + rect[3]) / 2], size: [rect[2] - rect[0], rect[3] - rect[1]] })
  })
  // the judge names a zone after its box's label, so the label must come back as the same name
  if ([...zoneNames(groups).values()].join() !== names.join()) cannot(`the zones ${names} cannot be named`)
  return groups
}

// The workspace's files: a part's file in that part's folder, a helper module of no part among the reader's own files
const filesOf = (solution, idOf) => {
  const out = emptyFiles()
  const byId = new Map(solution.canvas.parts.map((p) => [p.id, p]))
  for (const [name, text] of Object.entries(solution.files)) {
    const [, stem, ext] = /^(.*)\.([a-z]+)$/.exec(name) || []
    const part = byId.get(stem)
    const path = part ? BLOCKS[part.kind] === ext && `lld/${nodeKey(idOf.get(stem))}/${name}` : ext === 'py' && stem !== 'main' && ownPath(stem)
    if (!path || !parsePath(path)) cannot(`the file ${name} has no place`)
    out.files[path] = text
  }
  const tooBig = checkFiles(out)
  if (tooBig) cannot(tooBig)
  return out
}

// { canvas, files } as the page holds them. Why fresh ids n1, n2, ...: the page's own form (the parts' names stay as labels, which name their files)
export const fromSolution = (solution, catalog) => {
  const { parts } = solution.canvas
  for (const p of parts) checkPart(p, catalog)
  const arrows = withSourceArrows(parts, solution.canvas.arrows)
  const drawn = toDoc({ parts, arrows })
  const idOf = new Map(drawn.nodes.map((n, i) => [n.id, `n${i + 1}`]))
  if (arrows.some((a) => !idOf.has(a.from) || !idOf.has(a.to))) cannot('an arrow has no part at one end')
  const groups = zoneBoxes(parts, drawn.nodes)
  const nodes = drawn.nodes.map((n, i) => {
    const box = groups.find((g) => g.label === parts[i].zone)
    return { ...n, id: idOf.get(n.id), ...(box ? { parent: box.id } : {}) }
  })
  const edges = drawn.edges.map((e) => ({ from: idOf.get(e.from), to: idOf.get(e.to) }))
  return { canvas: { v: 1, nodes, groups, edges }, files: filesOf(solution, idOf) }
}

// Whether two workspaces are the same work. Why the camera is left out: looking round is not work
const sameWork = (a, b, catalog) => {
  const unviewed = ({ view, ...doc }) => fingerprint(doc, catalog)
  return unviewed(a.canvas) === unviewed(b.canvas) && filesDiffer(a.files, b.files).length === 0
}

// Whether replacing this workspace loses nothing of the reader's, so no question is asked and nothing is kept: the starting design (or an empty canvas) with only
// generated files nobody edited, or exactly what is about to be put (`next`), which can be had again
export const nothingToLose = ({ canvas, files }, kit, next, catalog) => {
  const described = Object.values(files.notes || {}).some(Boolean)
  const blank = !canvas.nodes.length && !canvas.groups.length && !canvas.edges.length
  if (!described && (blank || isKit(canvas, kit)) && Object.values(files.files).every(untouched)) return true
  return sameWork({ canvas, files }, next, catalog)
}

// Keeps what is about to be replaced and takes the brought back design (`taken`, its time) out of the list. Answers false when the present work had to be kept
// and could not be: then nothing may change. Why it never asks what the canvas holds: another device, a conflict or a sign-in can change it, so all work is kept
export const keepBeforeReplacing = ({ slug, userId, present, next, taken, kit, catalog, storage }) => {
  const held = () => readKept(slug, userId, storage).some((k) => sameWork(k, present, catalog))
  if (!nothingToLose(present, kit, next, catalog) && !held()) {
    return addKept(slug, userId, { canvas: toSaveable(present.canvas, catalog), files: present.files }, { instead: taken }, storage)
  }
  if (taken) takeKept(slug, userId, taken, storage)
  return true
}
