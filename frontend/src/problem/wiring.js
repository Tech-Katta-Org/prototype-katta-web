// wiring: checks a file's calls to other parts against the canvas's arrows, the way the judge does (JUDGE.md 5.2, port of
// judge/core/parts.js makeAllow), so the editor can warn before a run. The arrows decide who may call whom: call, db, cache,
// publish and external need an arrow from this part to the target (directly or through proxy parts only); @on needs an arrow
// from the topic to this part. A warning, never an error: the judge has the last word, and a design may be mid-edit.
import { stemOf } from './files.js'

// parts a request passes through without being a stop of its own (JUDGE.md 5.2: "through proxies only")
const PROXY_ROLES = new Set(['proxy'])
// the kind of file each call must name
// (for on, the name in the call is the topic being listened to, and this part is the service that listens)
const WANT = { call: 'service', db: 'schema', cache: 'cache', publish: 'topic', on: 'topic' }
const KIND_WORD = { service: 'service', schema: 'schema (database)', cache: 'cache', topic: 'topic (queue or stream)' }

// Reads the canvas once: nodes by id, the parts running each file name, outside-service parts, and arrows.
export const buildLayout = (doc, catalog) => {
  const nodes = new Map()
  const byStem = new Map()
  const sinks = []
  const out = new Map()
  for (const n of doc.nodes) {
    const kind = catalog.fileKind(n.component)
    const node = { id: n.id, label: n.label || null, role: catalog.roleOf(n.component), kind, stem: kind && typeof n.file === 'string' ? stemOf(n.file) : null }
    nodes.set(n.id, node)
    if (node.stem) {
      if (!byStem.has(node.stem)) byStem.set(node.stem, [])
      byStem.get(node.stem).push(node)
    }
    if (node.role === 'sink') sinks.push(node)
  }
  for (const e of doc.edges) {
    if (!out.has(e.from)) out.set(e.from, [])
    out.get(e.from).push(e.to)
  }
  return { nodes, byStem, sinks, out }
}

// the parts reached from one part by following arrows, passing through proxy parts only; a reached part counts whether or not it
// passes the request on
export const reach = (layout, startId) => {
  const seen = new Set()
  const walked = new Set([startId])
  const queue = [startId]
  while (queue.length) {
    for (const to of layout.out.get(queue.pop()) || []) {
      seen.add(to)
      const n = layout.nodes.get(to)
      if (n && PROXY_ROLES.has(n.role) && !walked.has(to)) {
        walked.add(to)
        queue.push(to)
      }
    }
  }
  return seen
}

// Problems with the calls of one file: [{ line, col, end, message }]. `path` is the file, `calls` come from python-check's
// sdkCalls, `externals` is the judge's list of outside services (names). Empty when the file is not on any part yet (nothing to
// compare it with, and the card already says the part has no file).
export const wiringProblems = ({ path, calls, layout, externals }) => {
  const mine = layout.byStem.get(stemOf(path))
  if (!mine || mine.length === 0) return []
  const reaches = mine.map((m) => reach(layout, m.id))
  const problems = []
  for (const c of calls) {
    const at = { line: c.line, col: c.col, end: c.end }
    if (c.op === 'external') {
      if (!externals.has(c.name)) problems.push({ ...at, message: `"${c.name}" is not an outside service of this problem.` })
      else if (layout.sinks.length === 0) problems.push({ ...at, message: 'Add an external service part to the canvas to call it.' })
      else if (!layout.sinks.some((s) => reaches.some((r) => r.has(s.id)))) problems.push({ ...at, message: 'Draw an arrow from this part to the external service.' })
      continue
    }
    const targets = layout.byStem.get(c.name)
    const want = WANT[c.op]
    // a service calling its own functions needs no arrow: it is the same file
    if (c.op === 'call' && c.name === stemOf(path)) continue
    if (!targets || targets.length === 0) {
      problems.push({ ...at, message: `No part on the canvas has the file ${c.name}.py.` })
      continue
    }
    if (targets[0].kind !== want) {
      problems.push({ ...at, message: `${c.name}.py is not a ${KIND_WORD[want]} file.` })
      continue
    }
    if (c.op === 'on') {
      // the topic is the source of the arrow: it must reach one of the parts running this file
      if (mine[0].kind !== 'service') continue
      const ok = targets.some((t) => {
        const r = reach(layout, t.id)
        return mine.some((m) => r.has(m.id))
      })
      if (!ok) problems.push({ ...at, message: `Draw an arrow from ${c.name} to this part so it can listen.` })
      continue
    }
    const ids = new Set(targets.map((t) => t.id))
    if (!reaches.some((r) => [...r].some((id) => ids.has(id)))) {
      problems.push({ ...at, message: `Draw an arrow from this part to ${c.name}.` })
    }
  }
  return problems
}
