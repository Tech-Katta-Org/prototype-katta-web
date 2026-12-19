// tryEndpoint: the pure rules of the "Try an endpoint" tab (API JUDGE.md 5.9): the example request made from an endpoint's parameters, the list of steps a session
// is, the step titles, and how an answer is told (its colour class, its route through the design). No React and no worker, so every rule is a test.
// The judge core is stateless: the page keeps the list of steps and sends all of them every time, so the list is the whole session.
import { routeText } from './lld.js'

// the most steps one session may have; the core refuses more (try.js MAX_STEPS), so the page says so first
export const MAX_STEPS = 50

// ---- the example request ----

// "name: type" -> its two halves (JUDGE.md 8.1)
const nameOfParam = (p) => String(p).split(':')[0].trim()
const typeOfParam = (p) => String(p).slice(String(p).indexOf(':') + 1).trim()

// A value of a type when the problem gives no example: "" for text, 0 for numbers, false, {} and [] ; a type of the problem is an object of its fields' defaults.
// `depth` stops a type that holds itself.
export const defaultOf = (type, types, depth = 0) => {
  const t = String(type || '').trim()
  if (t === 'str') return ''
  if (t === 'int' || t === 'number') return 0
  if (t === 'bool') return false
  if (t === 'dict') return {}
  if (t.startsWith('list')) return []
  const fields = types && typeof types[t] === 'object' && types[t] ? types[t] : null
  if (fields && depth < 3) return Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, defaultOf(v, types, depth + 1)]))
  return null
}

// The first call of this endpoint in a visible test whose arguments are all written out (no "$name" reference to an earlier answer): those are the problem's own
// example values. Why a visible test only: a hidden test is never shown, not even as an example.
const exampleFromTests = (ep, judge) => {
  const tests = judge && Array.isArray(judge.correctness) ? judge.correctness : []
  for (const t of tests) {
    if (!t || t.hidden || !Array.isArray(t.steps)) continue
    for (const st of t.steps) {
      if (!st || st.call !== ep.name || !Array.isArray(st.args) || st.args.length !== ep.params.length) continue
      if (st.args.some((a) => typeof a === 'string' && a.startsWith('$'))) continue
      return Object.fromEntries(ep.params.map((p, i) => [nameOfParam(p), st.args[i]]))
    }
  }
  return null
}

// The request to start from: the problem's example when a visible test has one, else a default of each parameter's type. { name: value }, in the order of the parameters.
export const exampleArgs = (ep, judge) => {
  const fromTests = exampleFromTests(ep, judge)
  if (fromTests) return fromTests
  const types = (judge && judge.types) || {}
  return Object.fromEntries(ep.params.map((p) => [nameOfParam(p), defaultOf(typeOfParam(p), types)]))
}
export const exampleText = (ep, judge) => JSON.stringify(exampleArgs(ep, judge), null, 2)

// What the reader typed into the box: { args } for a JSON object, else { error } in plain words
export const parseArgs = (text) => {
  let v
  try {
    v = JSON.parse(text)
  } catch {
    return { error: 'The request is not valid JSON. Write it like {"code": "abc"}.' }
  }
  if (v === null || typeof v !== 'object' || Array.isArray(v)) return { error: 'The request must be an object, like {"code": "abc"}.' }
  return { args: v }
}

// ---- the session: the list of steps ----

// The clock moves the controls offer; a custom one is typed. The core reads "30s", "10m", "2h", "1d" (and "ms")
export const MOVES = Object.freeze([
  { label: '+1 min', value: '1m' },
  { label: '+1 hour', value: '1h' },
  { label: '+1 day', value: '1d' },
])
export const MOVE_WORDS = 'Write it like 30s, 10m, 2h or 1d.'
export const isDuration = (text) => /^(\d+(?:\.\d+)?)(ms|s|m|h|d)$/.test(String(text).trim())

// A session is a plain list of steps in the core's own shape; these make one step each
export const requestStep = (endpoint, args) => ({ request: { endpoint, args } })
export const moveStep = (value) => ({ advance: String(value).trim() })
export const flushStep = () => ({ fault: 'flush_caches' })
export const restartStep = () => ({ restart: true })

// The list with a step added, or the reason it cannot be: { steps } or { error }. Why a limit here: the core refuses a longer list, and a reader should read why, not get an error.
export const addStep = (steps, step) => (steps.length >= MAX_STEPS ? { error: `A session holds at most ${MAX_STEPS} steps. Press Clear to start over.` } : { steps: [...steps, step] })

// The kind of a step, for its title and its class
export const kindOf = (step) => (step.request ? 'request' : step.advance !== undefined ? 'advance' : step.fault ? 'fault' : 'restart')

// A step as the reader reads it: "Send GET /links/{code}", "Move the clock by 1h", ... `endpoints` are the problem's endpoints (lld.js endpointsOf).
export const stepTitle = (step, endpoints) => {
  const kind = kindOf(step)
  if (kind === 'request') {
    const ep = endpoints.find((e) => e.name === step.request.endpoint)
    return ep ? routeText(ep) : step.request.endpoint
  }
  if (kind === 'advance') return `Move the clock by ${step.advance}`
  if (kind === 'fault') return 'Empty the caches'
  return 'Restart the servers'
}

// The answers newest first, each with its step number and its step: the whole session was replayed, so the newest is on top and the older ones stay below it.
// `answers` is the core's `steps` list (one answer per step); a missing answer (a short list) is shown as none.
export const newestFirst = (steps, answers) => steps.map((step, i) => ({ n: i + 1, step, answer: (answers && answers[i]) || null })).reverse()

// ---- how an answer is told ----

// The colour class of a status: 2xx good, 3xx plain, 4xx a warning (the reader's request or the problem's own error), 5xx bad. A number is never shown by colour alone.
export const statusTone = (status) => (status >= 500 ? 'bad' : status >= 400 ? 'warn' : status >= 300 ? 'info' : status >= 200 ? 'ok' : 'muted')

// The route of a request through the design as the parts' names joined by arrows. `names` is id -> name (names.js partNames); an id that is not there is shown as it is.
export const routeLabels = (route, names) => (Array.isArray(route) ? route.map((id) => (names && names.get(id)) || id).join(' → ') : '')

// The counts line: only the figures that are not zero, so a quiet request says "touched no store or cache"
export const touchedText = (a) => {
  const bits = [
    [a.reads, 'read'],
    [a.writes, 'write'],
    [a.cacheHits, 'cache hit'],
    [a.cacheMisses, 'cache miss'],
  ].filter(([n]) => n > 0).map(([n, w]) => `${n} ${w}${n === 1 ? '' : w === 'cache miss' ? 'es' : 's'}`)
  return bits.length ? bits.join(', ') : 'touched no store or cache'
}

// What the code screen's Errors tab shows for a compile or wiring stop of the session: [{ message, file, line }], the judge's own errors as they are
export const stopErrors = (result) => (result && result.ok === false && Array.isArray(result.errors) ? result.errors.map((e) => ({ message: e.message, file: e.file || null, line: e.line || 0, parts: Array.isArray(e.parts) ? e.parts : [] })) : [])
