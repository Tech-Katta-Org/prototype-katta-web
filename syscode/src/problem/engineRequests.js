// Why this file: what a failed test's requests (TestResult.requests and .orders) read as, kept pure so it is tested in Node.
// Every value here comes from the reader's own design or the judge's test, so none is trusted to have the agreed shape

// Why limits: the judge cuts long values, but a page must stay usable even when it does not
const SHORT = 120
const LONGEST = 4000
const MOST = 60

const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value)
const unmarked = (text) => text.replace(/\bt\d+-/g, '')

// Why never a throw: one odd value must not take the whole result off the screen
function written(value, spaced) {
  if (typeof value === 'string') return value
  try {
    return JSON.stringify(value, null, spaced) ?? ''
  } catch {
    return ''
  }
}

// one value as { words } and, when it is long, also { all } to unfold; null when there is nothing
export function valueOf(value) {
  if (value === null || value === undefined) return null
  const flat = unmarked(written(value))
  if (flat.length <= SHORT) return { words: flat }
  const all = unmarked(written(value, 1))
  return { words: `${flat.slice(0, SHORT)}…`, all: all.length > LONGEST ? `${all.slice(0, LONGEST)}… (cut here)` : all }
}

// a short text such as a path; long ones are cut, as they are names and not bodies
const line = (value) => {
  const text = value === null || value === undefined ? '' : unmarked(written(value))
  return text.length > 300 ? `${text.slice(0, 300)}…` : text
}

// Why the words "no answer came": a missing status is what happened, and an empty place would read as our gap
const statusOf = (status) => (status === null || status === undefined ? 'no answer came' : `status ${line(status)}`)

// Why checked: the judge numbers requests by their place in the whole story; without that, their place in this list is the best there is
const numberOf = (value) => (Number.isSafeInteger(value) && value >= 1 ? value : null)

const requestOf = (one, i) => ({
  number: numberOf(one.number) ?? i + 1,
  at: Number.isFinite(one.at) ? `${one.at.toFixed(2)} s` : '',
  took: Number.isFinite(one.took) ? (one.took < 1 ? `${Math.max(1, Math.round(one.took * 1000))} ms` : `${one.took.toFixed(1)} s`) : '',
  send: line(one.send),
  path: line(one.path) || line(one.send) || 'A request',
  body: valueOf(one.body),
  status: statusOf(one.status),
  answer: valueOf(one.answer),
  expected: valueOf(one.expected),
  wrong: one.wrong === true,
  together: Number.isFinite(one.together) ? one.together : null,
})

// Why the number first: two requests alike have one `send`, and only the number tells them apart
function named(number, send, group) {
  const same = group.filter((one) => one.send === line(send))
  const found = group.find((one) => one.number === numberOf(number)) ?? (same.length === 1 ? same[0] : null)
  return found ? `Request ${found.number}, ${found.path}` : line(send) || 'A request'
}

// Why the whole list for an answer: an order may also tell what comes after the two
const ordersOf = (orders, group, list) =>
  (Array.isArray(orders) ? orders : []).filter(isObject).slice(0, 2).map((order) => ({
    first: named(order.first_number, order.first, group),
    then: named(order.then_number, order.then, group),
    answers: (Array.isArray(order.answers) ? order.answers : []).filter(isObject).slice(0, 6).map((a) => ({ name: named(a.number, a.send, list.some((one) => one.number === numberOf(a.number)) ? list : group), status: statusOf(a.status), answer: valueOf(a.answer) })),
  }))

// what the judge writes when it takes a machine or a data store away
// Why two words for the database's machine: the judge now says "main machine", and a failover test then explained no early error
const TAKEN_AWAY = /\. In this test (the machine |[^.]* was away for |the database's (primary|main machine) was lost|the cache|one availability zone )/
// and when it counts every error of that time, with no time to recover
const NONE_FORGIVEN = /while its data does not answer|because the cache did not answer/
const failed = ({ status }) => status === null || status === undefined || status >= 500

// an error where another answer was expected
const notAsked = (one) => failed(one) && !String(one.expected ?? '').includes(`status ${one.status}`)

// Why said only here: an error early in such a test looks like one the judge missed. Both the trouble and an
// earlier error that was not the expected answer must be in the result itself
function forgiven(reason, kept) {
  const first = kept.findIndex((one) => one.wrong === true)
  if (first < 0 || typeof reason !== 'string' || !TAKEN_AWAY.test(reason) || NONE_FORGIVEN.test(reason)) return false
  return kept.slice(0, first).some(notAsked)
}

// Why a few after: what came just after shows what the mistake led to; dozens more hid the one that mattered
const AFTER = 3

// The place of the first block to fold away: after the last marked one and a few requests behind it. All stay where none is marked
export function laterFrom(blocks) {
  const marked = blocks.findLastIndex((block) => block.requests.some((one) => one.wrong) || block.orders?.length)
  if (marked < 0) return blocks.length
  let at = marked + 1
  // Why whole blocks: requests sent at the same moment are read together
  for (let shown = 0; at < blocks.length && shown < AFTER; at++) shown += blocks[at].requests.length
  return at
}

// The requests of one test as blocks, each one request or those sent at the same moment. Null without any, as for an old result
export function requestsOf({ requests, orders, reason, requests_left_out: left }) {
  if (!Array.isArray(requests)) return null
  const kept = requests.filter(isObject).slice(-MOST)
  const list = kept.map(requestOf)
  if (!list.length) return null
  const blocks = []
  for (const one of list) {
    const last = blocks.at(-1)
    if (one.together !== null && last?.together === one.together) last.requests.push(one)
    else blocks.push({ together: one.together, requests: [one] })
  }
  // Why one block only: the two allowed orders are of one pair, the one the complaint is about
  const pairs = blocks.filter((block) => block.requests.length > 1)
  const pair = pairs.find((block) => block.requests.some((one) => one.wrong)) ?? pairs.at(-1)
  const right = ordersOf(orders, pair?.requests ?? list, list)
  if (pair) pair.orders = right
  const wrong = list.filter((one) => one.wrong).map((one) => one.number)
  const before = numberOf(kept[0].number) ? list[0].number - 1 : 0
  // Why the judge's own count first: it keeps an early request that may be wrong, and then the gap is not at the start
  const missing = numberOf(left) ?? before
  // Why told apart: a slow answer is right, and people looked for a mistake in it
  const slow = wrong.length === 1 && /took longer than/.test(reason ?? '')
  const allowed = forgiven(reason, kept)
  // Why on each of them: "500, expected 201" five times above the one marked wrong read as five mistakes the judge had missed
  if (allowed) for (let i = 0; !list[i].wrong; i++) list[i].allowed = notAsked(kept[i])
  return { blocks, wrong, slow, forgiven: allowed, full: missing > 0 || (!numberOf(kept[0].number) && list.length === MOST), hidden: missing, gap: missing > before, orders: pair ? [] : right }
}
