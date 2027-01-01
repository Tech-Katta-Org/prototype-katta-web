// Why this file: the requests of one part, their sorting and filtering, and one request's way, kept pure for tests

import { namedIn } from './read.js'

// Why 100: a page of rows draws at once even with thousands of requests
export const PAGE = 100
// Why: a step that holds others is a whole span (all the work of a part), and naming it the longest would say nothing
const holdsOther = (a, b) => a !== b && a.after <= b.after && a.after + a.ms >= b.after + b.ms && a.ms > b.ms

// Why a limit: a request that loops could visit thousands of times, and each visit is a bar
export const STEPS = 200

// Why the union: calls that overlap, or one inside another, must not be counted twice
function covered(spans) {
  let total = 0
  let end = -Infinity
  for (const [from, to] of spans.sort((a, b) => a[0] - b[0])) {
    if (to <= end) continue
    total += to - Math.max(from, end)
    end = to
  }
  return total
}

// Why these count as failed: no answer, the server's fault, refused for load, or trouble on the way. A plain 404 may be the right answer
const failedStatus = (status) => status === null || status >= 500 || status === 429

// Why one pass per test, kept: every part's table and every way is read from it
const made = new WeakMap()
function lookups(test) {
  let found = made.get(test)
  if (found) return found
  const steps = new Map()
  const parts = new Map()
  const troubled = new Set()
  for (const visit of test.visits) {
    if (!steps.has(visit.request)) steps.set(visit.request, [])
    steps.get(visit.request).push(visit)
    if (visit.trouble) troubled.add(visit.request)
    if (!parts.has(visit.part)) parts.set(visit.part, new Map())
    const spans = parts.get(visit.part)
    if (!spans.has(visit.request)) spans.set(visit.request, [])
    spans.get(visit.request).push([visit.after, visit.after + visit.ms])
  }
  found = { steps, parts, troubled, rows: new Map() }
  made.set(test, found)
  return found
}

// every request that visited the part: [{ id, number, address, sent, status, here, took, failed }]
export function rowsOf(test, part) {
  const found = lookups(test)
  let rows = found.rows.get(part)
  if (!rows) {
    rows = [...(found.parts.get(part) ?? [])].map(([id, spans]) => {
      const { number, address, sent, status, took } = test.requests[id]
      return { id, number, address, sent, status, took, here: covered(spans), failed: failedStatus(status) || found.troubled.has(id) }
    })
    found.rows.set(part, rows)
  }
  return rows
}

// Why slowest first for the times and first sent first for the moment: that is what each is looked at for
const ORDERS = {
  here: (a, b) => b.here - a.here,
  sent: (a, b) => (a.sent ?? 0) - (b.sent ?? 0),
  took: (a, b) => (b.took ?? Infinity) - (a.took ?? Infinity),
}
export const SORTS = { here: 'Time in this part', sent: 'Sent at', took: 'Total time' }

export function shownRows(rows, { sort = 'here', address = '', failed = false } = {}) {
  return rows.filter((row) => (!address || row.address === address) && (!failed || row.failed)).sort(ORDERS[sort] ?? ORDERS.here)
}

// one request through all parts: { request, total, steps, more }, or null when this test has no such request.
// `longest` marks the longest step that holds no other, and `call` a step whose words name another part: both read from the data, whatever the judge words it
export function wayOf(test, id) {
  const request = test.requests[id]
  if (!request) return null
  const all = [...(lookups(test).steps.get(id) ?? [])].sort((a, b) => a.after - b.after)
  const total = Math.max(1, request.took ?? 0, ...all.slice(0, STEPS).map((step) => step.after + step.ms))
  const shown = all.slice(0, STEPS)
  const names = test.parts.map((part) => part.name)
  const leaves = shown.filter((step) => !shown.some((other) => holdsOther(step, other)))
  const longest = leaves.reduce((best, step) => (step.ms > (best?.ms ?? 0) ? step : best), null)
  const steps = shown.map((step) => ({ ...step, longest: step === longest, call: namedIn(step.what, names).some((name) => name !== step.part) }))
  return { request, total, steps, more: Math.max(0, all.length - STEPS) }
}
