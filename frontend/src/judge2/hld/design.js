// design: the reader's canvas turned into the drawing the HLD judge reads (backend/judge2/hld/load/designGraph.js, schema/design.schema.json): parts with kind,
// zone, sizes and Serves list, and arrows. One pure function, so the same drawing always becomes the same input and it is unit-tested without a browser.
// It reads the canvas document and the catalog only; nothing of the old judge (21-JUDGE-REWRITE.md section 8) and nothing positional: moving or relabelling a
// part never changes the judged input (the server's drawing hash covers the same content).

// Why a table of two kinds and not a lookup in the judge's capacity file: the page must not load the 176 KB table to draw a card. These are the two kinds the judge
// calls `route: code` (a request ends in their code, so only they have a Serves list) and the five it calls `route: front` (a request passes through them to a
// server). test/unit/hld-design.test.mjs compares both lists with the API's capacity.yaml, so a change there fails the build instead of drifting here.
export const CODE_BLOCKS = Object.freeze(['server', 'function'])
export const FRONT_BLOCKS = Object.freeze(['dns', 'waf', 'load-balancer', 'api-gateway', 'cdn'])

// Why this table: the canvas names a part's settings by what the part does ("instances"), the judge names the sizes it counts ("copies", "nodes", "shards",
// "replicas"). Each row says which setting of which block is which size, and only sizes the kind really reads are listed, because the judge warns about a size
// that has no effect. The component list carries every setting named here (since api #146 also a load balancer's `nodes`, and a CDN's and a function's `copies`), so a
// part always has its size, from the reader's setting or the setting's default; a setting a catalog does not have (an older list) gives no size and the judge reads 1.
export const SIZE_PROPS = Object.freeze({
  server: { instances: 'copies' },
  worker: { instances: 'copies' },
  function: { copies: 'copies' },
  cdn: { copies: 'copies' },
  'load-balancer': { nodes: 'nodes' },
  'realtime-gateway': { instances: 'nodes' },
  'sql-database': { shards: 'shards', replicas: 'replicas' },
  'document-database': { shards: 'shards', replicas: 'replicas' },
  'key-value-store': { partitions: 'shards' },
  'wide-column-database': { nodes: 'shards' },
  'event-stream': { partitions: 'shards' },
  'search-engine': { nodes: 'shards', replicas: 'replicas' },
  cache: { nodes: 'nodes' },
})

// Why 1 shard is left out for these two: a database in one piece is what the judge reads when the size is missing, so a drawing saved before shards counted keeps the
// same judged input (and the server's drawing hash) as before.
const SPLIT_BLOCKS = Object.freeze(['sql-database', 'document-database'])

// Why a slug of the label: a reader who writes "Zone A" on a zone box sees "zone-a" in the judge's sentences about losing it, which is the name they gave
const slug = (text) => String(text || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')

// The judge's name for each zone box of the canvas: its label as a slug, else its id. Why unique: two boxes with one label are two zones (a box in each region), and
// the judge would count them as one if they shared a name. The judge's pattern wants a leading letter, hence the "zone-" prefix when the slug has none.
export const zoneNames = (groups) => {
  const used = new Set()
  const out = new Map()
  for (const g of groups) {
    if (g.kind !== 'zone') continue
    let base = slug(g.label) || slug(g.id)
    if (!/^[a-z]/.test(base)) base = `zone-${base || 'x'}`
    let name = base
    for (let n = 2; used.has(name); n += 1) name = `${base}-${n}`
    used.add(name)
    out.set(g.id, name)
  }
  return out
}

// The zone a part sits in: the nearest zone box above it (a box can sit in a network in a region), or null for a part outside every zone, which the judge reads
// as a regional managed service spread over all zones (21 section 13, row 24). The walk is bounded because an in-memory document is only cleaned when saved.
const zoneOf = (node, groupById, zones) => {
  let id = node.parent
  for (let hops = 0; id !== undefined && hops < 8; hops += 1) {
    const g = groupById.get(id)
    if (!g) return null
    if (zones.has(g.id)) return zones.get(g.id)
    id = g.parent
  }
  return null
}

// The sizes of a part in the judge's words, or null when it has none to give. A setting at its default is not in the saved document (doc.js drops it), so the
// default is read from the catalog: the reader who never touched "instances" still has the two servers the card shows.
const sizesOf = (node, block, catalog) => {
  const map = SIZE_PROPS[block]
  if (!map) return null
  const defs = catalog.propsOf(node.component)
  const out = {}
  for (const [prop, size] of Object.entries(map)) {
    const def = defs.find((d) => d.key === prop)
    if (!def) continue
    const value = node.props && Object.hasOwn(node.props, prop) ? node.props[prop] : def.default
    if (Number.isInteger(value) && !(size === 'shards' && value === 1 && SPLIT_BLOCKS.includes(block))) out[size] = value
  }
  return Object.keys(out).length ? out : null
}

// The Serves lists a drawing starts with (21 section 6.2: "it starts filled"): every server or function that a caller's arrows reach, through the front parts
// only, serves the endpoints that caller makes. Why this walk: it is the judge's own routing rule (route/index.js), so the starting list is the one that makes the
// path work. Why every reached server and not the first (the plan's proposal): a design with servers in three zones needs all three to serve, and the reader should
// not have to tick them all. Returns nodeId -> endpoint keys in the problem's order; `endpoints` is [{ key, calledById }].
export const defaultServes = (doc, catalog, endpoints) => {
  const out = new Map()
  if (!endpoints.length) return out
  const blockOf = new Map(doc.nodes.map((n) => [n.id, catalog.byId.has(n.component) ? catalog.blockOf(n.component) : null]))
  const next = new Map()
  for (const e of doc.edges) {
    if (!blockOf.has(e.from) || !blockOf.has(e.to)) continue
    if (!next.has(e.from)) next.set(e.from, [])
    next.get(e.from).push(e.to)
  }
  const keysOfCaller = new Map()
  for (const ep of endpoints) {
    for (const c of ep.calledById) {
      if (!keysOfCaller.has(c)) keysOfCaller.set(c, [])
      keysOfCaller.get(c).push(ep.key)
    }
  }
  const found = new Map()
  for (const n of doc.nodes) {
    if (blockOf.get(n.id) !== 'client' || !keysOfCaller.has(n.app)) continue
    const seen = new Set([n.id])
    const queue = [n.id]
    while (queue.length) {
      const id = queue.pop()
      for (const to of next.get(id) || []) {
        if (seen.has(to)) continue
        seen.add(to)
        const b = blockOf.get(to)
        if (CODE_BLOCKS.includes(b)) {
          if (!found.has(to)) found.set(to, new Set())
          for (const k of keysOfCaller.get(n.app)) found.get(to).add(k)
        } else if (FRONT_BLOCKS.includes(b)) queue.push(to)
      }
    }
  }
  for (const [id, keys] of found) out.set(id, endpoints.map((e) => e.key).filter((k) => keys.has(k)))
  return out
}

// The judge's input for the canvas. A server's or function's own Serves list is `node.serves` (it is saved with the canvas); a code part without one gets the starting
// list above, and an own list (even an empty one) always wins, so a reader who unticks everything really serves nothing. `endpoints` is [{ key, calledById }] from the
// problem. `starting` is defaultServes' answer when the caller already has it (the page needs it for the cards too), so the walk is made once per edit, not twice.
export const toDesign = (doc, catalog, { endpoints = [], starting: given = null } = {}) => {
  const groupById = new Map(doc.groups.map((g) => [g.id, g]))
  const zones = zoneNames(doc.groups)
  const known = new Set(endpoints.map((e) => e.key))
  const starting = given || defaultServes(doc, catalog, endpoints)
  const parts = []
  const ids = new Set()
  for (const n of doc.nodes) {
    // a part the catalog does not know is not saved either (doc.js toSaveable), so it is not judged
    if (!catalog.byId.has(n.component)) continue
    ids.add(n.id)
    const block = catalog.blockOf(n.component)
    if (block === 'client') {
      parts.push(n.app ? { id: n.id, kind: 'client', caller: n.app } : { id: n.id, kind: 'client' })
      continue
    }
    const part = { id: n.id, kind: n.component }
    const zone = zoneOf(n, groupById, zones)
    if (zone) part.zone = zone
    const sizes = sizesOf(n, block, catalog)
    if (sizes) part.sizes = sizes
    if (CODE_BLOCKS.includes(block)) {
      const list = Array.isArray(n.serves) ? n.serves : starting.get(n.id) || []
      part.serves = known.size ? list.filter((k) => known.has(k)) : [...list]
    }
    parts.push(part)
  }
  const arrows = doc.edges.filter((e) => ids.has(e.from) && ids.has(e.to) && e.from !== e.to).map((e) => ({ from: e.from, to: e.to }))
  return { parts, arrows }
}
