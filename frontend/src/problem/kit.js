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

// What a function or a queue's handler does per call when the judge file gives no `hld` profile: the judge core's own defaults (hld.js DEFAULT_READ,
// DEFAULT_WRITE, DEFAULT_HANDLER), repeated here. Why repeated: the vendored judge core does not export them, and the kit must ask for exactly the parts the
// design-only judge will look for, so a problem without profiles gets the same baseline the judge expects.
const DEFAULT_READ = Object.freeze({ cget: 1, read: 1, cset: 1 })
const DEFAULT_WRITE = Object.freeze({ write: 1 })
const DEFAULT_HANDLER = Object.freeze({ write: 1 })

// a positive count or 0, as hld.js reads a profile (a missing or odd value is no work)
const num = (v) => (typeof v === 'number' && v > 0 ? v : 0)

// The kinds of part a profile needs its serving part to reach (hld.js layProfile): a store for reads and writes, a queue for publishes, an outside service
// for outside calls. Why no cache: a missing cache is a slower design, not a Design Error, and adding one is the reader's improvement.
const needsOf = (p) => ({ store: num(p.read) + num(p.write) > 0, topic: num(p.publish) > 0, sink: num(p.external) > 0 })

// What the judge file says the baseline must reach beyond the chain: `server` for the functions together, `handler` for the part that reads the queue (null
// when no function hands work to a queue, since then nothing reads one). Why from the profiles and not the slug: a new problem that queues work gets its
// queue and worker with no change here.
export const kitNeeds = (judge) => {
  const fns = judge && Array.isArray(judge.functions) ? judge.functions : []
  const server = { store: false, topic: false, sink: false }
  for (const f of fns) {
    if (!f) continue
    const n = needsOf(f.hld || (f.hitRatio !== undefined ? DEFAULT_READ : DEFAULT_WRITE))
    for (const k of Object.keys(server)) server[k] = server[k] || n[k]
  }
  const handler = server.topic ? needsOf((judge && judge.hldHandler) || DEFAULT_HANDLER) : null
  return { server, handler }
}

// Where the background lane sits: KIT_LANE units below the chain. Why 8: a part is 3 tall, so this leaves 5 units for a straight down arrow and its head
// between the server and its queue (and the database and the worker).
export const KIT_LANE = 8
// The blocks of the background lane: what a server hands work to, what reads it, and the outside service either may call. Why block ids: as KIT_CHAIN.
export const KIT_ASYNC = Object.freeze({ topic: 'queue', worker: 'worker', sink: 'external-service' })

// The kit as a canvas document. No labels: a Client with a role already shows the role's title (titleOf), and a generic block shows its own title, and leaving
// the label empty keeps a Client following a role the reader changes later. An empty document (no nodes) when there is no judge file, no callers or no client
// component: the canvas is then as before. No saved camera: Why: with no view both editors frame every part to the reader's own screen (fitView in 2D,
// world.frame in 3D), so the columns fit a phone and a wide screen alike, which one stored view could not.
// The background lane (when the judge file needs it): the server hands work to a Queue right below it, a Background worker below the database reads it and
// writes to the database (and back to the queue when its handler publishes), and an Outside service sits at the lane's right end. Why: without them the
// first Run of a problem that queues work was a Design Error naming a missing queue, which is plumbing, not design.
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
  // block -> { id, col } of each chain part placed, so the background lane can sit under the server and the database
  const placed = {}
  for (const block of KIT_CHAIN) {
    const comp = componentOf(catalog, block)
    if (!comp) continue
    col += 1
    const r = addNode(doc, comp, [KIT_X + col * KIT_COL, 0])
    if (!r.id) break
    doc = r.doc
    for (const from of prev) doc = connect(doc, from, r.id).doc
    prev = [r.id]
    placed[block] = { id: r.id, col }
  }
  const server = placed.server
  const db = placed['sql-database']
  if (!server) return doc
  const needs = kitNeeds(judge)
  const xOf = (c) => KIT_X + c * KIT_COL
  // a part of the lane, or null when its block is not in the catalog
  const lanePart = (block, c) => {
    const comp = componentOf(catalog, block)
    if (!comp) return null
    const r = addNode(doc, comp, [xOf(c), KIT_LANE])
    if (!r.id) return null
    doc = r.doc
    return r.id
  }
  const link = (from, to) => {
    if (from && to) doc = connect(doc, from, to).doc
  }
  let worker = null
  let laneEnd = db ? db.col : server.col + 1
  // Why the queue and the worker come together or not at all: a queue nothing reads is itself a Design Error ("Nothing reads the messages")
  if (needs.handler && componentOf(catalog, KIT_ASYNC.topic) && componentOf(catalog, KIT_ASYNC.worker)) {
    const queue = lanePart(KIT_ASYNC.topic, server.col)
    worker = lanePart(KIT_ASYNC.worker, laneEnd)
    link(server.id, queue)
    link(queue, worker)
    if (needs.handler.store && db) link(worker, db.id)
    // a handler that publishes (a retry, a follow-up message) puts it back on the same queue; the editors draw the two arrows side by side
    if (needs.handler.topic) link(worker, queue)
    laneEnd += 1
  }
  const callsOut = needs.server.sink || !!(worker && needs.handler.sink)
  if (callsOut) {
    // with no worker the outside service takes the lane's first free spot, under the database
    const sink = lanePart(KIT_ASYNC.sink, laneEnd)
    if (needs.server.sink) link(server.id, sink)
    if (worker && needs.handler.sink) link(worker, sink)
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
