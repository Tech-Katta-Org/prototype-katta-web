// kit: the problem kit (K1, D1). A problem's starting design is not an empty canvas but a working baseline: one Client per caller of the judge file's functions,
// each already set to that caller's role, then one Load balancer, one App server and one Database, wired left to right. Why: a reader had to add a load balancer,
// a server and a store and draw every arrow before the first Run said anything useful; with the baseline the first Run is a real verdict, and the reader's work is
// improving the design (a cache, copies, a replica), not plumbing. Pure (no React, no fetch), so the rule is unit-tested.
import { addNode, connect, setNodeApp } from '../canvas/doc.js'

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

// Where the columns sit: the clients at x = -10, then one column every KIT_COL units to the right (load balancer, server, database), all on z = 0 but the
// clients. Why 10 apart: a part is 6 wide, so this leaves room for the arrow between columns and its head. 6 units between client rows: a part is 3 tall,
// so this leaves a gap the same size as the part.
export const KIT_X = -10
export const KIT_COL = 10
export const KIT_ROW = 6
// The generic blocks of the baseline, left to right after the clients. Why block ids and not component ids: the catalog comes from the API, and the
// component that is a block is looked up there (componentOf), so a renamed or missing block drops that column rather than adding a part the server refuses.
export const KIT_CHAIN = Object.freeze(['load-balancer', 'server', 'sql-database'])

// The generic (no provider) component that is the block `block`, or null. Why looked up and not hard-coded: the catalog comes from the API, and a catalog with
// no client block must give an empty kit rather than a part the server would refuse.
const componentOf = (catalog, block) => {
  const c = catalog && Array.isArray(catalog.components) ? catalog.components.find((x) => x.provider === null && catalog.blockOf(x.id) === block) : null
  return c ? c.id : null
}

// The kit as a canvas document. No labels: a Client with a role already shows the role's title (titleOf), and a generic block shows its own title, and leaving
// the label empty keeps a Client following a role the reader changes later. An empty document (no nodes) when there is no judge file, no callers or no client
// component: the canvas is then as before. No saved camera: Why: with no view both editors frame every part to the reader's own screen (fitView in 2D,
// world.frame in 3D), so the four columns fit a phone and a wide screen alike, which one stored view could not.
export const kitDoc = (judge, catalog) => {
  const callers = callersOf(judge)
  const component = componentOf(catalog, 'client')
  let doc = { v: 1, nodes: [], groups: [], edges: [] }
  if (!component || callers.length === 0) return doc
  const clients = []
  callers.forEach((c, i) => {
    // rows centred on z = 0, whole numbers so the saved document needs no rounding
    const z = (2 * i - (callers.length - 1)) * (KIT_ROW / 2)
    const r = addNode(doc, component, [KIT_X, Math.round(z)])
    if (r.id) clients.push(r.id)
    // a caller id the server would refuse as an app is left unset rather than dropping the part
    doc = r.id ? setNodeApp(r.doc, r.id, c.id).doc || r.doc : r.doc
  })
  // the chain: every client -> load balancer -> server -> database. Why each column wires to the last one placed: a block missing from the catalog is
  // skipped, and the chain still joins up around it (clients straight to the server when there is no load balancer)
  let prev = clients
  let col = 0
  for (const block of KIT_CHAIN) {
    const comp = componentOf(catalog, block)
    if (!comp) continue
    col += 1
    const r = addNode(doc, comp, [KIT_X + col * KIT_COL, 0])
    if (!r.id) break
    doc = r.doc
    for (const from of prev) doc = connect(doc, from, r.id).doc
    prev = [r.id]
  }
  return doc
}

// "from>to" for every arrow, sorted, so two documents' arrows compare as sets
const edgeKey = (doc) => doc.edges.map((e) => `${e.from}>${e.to}`).sort().join(',')

// Whether a canvas is still the kit, untouched in every way that matters: the same parts (id, component, role), no labels, settings, files or groups, and the
// kit's arrows exactly (none added, none removed). Why positions are not compared: moving the starting parts is not a design the reader would lose, so
// "Copy to Canvas" over it needs no question.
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
