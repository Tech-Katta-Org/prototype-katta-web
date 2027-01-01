// Why this file: what the panel reads out of a result of the new judge engine (judge-engine, messages/result.py), kept pure so it is tested in Node
import { requestsOf } from './engineRequests.js'
import { settingWords } from '../engine/parts.js'

// Why by this field: only the new engine says how a run ended, so both judges' results can come through one panel
export const isEngineResult = (result) => typeof result?.ending === 'string'

// Why a limit: one answer in a story can list hundreds of records, and the step after it says what is wrong with them
const LONGEST = 160

// Why: each test marks its records (t14079-room) to keep them apart from other tests' records, which means nothing to a reader
const unmarked = (text) => text.replace(/\bt\d+-/g, '')
const capital = (text) => text.slice(0, 1).toUpperCase() + text.slice(1)

// a step of the story comes as "12.25 s: a customer sends ..."
const stepOf = (line) => {
  const [, at, words] = /^([\d.]+ s): (.*)$/s.exec(line) ?? [null, '', line]
  const text = capital(unmarked(words))
  // Why never a line without a moment: it says where the time went, and its end is what to try
  return at && text.length > LONGEST ? { at, words: `${text.slice(0, LONGEST)}…`, all: text } : { at, words: text }
}

// Why cut at both: after the colon comes the exact case, and "In this test ..." says what we broke; the mistake is what stands before them
const mistakeOf = (reason) => capital(unmarked(settingWords(reason)).split('. In this test')[0].split(': ')[0].replace(/\.$/, ''))

// Why only what follows the mistake: the title above it says the rest, and twice reads as two things
const detailOf = (reason) => capital(unmarked(settingWords(reason)).split(': ').slice(1).join(': '))

// Why grouped: one mistake often fails many tests, and nine red rows read as nine things to fix
export function causesOf(tests) {
  const causes = new Map()
  for (const test of tests.filter((t) => !t.passed)) {
    const why = mistakeOf(test.reason)
    const cause = causes.get(why) ?? { why, detail: detailOf(test.reason), tests: [], story: [] }
    cause.tests.push(capital(test.name))
    // Why the first: the engine runs its plain tests before the ones that break things, and the plain one tells the mistake best
    // Why one test for all three: the requests, the steps inside and the exact case must tell of the same run
    const asked = !cause.asked && requestsOf(test)
    if (asked) Object.assign(cause, { asked: { ...asked, test: capital(test.name), reason: capital(unmarked(settingWords(test.reason))) }, detail: detailOf(test.reason), story: test.story.map(stepOf) })
    else if (!cause.asked && !cause.story.length) cause.story = test.story.map(stepOf)
    causes.set(why, cause)
  }
  return [...causes.values()]
}

// Why three titles: only `stopped` can be the design's own doing, and a reader must never take our gap for their mistake
const ENDINGS = {
  not_supported: ['Not judged', 'warn', 'The judge does not support this yet, so your design was not judged.'],
  stopped: ['Stopped', 'bad', 'Your design reached a limit before the tests ended.'],
  our_fault: ['Something failed on our side', 'warn', 'This was not your design. It was not judged; please send it once more.'],
}

// Title, tone (as in the other verdicts: ok, warn, bad) and the one line below it
// `quick`: nothing was broken in the run, so a full score is not yet a pass
export function headOf(result, quick = false) {
  if (result.ending !== 'judged') {
    const [title, tone, line] = ENDINGS[result.ending] ?? ENDINGS.our_fault
    // Why not our own failure's text: it says nothing a reader can use
    return { title, tone, line, detail: result.ending === 'our_fault' ? '' : (result.detail ?? '') }
  }
  const all = result.tests.length
  const passed = result.tests.filter((t) => t.passed).length
  if (passed === all) return { title: `All ${all} tests passed`, tone: 'ok', line: quick ? 'Nothing broke in this run. Submit tests your design while machines stop and services fail.' : 'Your design kept every rule, also while we broke things around it.', detail: '' }
  const causes = causesOf(result.tests).length
  const failed = all - passed
  const count = causes === 1 ? 'One problem' : `${causes} problems`
  return { title: `${passed} of ${all} tests passed`, tone: 'bad', line: failed > causes ? `${count} caused ${failed === 2 ? 'both' : `all ${failed}`} failed tests.` : `${count} to fix.`, detail: '' }
}

// Why empty when missing: a design that was not run has no speed and no cost, and a 0 would be a false claim
const dollars = (cost) => (cost > 0 && cost < 1 ? 'under $1' : `$${Math.round(cost).toLocaleString('en-US')}`)
export function figuresOf({ speed, monthly_cost: cost, cost_parts: parts = {} }) {
  const rows = []
  // a result from before the judge measured 99 has 95 only
  const slow = speed && (speed.p99_seconds ? [99, speed.p99_seconds] : [95, speed.p95_seconds])
  if (slow) rows.push([`In the busiest second, ${slow[0]} of 100 answers to all addresses together came within`, `${Math.max(1, Math.round(slow[1] * 1000)).toLocaleString('en-US')} ms`])
  if (typeof cost === 'number') rows.push(['This design on AWS at the stated load', `${dollars(cost)} a month`])
  const kinds = Object.entries(parts).sort((a, b) => b[1] - a[1])
  if (kinds.length > 1) for (const [name, money] of kinds) rows.push([`of it, ${name}`, dollars(money)])
  return rows
}

// Why checked one by one: a row with a part missing would claim a speed that was never measured
const speedOf = (list) =>
  (Array.isArray(list) ? list : []).flatMap((one) => {
    const [address, asked, took, allowed] = Array.isArray(one) ? one : []
    if (typeof address !== 'string' || ![asked, took, allowed].every(Number.isFinite) || asked < 1) return []
    const ms = (seconds) => Math.max(1, Math.round(seconds * 1000)).toLocaleString('en-US')
    return [{ address, slow: took > allowed, words: `95 of 100 within ${ms(took)} ms, allowed ${ms(allowed)} ms` }]
  })

const PILLARS = [
  ['reliability', 'Reliability', 'machines stop, services fail'],
  ['scalability', 'Scalability', 'the busiest second'],
  ['security', 'Security', 'who may reach what'],
]
// Why not a test: a test of what the design does not have, such as a queue, was passed by nobody
export const isIdle = (test) => test.passed && /^nothing to test here/.test(test.reason)

// How good the design is beside right or wrong: [{ key, title, about, tests: [passed, all], findings }].
// Empty for a result from before the judge looked at it
// Why `quick` drops the good lines: that run breaks nothing and has no busiest second, yet "has 12 processors" read as good about scale.
// Security has no test at all; the judge reads it from the drawing, so its lines hold after a quick run too
const TESTED = new Set(['reliability', 'scalability'])
export function pillarsOf({ tests, review = [], address_speeds: measured }, quick = false) {
  const speeds = speedOf(measured)
  if (!review.length && !speeds.length) return []
  return PILLARS.map(([key, title, about]) => {
    const own = tests.filter((test) => test.about === key && !isIdle(test))
    const untested = quick && TESTED.has(key) && !own.length
    const findings = review.filter((one) => one.about === key && !(untested && one.good)).map((one) => ({ good: one.good, words: capital(settingWords(one.text)) })).sort((a, b) => a.good - b.good)
    // Why under Scalability: it is about the busiest second, as the speed of all addresses together is
    const rows = key === 'scalability' ? speeds : []
    // Why here too: "0 of 1 tests passed" stood above lines that were all fine, and the one reason was taken for advice
    const failed = [...new Set(own.filter((test) => !test.passed).map((test) => mistakeOf(test.reason)))]
    return { key, title, about, untested, tests: [own.filter((test) => test.passed).length, own.length], failed, findings, speeds: rows }
  }).filter(({ untested, tests: [, all], findings, speeds: rows }) => untested || all || findings.length || rows.length)
}
