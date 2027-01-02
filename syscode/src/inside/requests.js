// Why this file: the requests of one part, their sorting and filtering, and one request's way, kept pure for tests

import { namedIn } from './read.js'

// Why 100: a page of rows draws at once even with thousands of requests
export const PAGE = 100
const end = (step) => step.after + step.ms
const inside = (a, b) => a !== b && b.ms > 0 && b.ms < a.ms && b.after >= a.after && end(b) <= end(a)
const outermost = (step, among) => among.every((other) => step.after <= other.after && end(step) >= end(other))

// A whole span (all the time of a part) says nothing as "the longest step". Read from the times, not the judge's words: it starts
// first and ends last of its part, with steps of that part inside. Why the second case: a part in front, such as a balancer,
// has only its span, which holds the whole way through the others. A step that merely runs beside a shorter one is neither
function isWhole(step, all) {
  const real = all.filter((other) => other.ms > 0)
  const own = real.filter((other) => other.part === step.part)
  if (!step.ms || !outermost(step, own)) return false
  if (own.some((other) => inside(step, other))) return true
  return own.length === 1 && outermost(step, real) && real.some((other) => inside(step, other))
}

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

// Why these count as failed: no answer, the server's fault or refused for load. A plain 404 may be the right answer.
// Why not trouble on the way: a request that got its 201 at a second try read "201 failed"; that is told apart
const failedStatus = (status) => status === null || status >= 500 || status === 429

// Why false where no time is named: the filter is then not offered at all
export const isJudged = ({ judged }, sent) => judged !== null && sent !== null && sent >= judged[0] && sent <= judged[1]

// Why three words: a request sent after the judged ones warmed nothing up. '' where the judge names no time, so no row claims either
export const whenOf = (test, sent) => (test.judged === null || sent === null ? '' : isJudged(test, sent) ? 'judged' : sent < test.judged[0] ? 'warm-up' : 'not judged')

// Why on at first: the judged requests are the ones that decide. Off when it would hide the request the reader came with, or leave nothing
export const onlyJudged = (rows, chosen) => rows.some((row) => row.judged) && (chosen === null || !rows.some((row) => row.id === chosen && !row.judged))

// Why a line break: no name has one, so no part can be taken for a machine of another
const keyOf = (part, machine) => (machine ? `${part}\n${machine}` : part)

// Why one pass per test, kept: every part's table and every way is read from it
const made = new WeakMap()
function lookups(test) {
  let found = made.get(test)
  if (found) return found
  const steps = new Map()
  // part -> and part with machine -> request -> its times there
  const parts = new Map()
  const troubled = new Set()
  for (const visit of test.visits) {
    if (!steps.has(visit.request)) steps.set(visit.request, [])
    steps.get(visit.request).push(visit)
    if (visit.trouble) troubled.add(visit.request)
    for (const place of visit.machine ? [visit.part, keyOf(visit.part, visit.machine)] : [visit.part]) {
      if (!parts.has(place)) parts.set(place, new Map())
      const spans = parts.get(place)
      if (!spans.has(visit.request)) spans.set(visit.request, [])
      spans.get(visit.request).push([visit.after, visit.after + visit.ms])
    }
  }
  found = { steps, parts, troubled, rows: new Map() }
  made.set(test, found)
  return found
}

// every request that visited the part, or the one machine of it: [{ id, number, address, sent, status, here, took, failed, trouble, judged, when }]
export function rowsOf(test, part, machine = null) {
  const found = lookups(test)
  const place = keyOf(part, machine)
  let rows = found.rows.get(place)
  if (!rows) {
    rows = [...(found.parts.get(place) ?? [])].map(([id, spans]) => {
      const { number, address, sent, status, took } = test.requests[id]
      return { id, number, address, sent, status, took, here: covered(spans), failed: failedStatus(status), trouble: found.troubled.has(id), judged: isJudged(test, sent), when: whenOf(test, sent) }
    })
    found.rows.set(place, rows)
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

export function shownRows(rows, { sort = 'here', address = '', failed = false, trouble = false, judged = false } = {}) {
  return rows.filter((row) => (!address || row.address === address) && (!failed || row.failed) && (!trouble || row.trouble) && (!judged || row.judged)).sort(ORDERS[sort] ?? ORDERS.here)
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
  const leaves = shown.filter((step) => !isWhole(step, shown))
  const longest = leaves.reduce((best, step) => (step.ms > (best?.ms ?? 0) ? step : best), null)
  const steps = shown.map((step) => ({ ...step, longest: step === longest, call: namedIn(step.what, names).some((name) => name !== step.part) }))
  return { request, total, steps, more: Math.max(0, all.length - STEPS) }
}
