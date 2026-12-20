// lld: the pure rules of the second screen of the problem page (FRONTEND.md 6.4): which problems have it, which files the reader's design needs, which server gets which
// endpoint, the text a new file starts from (every endpoint ready and empty, as on LeetCode) and what the file list says about each endpoint. No React and no fetch,
// so every rule is a test. Reader code is never overwritten or deleted: a file the reader edited only ever gets an offer ("Add it here").
import { attachFile, helpersIn, isHelper, folderOf, partsWithFiles, stemOf, suggestPath, templateFor, usageByPath } from './files.js'
import { functionsOf } from './python-check.js'

// ---- which problems have it ----

// LLD is offered only when every function of the judge file is an HTTP endpoint (`http: { method, path, status, errors }`). Why all of them: a mix would leave
// some functions with no way to be written on this screen, so such a problem keeps the one screen it has.
export const hasLld = (judge) => {
  const fns = judge && Array.isArray(judge.functions) ? judge.functions : []
  return fns.length > 0 && fns.every((f) => f && f.http && typeof f.http.method === 'string' && typeof f.http.path === 'string')
}

// The endpoints of the judge file, in its order: { name, client, params, returns, method, path, status, errors, share, latencyMs }
export const endpointsOf = (judge) =>
  (judge && Array.isArray(judge.functions) ? judge.functions : [])
    .filter((f) => f && f.http)
    .map((f) => ({
      name: f.name,
      client: f.client,
      params: Array.isArray(f.params) ? f.params : [],
      returns: f.returns || null,
      method: String(f.http.method).toUpperCase(),
      path: f.http.path,
      status: Number.isFinite(f.http.status) ? f.http.status : 200,
      errors: Array.isArray(f.http.errors) ? f.http.errors : [],
      share: f.share,
      latencyMs: f.latencyMs,
      hld: f.hld,
      hitRatio: f.hitRatio,
    }))

// "POST /links": how an endpoint is named for the reader
export const routeText = (ep) => `${ep.method} ${ep.path}`

// ---- which server gets which endpoint ----
// A port of backend/judge/core/hld.js (prototype-katta-api, hldProfiles: "the part that serves the function"), so the file an endpoint lands in is the server
// the HLD judge pictured serving it. Why a port and not the core itself: the core needs the components lookup and loads lazily (judge-static.js), and this
// runs on a button press with the catalog at hand; test/unit/lld.test.mjs runs both on one design and fails if they ever disagree.

// the roles a call passes through on its way from a client to its server, and a server's data calls on their way to a store (hld.js FRONT and PASS)
const FRONT = new Set(['proxy', 'edge-cache'])
const PASS = new Set(['proxy'])
// what a function does per call when its judge file has no `hld` profile (hld.js DEFAULT_READ and DEFAULT_WRITE)
const DEFAULT_READ = { cget: 1, read: 1, cset: 1 }
const DEFAULT_WRITE = { write: 1 }
const num = (v) => (typeof v === 'number' && v > 0 ? v : 0)

// The canvas as the walk needs it: parts by id with role, file kind and order, and the arrows out of each part
const layoutOf = (doc, catalog) => {
  const nodes = new Map()
  doc.nodes.forEach((n, order) => {
    const kind = catalog.fileKind(n.component)
    nodes.set(n.id, { id: n.id, app: typeof n.app === 'string' ? n.app : null, role: catalog.roleOf(n.component), block: catalog.blockOf(n.component), kind, file: typeof n.file === 'string' ? n.file : null, order })
  })
  const out = new Map()
  for (const e of doc.edges) {
    if (!out.has(e.from)) out.set(e.from, [])
    out.get(e.from).push(e.to)
  }
  return { nodes, out }
}

// The parts reachable from some parts through the given roles (hld.js reachFrom): a reached part counts whether or not it passes the call on
const reachFrom = (layout, startIds, pass) => {
  const seen = new Set()
  const walked = new Set(startIds)
  const queue = [...startIds]
  while (queue.length) {
    for (const to of layout.out.get(queue.pop()) || []) {
      seen.add(to)
      const n = layout.nodes.get(to)
      if (n && pass.has(n.role) && !walked.has(to)) {
        walked.add(to)
        queue.push(to)
      }
    }
  }
  return [...seen].map((id) => layout.nodes.get(id)).filter(Boolean)
}

// The group of parts that run one file (a service file shared by two servers is one group), by file name
const groupsOf = (layout) => {
  const groups = new Map()
  for (const n of layout.nodes.values()) {
    if (!n.file || n.kind !== 'service') continue
    if (!groups.has(n.file)) groups.set(n.file, [])
    groups.get(n.file).push(n)
  }
  return groups
}

// How many of the kinds of work a profile needs a server reaches (a database, a cache, a queue, an outside service): hld.js fitOf
const fitOf = (layout, group, profile) => {
  const near = reachFrom(layout, group.map((n) => n.id), PASS)
  const has = (test) => near.some(test)
  let fit = 0
  if ((num(profile.read) || num(profile.write)) && has((n) => n.role === 'store')) fit++
  if (num(profile.cget) && has((n) => n.role === 'cache')) fit++
  if (num(profile.publish) && has((n) => n.kind === 'topic')) fit++
  if (num(profile.external) && has((n) => n.role === 'sink')) fit++
  return fit
}

// Which file serves each endpoint, from the canvas whose server parts already have files. Returns { served: Map(name -> file), unreached: [name] }.
// An endpoint is unreached when its caller is not on the canvas or no server is reachable from it (the design says nothing yet about who serves it).
// The order: servers the caller reaches through load balancers, gateways and CDNs; the best fit for what the function needs; then a server this caller
// already uses; then one not used yet; then canvas order (hld.js hldProfiles).
export const serverFor = (doc, catalog, judge) => {
  const layout = layoutOf(doc, catalog)
  const groups = groupsOf(layout)
  const taken = new Map()
  const servedFor = new Map()
  const served = new Map()
  const unreached = []
  for (const ep of endpointsOf(judge)) {
    const clients = [...layout.nodes.values()].filter((n) => n.block === 'client' && n.app === ep.client)
    const profile = ep.hld || (ep.hitRatio !== undefined ? DEFAULT_READ : DEFAULT_WRITE)
    const reached = reachFrom(layout, clients.map((c) => c.id), FRONT).filter((n) => n.role === 'compute' && n.kind === 'service' && n.file).sort((a, b) => a.order - b.order)
    const candidates = [...new Set(reached.map((n) => n.file))]
    if (!clients.length || !candidates.length) {
      unreached.push(ep.name)
      continue
    }
    const mine = servedFor.get(ep.client) || new Set()
    const scored = candidates.map((file, i) => ({ file, i, fit: fitOf(layout, groups.get(file), profile), same: mine.has(file) ? 1 : 0, used: taken.get(file) || 0 }))
    scored.sort((a, b) => b.fit - a.fit || b.same - a.same || a.used - b.used || a.i - b.i)
    const pick = scored[0].file
    taken.set(pick, (taken.get(pick) || 0) + 1)
    servedFor.set(ep.client, mine.add(pick))
    served.set(ep.name, pick)
  }
  return { served, unreached }
}

// The topics a server group listens to: the topic parts that reach one of its parts through proxies (wiring.js: @on needs an arrow from the topic)
const topicsOf = (layout, group) => {
  const ids = new Set(group.map((n) => n.id))
  const stems = []
  for (const t of layout.nodes.values()) {
    if (t.kind !== 'topic' || !t.file) continue
    const near = reachFrom(layout, [t.id], PASS)
    if (near.some((n) => ids.has(n.id)) && !stems.includes(stemOf(t.file))) stems.push(stemOf(t.file))
  }
  return stems
}

// ---- the text of a file ----

const typeLines = (ep, judge) => {
  const fields = ep.returns && judge && judge.types ? judge.types[ep.returns] : null
  if (!fields || typeof fields !== 'object') return []
  return Object.entries(fields).map(([k, v]) => `  ${k}: ${typeof v === 'string' ? v : JSON.stringify(v)}`)
}

// One endpoint ready and empty: the decorator, the signature and a docstring that says what comes in and what goes out; nothing else in the body
const endpointText = (ep, judge) => {
  const doc = [`${ep.method} ${ep.path}`, '', `Response ${ep.status}: ${ep.returns || 'no body'}`, ...typeLines(ep, judge)]
  if (ep.errors.length) doc.push('', 'Errors:', ...ep.errors.map((e) => `  ${e.status} ${e.code}`))
  // a blank line stays empty, so no line of the docstring ends in spaces
  const body = doc.map((l, i) => (i === 0 ? `    """${l}` : l ? `    ${l}` : ''))
  return [`@app.${ep.method.toLowerCase()}(${JSON.stringify(ep.path)})`, `def ${ep.name}(${ep.params.join(', ')}):`, ...body, '    """'].join('\n')
}

// A worker's empty handler for one topic it receives from
const handlerText = (stem) => [`@on(${JSON.stringify(stem)})`, `def on_${stem}(msg):`, `    """A message from ${stem} arrives here."""`].join('\n')

const FALLBACK = {
  cache: 'from katta import Cache\n\ncache = Cache(ttl_seconds=300, eviction="lru", max_items=100_000)\n',
  topic: 'from katta import Topic\n\ntopic = Topic(delivery="at_least_once")\n',
  schedule: 'from katta import Every\n\nschedule = Every(minutes=5, call=("service", "function"))\n',
}
// A store: the import and a short comment that shows how a table is declared. The reader writes the tables.
const SCHEMA = [
  'from katta import Table, key, index, unique',
  '',
  '# Declare your tables here. A table is a class with one key() field, for example:',
  '#',
  '# class Orders(Table):',
  '#     id: str = key()',
  '#     customer_id: str = index()',
  '#     total: float',
  '',
].join('\n')

// The text of a service file from the endpoints it serves and the topics it listens to; the judge's service template when it has neither
const serviceText = (eps, topics, judge) => {
  if (!eps.length && !topics.length) return templateFor('service', judge) || 'from katta import call, db, cache, publish, external, on, new_id, now, UserError\n'
  const names = []
  if (eps.length) names.push('app')
  if (eps.some((e) => e.errors.length)) names.push('HTTPException')
  if (topics.length) names.push('on')
  return `from katta import ${names.join(', ')}\n\n\n${[...eps.map((e) => endpointText(e, judge)), ...topics.map(handlerText)].join('\n\n\n')}\n`
}

// The first text of a file of any kind (service: see serviceText)
const otherText = (kind, judge) => (kind === 'schema' ? SCHEMA : templateFor(kind, judge) || FALLBACK[kind] || '')

// ---- what is in the files ----

// Whether `ep` is defined in `text`, found by its route or by its contract name: { name, line, written } of the function, or null
const findIn = (text, ep) => functionsOf(text).find((f) => f.routes.some((r) => r.method === ep.method && r.path === ep.path) || f.name === ep.name) || null

// Where an endpoint already is, in any file (a used one or not): { path, line, written } or null. Why every file: an endpoint is never added a second time.
// With `doc`, a helper of a part's folder is passed over: endpoints are written in the first file only (JUDGE.md 3.4), so a route typed into a helper
// is not "written" and the endpoint still waits for its place.
export const locate = (files, ep, doc = null) => {
  for (const [path, text] of Object.entries((files && files.files) || {}).sort(([a], [b]) => (a < b ? -1 : 1))) {
    if (doc && isHelper(doc, path)) continue
    const f = findIn(text, ep)
    if (f) return { path, line: f.line, written: f.written }
  }
  return null
}

// Whether the reader has not touched this service file: it is empty, the plain template, or exactly what this page would write from the endpoints and handlers
// it holds. Why compared with the text we would write: a file the reader changed by a character is theirs, and nothing is added to it without asking.
const untouchedService = (text, eps, judge) => {
  const fns = functionsOf(text)
  const have = eps.filter((e) => fns.some((f) => f.routes.some((r) => r.method === e.method && r.path === e.path) || f.name === e.name))
  const topics = fns.flatMap((f) => (/^on_/.test(f.name) ? [f.name.slice(3)] : []))
  const flat = (s) => s.replace(/\r\n?/g, '\n').trim()
  return flat(text) === '' || flat(text) === flat(templateFor('service', judge)) || flat(text) === flat(serviceText(have, topics, judge))
}

// ---- the plan ----

// What Go for LLD does to the design and the files: { doc, files, created: [paths], offers: [{ path, endpoints }], unreached: [names] }.
//  - every part that takes code gets a file (a part that has one keeps it, parts sharing a file stay so);
//  - every endpoint no file holds goes into its server's file when the reader has not edited that file, else it is an offer ("Add it here");
//  - nothing the reader wrote is touched. The same doc and files come back when nothing changes, so no needless save follows.
export const planFiles = (doc, catalog, judge, files) => {
  const eps = endpointsOf(judge)
  let nextDoc = doc
  let nextFiles = files
  const created = []
  const taken = new Set([...Object.keys(files.files), ...doc.nodes.map((n) => n.file).filter((f) => typeof f === 'string')])
  for (const p of partsWithFiles(doc, catalog)) {
    if (p.path) continue
    const comp = catalog.byId.get(p.node.component)
    // a part that gets a file now gets a folder (JUDGE.md 3.4); a part that already has a flat file keeps it as it is
    const name = suggestPath(p.node.label || (comp && comp.title), taken, p.kind)
    const r = attachFile(nextDoc, catalog, nextFiles, p.node.id, name, otherText(p.kind, judge))
    // a refused file (too many files) leaves the part without one; the list then shows it as having none
    if (r.error) continue
    taken.add(name)
    created.push(name)
    nextDoc = r.doc
    nextFiles = r.files
  }
  const layout = layoutOf(nextDoc, catalog)
  const groups = groupsOf(layout)
  const { served, unreached } = serverFor(nextDoc, catalog, judge)
  const offers = []
  const texts = { ...nextFiles.files }
  for (const [path, group] of groups) {
    const mine = eps.filter((e) => served.get(e.name) === path)
    const pending = mine.filter((e) => !locate({ files: texts }, e, nextDoc))
    const topics = topicsOf(layout, group)
    const text = Object.hasOwn(texts, path) ? texts[path] : ''
    const known = eps.filter((e) => findIn(text, e))
    const fns = functionsOf(text)
    const newTopics = topics.filter((t) => !fns.some((f) => f.name === `on_${t}`))
    if (!pending.length && !newTopics.length) continue
    if (untouchedService(text, eps, judge)) {
      const have = fns.filter((f) => /^on_/.test(f.name)).map((f) => f.name.slice(3))
      // the file is the page's own: written again from every endpoint and handler it holds or is due
      texts[path] = serviceText(eps.filter((e) => known.includes(e) || pending.includes(e)), [...new Set([...have, ...topics])], judge)
    } else if (pending.length) offers.push({ path, endpoints: pending })
  }
  // the new files of the other kinds already hold their template (attachFile); only a changed service text is a change
  if (Object.keys(texts).some((p) => texts[p] !== nextFiles.files[p])) nextFiles = { ...nextFiles, files: texts }
  return { doc: nextDoc, files: nextFiles, created, offers, unreached }
}

// "Add it here": the endpoints go at the end of the file, with the import they need. Why at the end: the reader's own code above them is not moved.
export const addEndpoints = (files, path, endpoints, judge) => {
  const text = (files.files[path] || '').replace(/\s+$/, '')
  const names = []
  if (!/\bapp\b/.test(text.split('\n').filter((l) => /^from katta import/.test(l)).join(' '))) names.push('app')
  if (endpoints.some((e) => e.errors.length) && !/\bHTTPException\b/.test(text.split('\n').filter((l) => /^from katta import/.test(l)).join(' '))) names.push('HTTPException')
  const head = names.length ? `from katta import ${names.join(', ')}\n` : ''
  const body = endpoints.map((e) => endpointText(e, judge)).join('\n\n\n')
  return { ...files, files: { ...files.files, [path]: `${head}${text ? `${text}\n\n\n` : ''}${body}\n` } }
}

// ---- what the file list says ----

// The state of every endpoint and file for the list: { files, noCode, endpoints, unused }.
//  files: one row per file a part names, in canvas order: { path, kind, parts (nodes), endpoints: [row], helpers: [paths in its folder] }
//  endpoints: one row per endpoint { ep, path (the file it is in, or the one it would go to), line, written, present, unreached }
//  noCode: the parts with no file kind; unused: files no part names (their code is kept and can be opened)
export const lldView = (doc, catalog, judge, files) => {
  const { served, unreached } = serverFor(doc, catalog, judge)
  const usedPaths = usageByPath(doc, catalog)
  const rows = endpointsOf(judge).map((ep) => {
    const at = locate(files, ep, doc)
    // Why written needs a file a part runs: the judge reads the files of parts, so code left in an unused file does not answer the endpoint
    if (at) return { ep, path: at.path, line: at.line, written: at.written && usedPaths.has(at.path), present: true, unreached: false }
    const target = served.get(ep.name) || null
    return { ep, path: target, line: 0, written: false, present: false, unreached: !target && unreached.includes(ep.name) }
  })
  const used = usedPaths
  const seen = new Set()
  const list = []
  for (const p of partsWithFiles(doc, catalog)) {
    if (!p.path || seen.has(p.path)) continue
    seen.add(p.path)
    // the other files of the part's folder, which the part's code imports (`from .codes import x`)
    const dir = folderOf(p.path)
    list.push({ path: p.path, kind: p.kind, parts: used.get(p.path).map((u) => u.node), endpoints: rows.filter((r) => r.path === p.path), helpers: dir ? helpersIn(doc, files, dir) : [] })
  }
  const noCode = doc.nodes.filter((n) => !catalog.fileKind(n.component))
  // a helper belongs to the part that owns its folder, so only files of no part and no used folder are unused
  const unused = Object.keys((files && files.files) || {}).filter((p) => !used.has(p) && !isHelper(doc, p)).sort()
  return { files: list, noCode, endpoints: rows, unused }
}

// The file the code screen opens when none is open: the first server file that holds an endpoint, else the first server file, else the first file of any part.
// Why one rule: Go for LLD and a code screen reopened from a saved choice must land on the same file, and "No file open" is the worst first sight of the screen
// (first-user test, pain 3).
export const firstFileToOpen = (view) => {
  const list = view && Array.isArray(view.files) ? view.files : []
  return (list.find((f) => f.endpoints.length > 0) || list.find((f) => f.kind === 'service') || list[0] || {}).path || null
}

// The endpoints a Submit for LLD would leave empty, in the judge's order: not in any file, or in one with no body written
export const notWritten = (doc, catalog, judge, files) => lldView(doc, catalog, judge, files).endpoints.filter((r) => !r.written).map((r) => r.ep)

// ---- the open screen, per problem on this device ----

export const screenKey = (slug) => `tk-screen:${slug}`
export const readScreen = (storage, slug) => {
  try {
    return storage.getItem(screenKey(slug)) === 'lld' ? 'lld' : 'hld'
  } catch {
    return 'hld'
  }
}
export const writeScreen = (storage, slug, screen) => {
  try {
    if (screen === 'lld') storage.setItem(screenKey(slug), 'lld')
    else storage.removeItem(screenKey(slug))
    return true
  } catch {
    return false
  }
}
