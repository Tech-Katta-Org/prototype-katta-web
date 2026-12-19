// goals (K6): the problem's goals as a short checklist at the top of the Description, each ✓ met, ✗ not met (one plain reason and where to look) or ○ not
// checked yet. Why derived and not written per problem: every goal is already in the judge file (the functions, their latency targets, the peak, the stress
// and failure tests), and the page already knows how the design does against each (the live path checks, the latest Run or Submit), so one pure helper
// gives every judged problem its rail with no per-slug code. Pure: same inputs, same rows, so the rail is unit-tested without a browser.
import { nameTable, plainText } from './names.js'

export const MET = 'met'
export const UNMET = 'unmet'
export const UNCHECKED = 'unchecked'

// Why: a result with one of these verdicts passed every test it ran, so a goal it measured nothing for (a problem with no scale tests) still reads ✓
const PASSED = new Set(['Accepted', 'Design Accepted'])
// Why "Run to check": the only way to learn how a design does under load is to run it; the words say the next step, not just "unknown"
const RUN_TO_CHECK = 'Run to check'

// A function writes when its design profile writes or publishes (JUDGE.md 5.7 `hld`); else it reads. Why the profile: it is the judge's own account of what
// the function does to its stores, so "Reads" and "Writes" match what the scale test charges it for. A function with no profile is just a call.
const sideOf = (f) => {
  const h = f && f.hld
  if (!h || typeof h !== 'object') return 'Calls'
  return h.write || h.publish ? 'Writes' : 'Reads'
}

// The visible scale tests of the public judge file, by kind. Why both shapes: the API sends `tests.visible` (scale tests have no steps), and an older or raw
// file keeps its own `scale` array.
const scaleTestsOf = (judge) => {
  const list = judge && judge.tests && Array.isArray(judge.tests.visible) ? judge.tests.visible.filter((t) => !Array.isArray(t.steps)) : judge && Array.isArray(judge.scale) ? judge.scale : []
  return list.filter((t) => t && typeof t.kind === 'string')
}

// Why en-US grouping: the judge's own titles write "8,400 requests a second", so the rail's figures read the same way on every machine
const num = (n) => Math.round(n).toLocaleString('en-US')

// The result's scale tests of the given kinds that actually ran (a skipped one measured nothing)
const ranOf = (result, kinds) => ((result && result.scale && result.scale.tests) || []).filter((t) => kinds.includes(t.kind) && (t.status === 'passed' || t.status === 'failed'))

// The first named part of a failed result, or null. Why the result's `parts`: the judge names the part that broke there (scaleTests.js failure.parts)
const brokenPart = (result) => (result && Array.isArray(result.parts) && result.parts.length ? result.parts[0] : null)

// Goal 1: every function has a path, from the live path checks (pathCheck.js), so it updates as the reader draws with no Run
const pathGoal = (paths, name) => {
  const row = { id: 'paths', label: 'Every function has a path from its caller to what it needs', state: UNCHECKED, reason: '', part: null, toResult: false }
  // Why "Checking": the rows are empty only while the judge core loads (or for a design the core cannot read yet), never because the design is fine
  if (!paths || paths.length === 0) return { ...row, reason: 'Checking the canvas' }
  const bad = paths.filter((p) => !p.ok)
  if (bad.length === 0) return { ...row, state: MET }
  const first = bad[0]
  const more = bad.length > 1 ? ` (and ${bad.length - 1} more)` : ''
  return { ...row, state: UNMET, reason: `${first.name}: ${first.reason}${more}`, part: first.stopAt || null, partName: first.stopAt ? name(first.stopAt) : '' }
}

// Goal 2: one row per distinct latency target (side and ms), from the latest result's load tests' per-function figures
const latencyGoals = (judge, result) => {
  const groups = new Map()
  for (const f of judge.functions || []) {
    if (!Number.isFinite(f.latencyMs)) continue
    const side = sideOf(f)
    const key = `${side} ${f.latencyMs}`
    if (!groups.has(key)) groups.set(key, { side, ms: f.latencyMs, fns: [] })
    groups.get(key).fns.push(f.name)
  }
  const figures = ranOf(result, ['load']).flatMap((t) => (Array.isArray(t.functions) ? t.functions : []))
  return [...groups.values()].map((g) => {
    const row = { id: `latency-${g.side.toLowerCase()}-${g.ms}`, label: `${g.side} within ${num(g.ms)} ms`, detail: g.fns.join(', '), state: UNCHECKED, reason: result ? '' : RUN_TO_CHECK, part: null, toResult: false }
    if (!result) return row
    const mine = figures.filter((f) => g.fns.includes(f.name))
    if (mine.length === 0) return PASSED.has(result.verdict) ? { ...row, state: MET } : { ...row, reason: 'Not measured: the Run stopped before the load test', toResult: true }
    const over = mine.find((f) => !f.within)
    if (!over) return { ...row, state: MET }
    // Why the measured figure when there is one: "takes 840 ms" says how far off it is; a Submit (bands) or an overloaded part has only "over"
    const how = Number.isFinite(over.latencyMs) ? `takes ${num(over.latencyMs)} ms` : 'is over its target (a part is overloaded)'
    return { ...row, state: UNMET, reason: `${over.name} ${how}`, toResult: true, part: brokenPart(result) }
  })
}

// Goal 3: holds the stress test's headroom times the peak (or the peak itself where the problem has no stress test)
const scaleGoal = (judge, tests, result, say) => {
  const stress = tests.find((t) => t.kind === 'stress')
  const load = tests.find((t) => t.kind === 'load')
  if (!stress && !load) return null
  const peak = judge.traffic && Number.isFinite(judge.traffic.peakRps) ? judge.traffic.peakRps : null
  const times = stress && Number.isFinite(stress.minHeadroom) ? stress.minHeadroom : 1
  const label = times > 1
    ? `Holds ${times}x the peak${peak ? `: ${num(times * peak)} requests a second` : ''}`
    : `Holds the peak${peak ? `: ${num(peak)} requests a second` : ''}`
  const row = { id: 'scale', label, state: UNCHECKED, reason: result ? '' : RUN_TO_CHECK, part: null, toResult: false }
  if (!result) return row
  if (result.verdict === "Doesn't Scale") {
    const part = brokenPart(result)
    return { ...row, state: UNMET, reason: say(result.message) || 'a part breaks under the load', part, toResult: !part }
  }
  const ran = ranOf(result, ['stress', 'load'])
  if (ran.some((t) => t.status === 'failed')) {
    const t = ran.find((x) => x.status === 'failed')
    return { ...row, state: UNMET, reason: say(t.message) || 'a part breaks under the load', toResult: true }
  }
  const s = ran.find((t) => t.kind === 'stress')
  if (s || (!stress && ran.length)) return { ...row, state: MET, detail: s && Number.isFinite(s.headroom) ? `holds ${s.headroom}x` : '' }
  return PASSED.has(result.verdict) ? { ...row, state: MET } : { ...row, reason: 'Not measured: the Run stopped before the stress test', toResult: true }
}

// Goal 4: keeps working when one part fails, only for a problem whose judge has a failure or chaos test
const faultGoal = (tests, result, say) => {
  if (!tests.some((t) => t.kind === 'failure' || t.kind === 'chaos')) return null
  const row = { id: 'fault', label: 'Keeps working when one part fails', state: UNCHECKED, reason: result ? '' : RUN_TO_CHECK, part: null, toResult: false }
  if (!result) return row
  if (result.verdict === 'Not Fault Tolerant') {
    const part = brokenPart(result)
    return { ...row, state: UNMET, reason: say(result.message) || 'the design stops when a part fails', part, toResult: !part }
  }
  const ran = ranOf(result, ['failure', 'chaos'])
  if (ran.length && ran.every((t) => t.status === 'passed')) return { ...row, state: MET }
  return PASSED.has(result.verdict) ? { ...row, state: MET } : { ...row, reason: 'Not measured: the Run stopped before the failure test', toResult: true }
}

// The rail's rows, in the order a reader meets the goals: paths, latency, load, faults. `judge` is the public judge file, `paths` the live path rows
// (functionPaths), `result` the latest Run or Submit result for the design on the canvas (null after an edit), `names` id -> the reader's name for a part
// (names.js partNames) and `roles` the judge's caller id -> title. Each row: { id, label, detail?, state, reason, part (an id to select) , toResult }.
export const goalsOf = ({ judge, paths = [], result = null, names = null, roles = null }) => {
  if (!judge || !Array.isArray(judge.functions) || judge.functions.length === 0) return []
  const name = (id) => (names && names.get(id)) || id
  const table = nameTable(names, roles)
  // Why the judge's sentences in the reader's names: "get_top: n4 is 840 % busy" becomes "get_top: Cache is 840 % busy", the name they see on the canvas
  const say = (text) => plainText(text, table)
  const tests = scaleTestsOf(judge)
  const rows = [pathGoal(paths, name), ...latencyGoals(judge, result), scaleGoal(judge, tests, result, say), faultGoal(tests, result, say)]
  return rows.filter(Boolean).map((r) => (r.part && !r.partName ? { ...r, partName: name(r.part) } : r))
}
