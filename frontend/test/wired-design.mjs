// A plain wired design for any judged problem: its callers -> load balancer -> server -> database, plus a queue, a worker and an outside service when the judge
// file's functions reach them. Why a test helper and not product code: a problem opens with its callers only (kit.js), but the path checks, goals, estimates,
// what-if Runs and assisted editing still need a complete design to be tested on, for every problem, without a hand-drawn canvas each.
import { addNode, connect, setNodeApp } from '../src/canvas/doc.js'
import { KIT_ROW, KIT_X, callersOf } from '../src/problem/kit.js'

// 10 units between columns: a part is 6 wide, so this leaves room for the arrow and its head
export const KIT_COL = 10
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
// DEFAULT_WRITE, DEFAULT_HANDLER), repeated here. Why repeated: the vendored judge core does not export them, and this design must have exactly the parts the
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

export const wiredDoc = (judge, catalog) => {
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
