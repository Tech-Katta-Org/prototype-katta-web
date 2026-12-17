// The Trace sub-tab's rules (FRONTEND.md 7.2): turns the trace the judge recorded for a visible test (src/judge/traces.js) into, for each step, the requests it caused, the path each
// took through the parts and every operation on the way. Pure functions, so the wording of each operation and the grouping are unit-tested without a browser.

// The correctness tests of a Run that have a trace, in the order of the result. Why read through `results`: only a visible, judged test is listed (a hidden row has no trace to show, JUDGE.md 7.2).
export const traceTests = (result) => {
  const traces = (result && result.traces) || {}
  return ((result && result.results) || []).filter((r) => !r.hidden && traces[r.id]).map((r) => ({ id: r.id, title: r.title, status: r.status, group: r.group || 'problem', trace: traces[r.id] }))
}

// "svc.fn" or "store.Table" -> the part (the file's stem) that comes first; a name with no dot is the part itself
export const stemOfTarget = (target) => (typeof target === 'string' ? target.split('.')[0] : '')

// How a table lookup found its rows, in the reader's words (core/stores.js `access`): by the key, by an index, by a unique field, or by looking at every row
const ACCESS = { key: 'by key', index: 'by index', unique: 'by unique field', scan: 'by scanning every row', write: '' }

// One operation as { kind, text, part }: `kind` names it for a mark and a class (so the type is never told by colour alone), `text` is the sentence, `part` the part it reached.
// Every op the engine traces is here; one that is not (a newer judge) is shown by its own name rather than hidden.
export const describeEvent = (ev) => {
  const part = stemOfTarget(ev.target)
  switch (ev.op) {
    case 'call':
      return { kind: 'call', text: `calls ${ev.target}`, part }
    case 'db_read':
      return { kind: 'read', text: `reads ${ev.target}${ev.access && ACCESS[ev.access] ? ` ${ACCESS[ev.access]}` : ''}${ev.dbOp ? ` (${ev.dbOp})` : ''}`, part }
    case 'db_write':
      return { kind: 'write', text: `writes ${ev.target}${ev.dbOp ? ` (${ev.dbOp})` : ''}`, part }
    case 'tx':
      return { kind: 'tx', text: `${ev.action || 'uses'} a transaction on ${ev.target}`, part: ev.target }
    case 'cache_get':
      return ev.hit ? { kind: 'hit', text: `cache hit in ${ev.target}`, part: ev.target } : { kind: 'miss', text: `cache miss in ${ev.target}`, part: ev.target }
    case 'cache_set':
      return { kind: 'cache-write', text: `fills cache ${ev.target}`, part: ev.target }
    case 'cache_delete':
      return { kind: 'cache-write', text: `removes from cache ${ev.target}`, part: ev.target }
    case 'publish':
      return { kind: 'publish', text: `publishes to ${ev.target}`, part: ev.target }
    case 'external':
      return { kind: 'external', text: `calls the outside service ${ev.target}`, part }
    default:
      return { kind: 'other', text: `${String(ev.op)}${ev.target ? ` ${ev.target}` : ''}`, part }
  }
}

// The marks of each kind. Why a letter-like mark and a word: the mark is for scanning, the sentence is for reading, and neither depends on colour.
export const MARKS = { call: '→', read: 'R', write: 'W', tx: 'T', hit: '✓', miss: '✗', 'cache-write': 'C', publish: '✉', external: '↗', other: '·' }

// The requests of one step: its trace events grouped by request (root), each with the function that was run, the parts it passed through in order (no part twice in a row) and its operations.
// `stepIdx` indexes trace.steps; a step with no requests (an expect, a check of a store) gives none. A part's name in `path` is the stem; the page maps it to a label.
export const requestsOf = (trace, stepIdx) => {
  const span = trace.steps[stepIdx] && trace.steps[stepIdx].roots
  if (!span) return []
  const [from, to] = span
  const byRoot = new Map()
  for (const ev of trace.events) {
    if (ev.root > from && ev.root <= to) {
      if (!byRoot.has(ev.root)) byRoot.set(ev.root, [])
      byRoot.get(ev.root).push(ev)
    }
  }
  const runs = new Map(trace.runs.map((r) => [r.root, r]))
  const out = []
  for (let root = from + 1; root <= to; root++) {
    const events = byRoot.get(root) || []
    const run = runs.get(root) || (events[0] ? { kind: 'call', part: events[0].part, fn: events[0].fn, ok: true } : null)
    if (!run) continue
    const ops = events.map(describeEvent)
    // Why each part once, in the order it was first reached: a request that reads the store three times still went to the store, and a repeated "A to B to A to B" says nothing more
    const path = [run.part]
    const visit = (p) => {
      if (p && !path.includes(p)) path.push(p)
    }
    // the part that acted and the part it reached: a callee's own operations name the callee as the actor, so the route runs from the entry through every part touched
    for (let i = 0; i < events.length; i++) {
      visit(events[i].part)
      visit(ops[i].part)
    }
    out.push({ root, kind: run.kind, part: run.part, fn: run.fn, ok: run.ok !== false, path, ops, events })
  }
  return out
}
