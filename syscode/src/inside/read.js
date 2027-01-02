// Why this file: `inside` of a result (how each part did), made safe once so no view has to doubt it. Kept pure so it is tested in Node.
// The judge fills it from the reader's own design, so nothing in it is trusted to have the agreed shape

// Why limits: the judge cuts long texts and lists itself; these keep the page usable even when it does not
const NAME = 80
const LINE = 300
const MOST = { tests: 6, parts: 60, machines: 60, measures: 60, facts: 20, rows: 30, log: 200, points: 5000, requests: 20000, visits: 200000, trouble: 20 }

// Why these words: a state is told by a word as well as a colour, and an unknown state claims nothing
// Why failed beside full: a part with errors and room to spare must not read as too small
// Why slow: a busiest second that failed for time showed every part as fine, also the one that took the time
export const STATE_WORDS = { fine: 'Fine', near: 'Nearly full', slow: 'Too slow', failed: 'Had errors', full: 'Full' }

// Why more words: a single machine can be lost while its part goes on, and a backup that had nothing to do is no mistake
export const MACHINE_WORDS = { ...STATE_WORDS, stopped: 'Stopped', ended: 'Ended', idle: 'Waited' }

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

// Why one reader for both: a part and each of its machines come in the same form, and are drawn by the same code
const shownOf = (one, words) => ({
  name: cut(one.name, NAME),
  state: Object.hasOwn(words, one.state) ? one.state : '',
  says: cut(one.says),
  measures: list(one.measures, MOST.measures).filter(isObject).map(measureOf),
  facts: list(one.facts, MOST.facts).filter(isObject).map(factOf).filter((fact) => fact.rows.length),
  log: list(one.log, MOST.log)
    .filter(Array.isArray)
    .map(([at, text, bad]) => ({ at: number(at), text: cut(text), bad: bad === true })),
  logLeftOut: count(one.log_left_out),
})
// Why holes kept as null here too: a visit names a machine by its place
const partOf = (one) => ({
  ...shownOf(one, STATE_WORDS),
  first: cut(one.first),
  machines: list(one.machines, MOST.machines).map((each) => (isObject(each) && cut(each.name, NAME) ? shownOf(each, MACHINE_WORDS) : null)),
})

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

function testOf(one) {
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
    visits.push({ request, part: parts[part].name, machine: parts[part].machines[index(visit[6], parts[part].machines.length)]?.name ?? null, after: count(visit[2]), ms: count(visit[3]), what: whats[index(visit[4], whats.length)] ?? '', trouble: Boolean(visit[5]) })
  }
  const trouble = list(one.trouble, MOST.trouble)
    .filter((t) => isObject(t) && Number.isFinite(t.at))
    .map((t) => ({ at: Math.max(0, t.at), until: Math.max(t.at, number(t.until) ?? t.at), words: cut(t.words) }))
  const named = parts.filter(Boolean)
  // Why only now: the visits are read, and no view has to step over a hole
  for (const part of named) part.machines = part.machines.filter(Boolean)
  // Why worked out when missing: every curve needs the same end on its time line
  const last = Math.max(0, ...named.flatMap((p) => p.measures.map((m) => m.points.at(-1)?.[0] ?? 0)), ...trouble.map((t) => t.until))
  return {
    test: cut(one.test, NAME),
    passed: one.passed === true,
    second: number(one.second),
    // [from, to]: when the requests that count in the busiest second were sent; null where the judge names none
    judged: judgedOf(one.judged),
    until: one.until > 0 && Number.isFinite(one.until) ? one.until : Math.max(1, Math.ceil(last)),
    trouble,
    parts: named,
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

// how a test reads in the choice above the drawing
export const testTitle = (test) => `${test.second !== null ? 'Busiest second' : capital(test.test) || 'A test'} (${test.passed ? 'passed' : 'failed'})`

// Why by the name in code: it is what the judge and the drawing both call a part. Map of node id to what the drawing shows for it
export function loadOf(test, names) {
  const byName = new Map(test.parts.map((part) => [part.name, part]))
  const load = new Map()
  for (const [id, name] of names) {
    const part = byName.get(name)
    if (part?.state) load.set(id, { name, state: part.state, word: STATE_WORDS[part.state] })
  }
  return load
}

// Why this order: what ran out first, then what broke, then what is close to running out
export const worstOf = (parts) => ['full', 'failed', 'slow', 'near'].map((state) => parts.find((part) => part.state === state)).find(Boolean) ?? parts[0]

// Why whole words only: "Db" must not be found inside "Dbs". The parts a sentence names, in the order of the list
export function namedIn(words, names) {
  const text = String(words)
  return names.filter((name) => new RegExp(`(^|[^A-Za-z0-9_])${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}($|[^A-Za-z0-9_])`).test(text))
}
