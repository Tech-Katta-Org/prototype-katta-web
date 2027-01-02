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

// Why taken out: it says what the test broke, which differs from test to test while the cause is the same
const BROKEN_BY_US = /(^|\. )In this test .*?\.(?: (?=[A-Z])|$)/
// The judge's own explanations that name the part they are about. Why only these: a sentence that names no part, such as
// "a copy was behind", may stand for different things in two tests, and a guess would hide a second mistake
const EXPLAINED = /(?:^|\. )((?:[^.:]*? was away for [^.:]*:|The (?:server|function) \w+ (?:failed with an error|has no permission|could not start|has no way|is in a private network)|The policy of |A message of ).*)$/s
const explanationOf = (reason) => EXPLAINED.exec(unmarked(settingWords(reason)).replace(BROKEN_BY_US, '$1').trim())?.[1] ?? ''
const FIRST_SENTENCE = /\.(?= [A-Z“]|$)/
// Why: a request line names a place and no mistake, so two tests of one address are one mistake only if they say the same
const REQUEST_LINE = /^(?:GET|POST|PUT|PATCH|DELETE) \//

// How the judge begins what was wrong with an answer. Before the colon then stands only the request, which names no problem
const OF_AN_ANSWER = /^(?:The status is|The answer|No answer|The text is not)/

// Why grouped: one cause often fails many tests, and nine red rows read as nine things to fix.
// Where the judge explains the failure, that explanation is the cause, whatever each test complained of
export function causesOf(tests) {
  if (!grouped.has(tests)) grouped.set(tests, groupOf(tests))
  return grouped.get(tests)
}

// Why once for each result: the headline, the cards and "How good it is" all ask, at every draw of the panel
const grouped = new WeakMap()

function groupOf(tests) {
  const causes = new Map()
  for (const test of tests.filter((t) => !t.passed)) {
    const explained = explanationOf(test.reason)
    const mistake = mistakeOf(test.reason)
    const wrong = detailOf(test.reason).split('. In this test')[0]
    const asksFor = !explained && OF_AN_ANSWER.test(wrong)
    const key = explained || (asksFor || REQUEST_LINE.test(mistake) ? `${mistake}: ${detailOf(test.reason)}` : mistake)
    // Why the title is the cause: "GET /pastes/{x1}" or "A teammate opens the id of request 1" named no problem
    const named = explained || (asksFor ? wrong : '')
    const why = named ? named.split(FIRST_SENTENCE)[0].replace(/\.$/, '') : mistake
    const detail = explained ? explained.slice(why.length + 1).trim() : detailOf(test.reason).slice(asksFor ? why.length + 1 : 0).trim()
    const cause = causes.get(key) ?? { key, why, detail, explained, request: asksFor ? mistake : '', seen: '', tests: [], story: [] }
    cause.tests.push(capital(test.name))
    // Why the first: the engine runs its plain tests before the ones that break things, and the plain one tells the mistake best
    // Why one test for all three: the requests, the steps inside and the exact case must tell of the same run
    const asked = !cause.asked && requestsOf(test)
    if (asked) Object.assign(cause, { asked: { ...asked, test: capital(test.name), reason: capital(unmarked(settingWords(test.reason))) }, story: test.story.map(stepOf) })
    else if (!cause.asked && !cause.story.length) cause.story = test.story.map(stepOf)
    // Why beside an explanation: it says why, and the reader still needs to know what a customer got
    if (explained && (asked || !cause.seen)) cause.seen = capital(unmarked(settingWords(test.reason)).split('. In this test')[0].split(explained)[0].trim().replace(/\.$/, ''))
    if (!explained && !asksFor && asked) cause.detail = detailOf(test.reason)
    causes.set(key, cause)
  }
  return [...causes.values()]
}

// Why: advice such as "Db is one machine" beside the card that says Db's one machine was lost told one thing twice
const ALONE = /^(\w+) (?:is one machine: when that is lost|has a standby, but it does not take over in time)/
const OF_ONE_MACHINE = /one machine was lost|It has one machine|A standby of PostgreSQL/
const toldToFix = (finding, causes) => {
  const part = ALONE.exec(finding)?.[1]
  return Boolean(part) && causes.some((one) => OF_ONE_MACHINE.test(one.explained) && new RegExp(`(^| )${part} (and \\w+ )?was away for`).test(one.why))
}

// Where the judge's words name the place to change: { part, kind: 'code' | 'settings', line }, or null. Why only the judge's
// own sentences: a link to a guessed file would send the reader to change what is right
const IN_CODE = /\bThe (?:server|function) (\w+) (?:failed with an error|ran longer than its time limit|has no permission)/
const AT_LINE = /(?:^|\. |: )(\w+),? line (\d+)\b/
const IN_SETTINGS = [/\b(\w+) was away for [^.:]*:.*(?:It has one machine|standby)/s, /\b(\w+) needs about [^.]* processors?\b.*raise Copies/s]
export function repairOf(words) {
  const line = AT_LINE.exec(words)
  if (line) return { part: line[1], kind: 'code', line: Number(line[2]) }
  const code = IN_CODE.exec(words)?.[1]
  if (code) return { part: code, kind: 'code', line: 0 }
  const set = IN_SETTINGS.map((form) => form.exec(words)?.[1]).find(Boolean)
  return set ? { part: set, kind: 'settings', line: 0 } : null
}

// What of the causes is kept with a Submit. Why only the titles and counts: twelve tries share the browser's storage
export const keptCauses = (tests) => causesOf(tests).map(({ why, request, tests: failed }) => ({ why, request, tests: failed.length }))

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

// Speed and cost of one try in a line, '' where it has neither (a try kept before they were). Why from figuresOf: the
// same numbers as the table under the result, said the same way
export function tryWords(tried) {
  const rows = figuresOf({ speed: tried?.speed, monthly_cost: tried?.monthly_cost })
  const speed = tried?.speed && rows[0]?.[1]
  const cost = typeof tried?.monthly_cost === 'number' && rows[tried.speed ? 1 : 0]?.[1]
  return [speed && `${tried.speed.p99_seconds ? 99 : 95} of 100 answers within ${speed}`, cost].filter(Boolean).join(', ')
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
  const causes = causesOf(tests)
  return PILLARS.map(([key, title, about]) => {
    const own = tests.filter((test) => test.about === key && !isIdle(test))
    const untested = quick && TESTED.has(key) && !own.length
    const findings = review.filter((one) => one.about === key && !(untested && one.good)).map((one) => ({ good: one.good, words: capital(settingWords(one.text)) })).filter((one) => one.good || !toldToFix(one.words, causes)).sort((a, b) => a.good - b.good)
    // Why under Scalability: it is about the busiest second, as the speed of all addresses together is
    const rows = key === 'scalability' ? speeds : []
    // Why only that some failed: "0 of 1 tests passed" above lines that were all fine must point somewhere, and the
    // causes are told once, under "To fix"
    const failed = own.some((test) => !test.passed)
    return { key, title, about, untested, tests: [own.filter((test) => test.passed).length, own.length], failed, findings, speeds: rows }
  }).filter(({ untested, tests: [, all], findings, speeds: rows }) => untested || all || findings.length || rows.length)
}
