// Run's request traces for the Trace tab (FRONTEND.md 7.2). The judge core records, for every correctness test, what each function did (every call, store read and write, cache
// get and set, publish and outside call: core/world.js `trace`), but only to build the scale profiles; the result it returns carries none. Why this file watches the runner and
// does not change the core: Run and Submit are one judge (JUDGE.md 5), and a Submit must never carry a trace (it would show what a hidden input does), so the browser adds the trace
// to its own result in the worker and the server never does.

// Why a cap: a loop in the reader's code can record up to 50,000 events (core TRACE_LIMIT); the page only needs enough to read one request, and a result is copied between threads
export const MAX_EVENTS = 2000

// Why these ops only: id and clock calls and table opens say nothing about where a request went
const SKIPPED_OPS = new Set(['new_id', 'now', 'log', 'db_open'])

// Why these fields: the ones the Trace tab draws (the part and function that acted, what it did, to what, and what the access learned); nothing else of the engine's event leaks
const KEEP = ['root', 'part', 'fn', 'op', 'target', 'dbOp', 'access', 'hit', 'action', 'ret']

// A trace event reduced to the fields the page draws, or null for an op that is not worth a line
export const compactEvent = (ev) => {
  if (!ev || SKIPPED_OPS.has(ev.op)) return null
  const out = {}
  for (const k of KEEP) if (ev[k] !== undefined && ev[k] !== null) out[k] = ev[k]
  return out
}

// Why a short label per step: the Trace tab names each step without the judge file, which the result does not carry. One line, cut so a big argument cannot fill the panel.
export const stepLabel = (step) => {
  if (!step || typeof step !== 'object') return ''
  const cut = (s) => (s.length > 90 ? `${s.slice(0, 89)}…` : s)
  if (step.call !== undefined) return cut(`${step.call}(${(step.args || []).map((a) => JSON.stringify(a)).join(', ')})`)
  const kind = ['expect_query', 'deliver', 'advance', 'fault', 'expect_external', 'expect'].find((k) => step[k] !== undefined)
  if (!kind) return ''
  const v = step[kind]
  return cut(`${kind.replace('_', ' ')}${v === true || v === undefined ? '' : ` ${typeof v === 'string' ? v : JSON.stringify(v)}`}`)
}

// Watches ScenarioRunner.run so that, for each visible test, the trace and the engine's request numbers each step used are kept. Returns { take } which hands over what was seen
// and forgets it. Why the engine's root counter around each step: a step's requests (a call, a delivered message, an advance of the clock) are the roots numbered in between, and the
// trace events carry their root, so this is the only way to tell which events belong to which step without changing the core.
// `Runner` is a parameter so the unit test can pass a stand-in.
export const watchTraces = (Runner) => {
  let seen = {}
  const run = Runner.prototype.run
  Runner.prototype.run = async function watched(scenario) {
    const engine = this.engine
    const originals = this.handlers
    const spans = []
    // Why handlers are wrapped for this run only and put back: the runner is reused for the next test, which must start from the plain handlers
    this.handlers = Object.fromEntries(
      Object.entries(originals).map(([type, handler]) => [
        type,
        async (step, ctx) => {
          const from = engine.rootId
          try {
            return await handler(step, ctx)
          } finally {
            spans[(scenario.steps || []).indexOf(step)] = [from, engine.rootId]
          }
        },
      ]),
    )
    let result
    try {
      result = await run.call(this, scenario)
    } finally {
      this.handlers = originals
    }
    // Why not hidden ones: JUDGE.md 7.2, a hidden test shows its title and nothing else
    if (!scenario.hidden) {
      const events = []
      let over = 0
      for (const ev of result.trace || []) {
        const c = compactEvent(ev)
        if (!c) continue
        if (events.length < MAX_EVENTS) events.push(c)
        else over += 1
      }
      seen[scenario.id] = {
        steps: (scenario.steps || []).map((s, i) => ({ label: stepLabel(s), roots: spans[i] || null })),
        events,
        runs: (result.runs || []).map(({ root, kind, part, fn, ok }) => ({ root, kind, part, fn, ok })),
        dropped: over + (result.traceDropped || 0),
      }
    }
    return result
  }
  return {
    take: () => {
      const out = seen
      seen = {}
      return out
    },
  }
}
