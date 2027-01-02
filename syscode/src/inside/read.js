// Why this file: `inside` of a result (how each part did), made safe once so no view has to doubt it. Kept pure so it is tested in Node.
// The judge fills it from the reader's own design, so nothing in it is trusted to have the agreed shape

import { asNow } from './older.js'

// Why limits: the judge cuts long texts and lists itself; these keep the page usable even when it does not
const NAME = 80
const LINE = 300
const MOST = { tests: 6, parts: 300, measures: 60, facts: 20, rows: 30, log: 200, points: 5000, requests: 20000, visits: 200000, trouble: 20 }

// Why these words: a state is told by a word as well as a colour, and an unknown state claims nothing
// Why failed beside full: a part with errors and room to spare must not read as too small
// Why slow: a busiest second that failed for time showed every part as fine, also the one that took the time
export const STATE_WORDS = { fine: 'Fine', near: 'Nearly full', slow: 'Too slow', failed: 'Had errors', full: 'Full' }

// Why more words: a machine can be lost while the others go on, and a backup that had nothing to do is no mistake
export const PART_WORDS = { ...STATE_WORDS, stopped: 'Stopped', starting: 'Starting', ended: 'Ended', idle: 'Not used in this test' }

// Why: "Waited" did not say for what, or whether that was bad. A part that no request came to was not used; one that waited
// for something says it in the judge's sentence, as a read copy that only kept the writes
export function stateWords({ state, says = '' }) {
  const waited = state === 'idle' && !/no request came/.test(says) && /\bwaited\b.*$/s.exec(says)?.[0]
  return waited ? capital(waited.replace(/\.$/, '')) : PART_WORDS[state]
}

// Why told: the judge lists the cloud's front door as a part of its own, and readers looked for a part they never drew
export const WEB_ADDRESS = 'web address'
export const ABOUT_WEB_ADDRESS = 'You did not draw “web address”. It is the address that the cloud gives your functions: it takes their requests, and each one costs money. With servers, the load balancer does this.'

const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value)
const list = (value, most) => (Array.isArray(value) ? value.slice(0, most) : [])
// Why finite or null: NaN and Infinity would break every path and width drawn from them
const number = (value) => (Number.isFinite(value) ? value : null)
const count = (value) => Math.max(0, number(value) ?? 0)
const index = (value, length) => (Number.isSafeInteger(value) && value >= 0 && value < length ? value : null)
export const cut = (value, most = LINE) => {
  if (typeof value !== 'string') return Number.isFinite(value) ? String(value) : ''
  return value.length > most ? `${value.slice(0, most)}…` : value
}
export const capital = (text) => text.slice(0, 1).toUpperCase() + text.slice(1)

// Why sorted here: a curve and the value of a second both walk the points in order of time
const measureOf = (one) => ({
  name: cut(one.name, NAME) || 'Load',
  one: cut(one.one, NAME),
  peak: count(one.peak),
  at: number(one.at),
  limit: one.limit > 0 && Number.isFinite(one.limit) ? one.limit : null,
  guess: one.guess === true,
  refused: count(one.refused),
  holds: one.holds === true,
  points: list(one.points, MOST.points)
    .filter((p) => Array.isArray(p) && Number.isFinite(p[0]) && p[0] >= 0 && Number.isFinite(p[1]))
    .map(([at, value]) => [at, Math.max(0, value)])
    .sort((a, b) => a[0] - b[0]),
})

const TONES = ['good', 'near', 'bad']
const factOf = (one) => ({
  name: cut(one.name, NAME),
  rows: list(one.rows, MOST.rows)
    .filter(Array.isArray)
    .map(([words, value, tone]) => ({ words: cut(words), value: cut(value), tone: TONES.includes(tone) ? tone : '' })),
})

// Why at: a moment's trouble ends where it begins
const troubleOf = (value) =>
  list(value, MOST.trouble)
    .filter((t) => isObject(t) && Number.isFinite(t.at))
    .map((t) => ({ at: Math.max(0, t.at), until: Math.max(t.at, number(t.until) ?? t.at), words: cut(t.words) }))

// `box`: the part of the drawing it is a machine of; its own name where it is that part itself
const partOf = (one) => ({
  name: cut(one.name, NAME),
  box: cut(one.box, NAME) || cut(one.name, NAME),
  state: Object.hasOwn(PART_WORDS, one.state) ? one.state : '',
  says: cut(one.says),
  first: cut(one.first),
  measures: list(one.measures, MOST.measures).filter(isObject).map(measureOf),
  facts: list(one.facts, MOST.facts).filter(isObject).map(factOf).filter((fact) => fact.rows.length),
  log: list(one.log, MOST.log)
    .filter(Array.isArray)
    .map(([at, text, bad]) => ({ at: number(at), text: cut(text), bad: bad === true })),
  logLeftOut: count(one.log_left_out),
  trouble: troubleOf(one.trouble),
})

// What the drawing and the sentences of the result know: each drawn part with its state and the one to open for it
function boxesOf(value, parts) {
  const open = (place) => parts[index(place, parts.length)]?.name
  return list(value, MOST.parts)
    .filter((one) => Array.isArray(one) && cut(one[0], NAME) && open(one[2]))
    .map(([name, state, place]) => ({ name: cut(name, NAME), state: Object.hasOwn(STATE_WORDS, state) ? state : '', open: open(place) }))
}

// Why holes kept as null: a visit names a request by its place in this list
const requestOf = (one, addresses) =>
  Array.isArray(one)
    ? { number: number(one[0]), sent: number(one[1]), address: addresses[index(one[2], addresses.length)] ?? '', status: number(one[3]), took: number(one[4]) }
    : null

// Why only the judge's word: it was worked out from the send times before, and named 8.1 s to 9.1 s for a slow request sent
// at 24.21 s. A result without it (an older one) names no judged time at all, since any guess can be as wrong
function judgedOf(value) {
  if (!Array.isArray(value)) return null
  const [from, to] = [number(value[0]), number(value[1])]
  return from !== null && to !== null && from >= 0 && to >= from ? [from, to] : null
}

function testOf(given) {
  const one = Array.isArray(given.boxes) ? given : asNow(given)
  // Why not filtered before the visits are read: they name a part by its place
  const raw = list(one.parts, MOST.parts)
  const parts = raw.map((part) => (isObject(part) && cut(part.name, NAME) ? partOf(part) : null))
  const addresses = list(one.addresses, MOST.requests).map((a) => cut(a, LINE))
  const whats = list(one.whats, MOST.requests).map((w) => cut(w))
  const requests = list(one.requests, MOST.requests).map((r) => requestOf(r, addresses))
  const visits = []
  for (const visit of list(one.visits, MOST.visits)) {
    if (!Array.isArray(visit)) continue
    const request = index(visit[0], requests.length)
    const part = index(visit[1], parts.length)
    if (request === null || part === null || !requests[request] || !parts[part]) continue
    visits.push({ request, part: parts[part].name, after: count(visit[2]), ms: count(visit[3]), what: whats[index(visit[4], whats.length)] ?? '', trouble: Boolean(visit[5]) })
  }
  const named = parts.filter(Boolean)
  // Why worked out when missing: every curve needs the same end on its time line
  const last = Math.max(0, ...named.flatMap((p) => p.measures.map((m) => m.points.at(-1)?.[0] ?? 0)), ...named.flatMap((p) => p.trouble.map((t) => t.until)))
  return {
    test: cut(one.test, NAME),
    passed: one.passed === true,
    second: number(one.second),
    // [from, to]: when the requests that count in the busiest second were sent; null where the judge names none
    judged: judgedOf(one.judged),
    until: one.until > 0 && Number.isFinite(one.until) ? one.until : Math.max(1, Math.ceil(last)),
    parts: named,
    boxes: boxesOf(one.boxes, parts),
    requests,
    visits,
    leftOut: count(one.left_out),
  }
}

// the tests of a result with something to show, or null: an old result or an old judge has no `inside`
export function readInside(result) {
  try {
    const tests = list(result?.inside, MOST.tests).filter(isObject).map(testOf).filter((test) => test.parts.length)
    return tests.length ? tests : null
  } catch {
    // Why never a throw: strange data must not take the result off the screen
    return null
  }
}

// Why one sentence: readers took slow requests of the warm-up for the ones that failed them.
// Rounded outwards, so that a time shown in a row never falls outside the times named here
export function judgedWords({ judged }) {
  if (judged === null) return ''
  const [from, to] = judged
  return `Only requests sent from ${Math.floor(from * 10) / 10} s to ${Math.ceil(to * 10) / 10} s are judged; the ones before only warm the design up.`
}

// how a test reads in the choice above the drawing. Why one word changed: the panel speaks of machines, and the test's own name must stay
export const testTitle = (test) => `${test.second !== null ? 'Busiest second' : capital(test.test).replace(/^Every copy is /, 'Every machine is ') || 'A test'} (${test.passed ? 'passed' : 'failed'})`

// Why by the name in code: it is what the judge and the drawing both call a part. Map of node id to what the drawing shows for it
export function loadOf(test, names) {
  const byName = new Map(test.boxes.map((box) => [box.name, box]))
  const load = new Map()
  for (const [id, name] of names) {
    const part = byName.get(name)
    if (part?.state) load.set(id, { name, state: part.state, word: STATE_WORDS[part.state] })
  }
  return load
}

// Why this order: what ran out first, then what broke or was lost, then what is close to running out
export const worstOf = (parts) => ['full', 'failed', 'slow', 'stopped', 'near'].map((state) => parts.find((part) => part.state === state)).find(Boolean) ?? parts[0]

// Why whole words only: "Db" must not be found inside "Dbs". The parts a sentence names, in the order of the list
export function namedIn(words, names) {
  const text = String(words)
  return names.filter((name) => new RegExp(`(^|[^A-Za-z0-9_])${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}($|[^A-Za-z0-9_])`).test(text))
}
