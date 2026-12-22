// kit: the problem kit (K1). A problem opens with its callers on the canvas and nothing else: one Client per caller of the judge file's functions, each already
// set to that caller's role. Why the callers: who calls the system is part of the question, and the judge needs each role set. Why no server, database or
// arrows: those are the answer, and the reader draws it. Pure (no React, no fetch), so the rule is unit-tested.
import { addNode, setNodeApp } from '../canvas/doc.js'

// The callers the design must serve, in the order the judge file first names them, each with its title. Why from the functions and not only `clients`: a
// client nothing calls from needs no part on the canvas. A caller without a title in `clients` keeps its id, so a judge file in progress still gives a kit.
export const callersOf = (judge) => {
  const fns = judge && Array.isArray(judge.functions) ? judge.functions : []
  const titles = roleTitles(judge)
  const out = []
  for (const f of fns) {
    if (f && typeof f.client === 'string' && !out.some((c) => c.id === f.client)) out.push({ id: f.client, title: titles.get(f.client) || f.client })
  }
  return out
}

// client id -> title, the lookup the canvas labels and the result texts share (titleOf's `roles`). An empty map when there is no judge file yet.
export const roleTitles = (judge) =>
  new Map((judge && Array.isArray(judge.clients) ? judge.clients : []).filter((c) => c && typeof c.id === 'string').map((c) => [c.id, c.title || c.id]))

// Where the clients sit: a column at x = -10, left of the middle so the design grows to the right. Why 6 units between rows: a part is 3 tall, so this leaves a
// gap the same size as the part.
export const KIT_X = -10
export const KIT_ROW = 6

// The generic (no provider) component that is the block `block`, or null. Why looked up and not hard-coded: the catalog comes from the API, and a catalog with
// no client block must give an empty kit rather than a part the server would refuse.
const componentOf = (catalog, block) => {
  const c = catalog && Array.isArray(catalog.components) ? catalog.components.find((x) => x.provider === null && catalog.blockOf(x.id) === block) : null
  return c ? c.id : null
}

// The kit as a canvas document: the clients alone, no arrows. Why nothing more: a first version also laid a wired load balancer, server and database, and the
// owner took it out, since drawing the design is the problem. No labels: a Client with a role already shows the role's title (titleOf), and leaving the label
// empty keeps it following a role the reader changes later. An empty document when there is no judge file, no callers or no client component: the canvas is
// then empty. No saved camera: Why: with no view both editors frame the parts to the reader's own screen (fitView in 2D, world.frame in 3D).
export const kitDoc = (judge, catalog) => {
  const callers = callersOf(judge)
  const component = componentOf(catalog, 'client')
  let doc = { v: 1, nodes: [], groups: [], edges: [] }
  if (!component) return doc
  callers.forEach((c, i) => {
    // rows centred on z = 0, whole numbers so the saved document needs no rounding
    const z = (2 * i - (callers.length - 1)) * (KIT_ROW / 2)
    const r = addNode(doc, component, [KIT_X, Math.round(z)])
    // a caller id the server would refuse as an app is left unset rather than dropping the part
    doc = r.id ? setNodeApp(r.doc, r.id, c.id).doc || r.doc : r.doc
  })
  return doc
}

// "from>to" for every arrow, sorted, so two documents' arrows compare as sets
const edgeKey = (doc) => doc.edges.map((e) => `${e.from}>${e.to}`).sort().join(',')

// Whether a canvas is still the kit, untouched in every way that matters: the same parts (id, component, role), no labels, settings, files or groups, and the
// kit's arrows exactly (none added, none removed). Why positions are not compared: moving the starting parts is not a design of the reader's own, so
// renaming old caller ids on it (useHld) is not saved.
export const isKit = (canvas, kit) => {
  if (!canvas || !kit || kit.nodes.length === 0) return false
  if (canvas.groups.length > 0 || canvas.nodes.length !== kit.nodes.length || canvas.edges.length !== kit.edges.length) return false
  // a label on an arrow is the reader's writing, so it is a design
  if (canvas.edges.some((e) => e.label) || edgeKey(canvas) !== edgeKey(kit)) return false
  return canvas.nodes.every((n) => {
    const k = kit.nodes.find((x) => x.id === n.id)
    return !!k && n.component === k.component && n.app === k.app && !n.label && !n.props && !n.file && n.parent === undefined
  })
}

// Whether to lay the kit on this canvas: only on the starting design (no parts, groups or arrows, and no code or notes in the files), and only when there is a
// kit. Why the files too: a reader whose canvas is empty but who wrote code has started; putting parts back under that code would surprise them.
export const shouldSeed = (canvas, files, kit) => {
  if (!kit || kit.nodes.length === 0 || !canvas) return false
  if (canvas.nodes.length > 0 || canvas.groups.length > 0 || canvas.edges.length > 0) return false
  const hasFiles = Object.keys((files && files.files) || {}).length > 0
  const hasNotes = Object.values((files && files.notes) || {}).some((t) => t !== '')
  return !hasFiles && !hasNotes
}

// Whether Run, Submit and Go for LLD may be pressed: the workspace is open, the judge file has arrived (or is known to be missing) and the callers are on the canvas.
// Why the callers too: laying them changes the canvas, and a change to the canvas drops a Run that is out, so a Run pressed just before would never answer.
export const runReady = ({ opened, judgeLoading, seeding, canvas, files, kit }) => opened && !judgeLoading && !(seeding && shouldSeed(canvas, files, kit))

// The Client settings the judge never reads when the judge file sets the traffic (D4): the load comes from `traffic.peakRps` and each function's own profile
// (the judge core's scale.js), never from a client's requests per second or share of reads. Why hidden rather than left: a reader who changes them expects
// another verdict and gets the same one, so asking for them is work for nothing.
export const TRAFFIC_PROPS = Object.freeze(['rps', 'readRatio'])

// The settings a part's card shows: the block's own, less TRAFFIC_PROPS on a Client when the judge file sets the traffic. Why only then: on a page with no
// judge file (or one without `traffic`) nothing else says how busy the client is, so the fields stay.
export const cardProps = (catalog, component, judge) => {
  const defs = catalog.propsOf(component)
  const judgeSetsTraffic = !!(judge && judge.traffic && typeof judge.traffic === 'object')
  if (!judgeSetsTraffic || catalog.blockOf(component) !== 'client') return defs
  return defs.filter((d) => !TRAFFIC_PROPS.includes(d.key))
}

// What the canvas panel says once Start over has cleared (first-user test, pain 8: the press showed no visible change, so the reader did not know it had worked). Why two
// texts: a problem with callers starts again with them on the canvas, one without starts empty, and the line must describe what is actually there.
export const startOverNote = (hasCallers) => (hasCallers ? 'Started over. Only the callers are on the canvas; your answer and code are cleared.' : 'Started over. Your canvas, answer and code are cleared.')
