// pathCheck (K5): for each function of the contract, whether the canvas carries it, by the judge core's own design-only rules (JUDGE.md 5.7, hld.js), and
// the route it takes as names ("Customer app → Load balancer → Server → SQL database"). Why the core is passed in and not imported: the page loads the
// vendored copy lazily (src/judge/vendor/judge-static.js) and the tests pass the API checkout's own, so both run the very rules Run uses and this file adds
// only the route and the plain words. Pure: same canvas in, same rows out.

// the roles a request passes on its way from a client to its server, and a server's calls on their way to a store (hld.js FRONT and PASS). Why repeated:
// hld.js does not export them; they only decide which arrows a route is drawn along, never whether the row is ✓ or ✗ (the core decides that).
const FRONT = new Set(['proxy', 'edge-cache'])
const PASS = new Set(['proxy'])
// which kinds of work come first in a route's branches: what a reader expects to read left to right (cache before the database it fronts)
const TARGET_ORDER = { cget: 0, read: 1, write: 1, publish: 2, external: 3 }

// The shortest walk from any of `starts` to a part `goal` accepts, passing through parts of the `pass` roles only (a route is drawn the way the judge
// walks). Returns the ids from start to goal, or null. Why breadth first: the shortest route is the one a reader drew on purpose.
const walk = (layout, starts, pass, goal) => {
  const parent = new Map(starts.map((id) => [id, null]))
  const queue = [...starts]
  while (queue.length) {
    const at = queue.shift()
    for (const to of layout.out.get(at) || []) {
      if (parent.has(to)) continue
      parent.set(to, at)
      const n = layout.nodes.get(to)
      if (!n) continue
      if (goal(n)) {
        const ids = [to]
        for (let p = at; p !== null; p = parent.get(p)) ids.unshift(p)
        return ids
      }
      if (pass.has(n.role)) queue.push(to)
    }
  }
  return null
}

// The parts a function's work lands on beyond its server, from its profile as the core laid it (raw.events), each once, in reading order
const targetsOf = (raw) => {
  const seen = new Map()
  for (const e of raw.events.values()) if (!seen.has(e.target) || TARGET_ORDER[e.t] < seen.get(e.target)) seen.set(e.target, TARGET_ORDER[e.t] ?? 9)
  return [...seen].sort((a, b) => a[1] - b[1]).map(([stem]) => stem)
}

// The topics a function publishes to (stems), so a queue's reader and its problems count as that function's
const publishesTo = (raw) => new Set([...raw.events.values()].filter((e) => e.t === 'publish').map((e) => e.target))

// The plain reason for one core problem, in the reader's names. Why our own words: the core's messages are written for a verdict ("draw an arrow from n1
// (through the load balancer or gateway) to ..."), and a table cell has room for one short clause; an unknown code falls back to the core's own text.
const reasonOf = (p, name, clientTitle) => {
  const who = p.part ? name(p.part) : ''
  switch (p.code) {
    case 'hld_no_client': return `add the ${clientTitle} to the canvas`
    case 'hld_no_server': return `no arrow from ${who} to a server`
    case 'hld_no_store': return `${who} has no arrow to a database`
    case 'hld_no_topic': return `${who} has no arrow to a queue`
    case 'hld_no_external': return `${who} has no arrow to an outside service`
    case 'hld_no_consumer': return `nothing reads ${who}: draw an arrow from it to a worker`
    default: return String(p.message || 'the design cannot carry it')
  }
}

// One row per contract function: { name, ok, reason, stopAt, route (names text), ids (parts on the route), edges ("from>to" keys on the route) }.
// `core` is { buildLayout, hldCanvas, hldProfiles } (the judge core's), `canvas` the saveable document, `names` id -> the reader's name for that part
// (names.js partNames), `clientTitles` the judge file's caller id -> title.
export const functionPaths = ({ judge, canvas, lookup, core, names, clientTitles }) => {
  const fns = judge && Array.isArray(judge.functions) ? judge.functions : []
  if (!fns.length || !canvas || !lookup || !core) return []
  const c = core.hldCanvas(canvas, lookup)
  const layout = core.buildLayout(c, lookup)
  const { raws, problems } = core.hldProfiles({ judge, layout })
  const name = (id) => (names && names.get(id)) || id
  const titles = clientTitles || new Map()
  // a problem whose message starts with a function's name is that function's (hld.js labels them with f.name); the rest are a queue reader's
  const own = (f) => problems.filter((p) => typeof p.message === 'string' && p.message.startsWith(`${f.name} `))
  const fnNames = fns.map((f) => `${f.name} `)
  const readerProblems = problems.filter((p) => typeof p.message !== 'string' || !fnNames.some((n) => p.message.startsWith(n)))
  // the topic stems a reader problem is about: the topic itself (no reader), or every topic with an arrow into the reader that failed
  const topicsOfProblem = (p) => {
    const n = layout.nodes.get(p.part)
    if (!n) return null
    if (n.kind === 'topic') return new Set([n.stem])
    return new Set([...layout.nodes.values()].filter((t) => t.kind === 'topic' && (layout.out.get(t.id) || []).includes(p.part)).map((t) => t.stem))
  }
  return fns.map((f) => {
    const row = { name: f.name, ok: false, reason: '', stopAt: null, route: '', ids: [], edges: [] }
    const raw = raws.get(f.name)
    const pub = raw ? publishesTo(raw) : new Set()
    const mine = [...own(f), ...(pub.size ? readerProblems.filter((p) => { const t = topicsOfProblem(p); return !t || [...t].some((s) => pub.has(s)) }) : [])]
    const clients = layout.clients.filter((n) => n.app === f.client).map((n) => n.id)
    const chain = raw ? walk(layout, clients, FRONT, (n) => n.stem === raw.part && n.role === 'compute') : null
    const branches = []
    if (raw && chain) {
      const server = chain[chain.length - 1]
      for (const stem of targetsOf(raw)) {
        // the outside service is the core's SINK, not a stem: any outside service part the server reaches
        const leg = walk(layout, [server], PASS, (n) => (layout.byStem.has(stem) ? n.stem === stem : n.role === 'sink'))
        if (!leg) continue
        const ids = leg.slice(1)
        // a queue's route goes on to the worker that reads it, and to what that worker writes
        const last = layout.nodes.get(ids[ids.length - 1])
        if (last && last.kind === 'topic') {
          const reader = (layout.out.get(last.id) || []).map((id) => layout.nodes.get(id)).find((n) => n && n.role === 'compute' && n.stem)
          if (reader) {
            ids.push(reader.id)
            const tail = raws.get(`handler:${reader.stem}.handle`)
            const after = tail ? targetsOf(tail).map((s) => walk(layout, [reader.id], PASS, (n) => (layout.byStem.has(s) ? n.stem === s : n.role === 'sink'))).filter(Boolean) : []
            branches.push({ ids, after: after.map((l) => l.slice(1)) })
            continue
          }
        }
        branches.push({ ids, after: [] })
      }
    }
    const idSet = new Set(chain || [])
    const edges = new Set()
    const link = (from, list) => {
      let prev = from
      for (const id of list) {
        idSet.add(id)
        edges.add(`${prev}>${id}`)
        prev = id
      }
      return prev
    }
    if (chain) for (let i = 1; i < chain.length; i++) edges.add(`${chain[i - 1]}>${chain[i]}`)
    const server = chain ? chain[chain.length - 1] : null
    const text = (list) => list.map(name).join(' → ')
    const branchText = branches.map((b) => {
      const end = link(server, b.ids)
      for (const a of b.after) link(end, a)
      // Why brackets around two or more: "Worker → SQL database, Push service" would read as if the push service were the server's next branch
      const tail = b.after.length === 1 ? ` → ${text(b.after[0])}` : b.after.length > 1 ? ` → (${b.after.map(text).join(', ')})` : ''
      return text(b.ids) + tail
    })
    row.route = chain ? text(chain) + (branchText.length ? ` → ${branchText.join(', ')}` : '') : ''
    row.ids = [...idSet]
    row.edges = [...edges]
    if (mine.length === 0 && raw && chain) {
      row.ok = true
      return row
    }
    const first = mine[0] || { code: 'hld_no_server', part: clients[0] || null }
    row.reason = reasonOf(first, name, titles.get(f.client) || f.client)
    row.stopAt = first.part && layout.nodes.has(first.part) ? first.part : null
    return row
  })
}

// Calls `fn` once things have been quiet for `ms`, with the last arguments. Why: the check runs on every canvas edit, and a drag is dozens of edits a
// second; waiting 150 ms after the last one keeps drawing smooth and the table still feels live.
export const debounce = (fn, ms) => {
  let t = null
  const run = (...args) => {
    clearTimeout(t)
    t = setTimeout(() => fn(...args), ms)
  }
  run.cancel = () => clearTimeout(t)
  return run
}
