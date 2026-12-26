// Why: the contest pages' rules that need no browser: the flag, the addresses, the server's clock and when to ask again, the words and the own row
import test from 'node:test'
import assert from 'node:assert/strict'
import { createHttp } from '../src/backend/http.js'
import { contestApi } from '../src/contest/api.js'
import { backoff, createClock, PENDING_MS, planContest, planList, planRanking, RANKING_MS } from '../src/contest/clock.js'
import { createFeed } from '../src/contest/feed.js'
import { CONTESTS } from '../src/contest/flag.js'
import { countdown, halfState, hms, joinRefusal, lengthWords, rankingRows } from '../src/contest/words.js'
import { parseRoute } from '../src/router.js'

const START = Date.parse('2027-01-01T10:00:00Z')
const END = START + 7_200_000
const iso = (t) => new Date(t).toISOString()
const contest = (state, extra = {}) => ({ state, start: iso(START), end: iso(END), ...extra })
const none = () => 0
// lets the feed's promises finish
const settle = () => new Promise((done) => setImmediate(done))

// Intent: contests stay hidden unless a build switches them on
test('without the flag there are no contest addresses', () => {
  assert.equal(CONTESTS, false)
  for (const path of ['/p/syscode/contest', '/p/syscode/contest/weekly-1']) assert.deepEqual(parseRoute(path), { page: 'notFound' }, path)
})

// Why: the id goes into the API's address, so only the API's own shape is a page
test('with the flag the list and a contest are pages', () => {
  assert.deepEqual(parseRoute('/p/syscode/contest', true), { page: 'contests' })
  assert.deepEqual(parseRoute('/p/syscode/contest/', true), { page: 'contests' })
  assert.deepEqual(parseRoute('/p/syscode/contest/weekly-1', true), { page: 'contest', slug: 'weekly-1' })
  assert.deepEqual(parseRoute('/p/syscode/contest/weekly-1/url-shortener', true), { page: 'contestProblem', id: 'weekly-1', slug: 'url-shortener' })
  for (const path of ['/contest/Weekly', '/contest/-a', '/contest/a_b', `/contest/${'a'.repeat(65)}`, '/contest/Weekly/url-shortener', '/contest/weekly-1/A_b', '/contest/weekly-1/url-shortener/x']) {
    assert.deepEqual(parseRoute(`/p/syscode${path}`, true), { page: 'notFound' }, path)
  }
})

// Intent: changing the computer's clock during a visit changes nothing
test('the clock follows the server and the page\'s own timer, not the computer', (t) => {
  let perf = 500
  const clock = createClock(() => perf)
  clock.see(iso(START - 60_000))
  t.mock.method(Date, 'now', () => 0)
  perf += 1_000
  assert.equal(clock.now(), START - 59_000)
})

// Why: every reader's countdown ends at once, so their requests must be spread
test('a page asks at the next boundary, each reader a little later', () => {
  assert.deepEqual(planContest(contest('before'), START - 10_000, 0, none), { wait: 10_000, overdue: false })
  assert.deepEqual(planContest(contest('before'), START - 10_000, 0, () => 0.5), { wait: 12_000, overdue: false })
  assert.deepEqual(planContest(contest('running'), START, 0, none), { wait: 7_200_000, overdue: false })
  assert.equal(planContest(contest('ended'), END, 0, none), null)
  // the list takes the earliest of all contests, and a far one does not overflow the timer
  assert.equal(planList({ contests: [contest('ended'), contest('running'), contest('before', { start: iso(START + 5_000) })] }, START, 0, none).wait, 5_000)
  assert.equal(planList({ contests: [contest('before')] }, START - 40 * 86_400_000, 0, none).wait, 6 * 3_600_000)
})

// Why: a server that has not moved on yet must not be asked in a tight loop
test('a boundary that passed without a new state is retried with growing waits', () => {
  assert.deepEqual([0, 1, 2, 9].map((misses) => planContest(contest('before'), START, misses, none).wait), [2_000, 4_000, 8_000, 60_000])
  assert.equal(planContest(contest('before'), START, 0, none).overdue, true)
  assert.equal(backoff(1, () => 1), 6_000)
})

// Why: a verdict is waited for, also after the end, and a final ranking never changes
test('pending Submits and a provisional ranking are asked about again', () => {
  const problems = [{ own: { live: { hld: { state: 'solved' }, lld: { state: 'pending' } } } }]
  assert.equal(planContest(contest('running', { problems }), START, 0, none).wait, PENDING_MS)
  assert.equal(planContest(contest('ended', { problems }), END, 0, none).wait, PENDING_MS)
  assert.equal(planContest(contest('running', { problems }), END - 3_000, 0, none).wait, 3_000)
  assert.equal(planContest(contest('ended', { problems: [{ own: { live: null } }] }), END, 0, none), null)
  assert.equal(planRanking({ provisional: true }).wait, RANKING_MS)
  assert.equal(planRanking({ provisional: false }), null)
})

// a feed with hand-run timers, a server whose answers are given, and a page that can be hidden
function rig(answers, plan = planContest, shown) {
  const made = { perf: 0, wall: 0, hidden: false, timers: [], asked: 0, states: [] }
  made.feed = createFeed({
    load: async () => {
      const answer = answers[Math.min(made.asked++, answers.length - 1)]
      if (answer instanceof Error) throw answer
      return answer
    },
    plan,
    onState: (state) => made.states.push(state),
    clock: createClock(() => made.perf, () => made.wall),
    shown,
    hidden: () => made.hidden,
    setTimer: (run, wait) => made.timers.push({ run, wait }),
    clearTimer: () => {},
    random: none,
  })
  return made
}

// Intent: the countdown reaching the start must bring the problems without a reload
test('the feed asks again at the start, once', async () => {
  const page = rig([{ ...contest('before'), now: iso(START - 9_000) }, { ...contest('running'), now: iso(START) }])
  // two asks at once are one request
  page.feed.reload()
  page.feed.reload()
  await settle()
  assert.equal(page.asked, 1)
  assert.equal(page.timers[0].wait, 9_000)
  page.timers[0].run()
  await settle()
  assert.equal(page.states.at(-1).data.state, 'running')
  assert.equal(page.timers.length, 2)
})

// Intent: a join made while a poll is under way must still show, and the poll's older answer must not be the last word
test('a refresh during a request is followed by another one', async () => {
  const page = rig([{ ...contest('running'), now: iso(START) }])
  page.feed.reload()
  page.feed.refresh()
  await settle()
  assert.equal(page.asked, 2)
})

// Intent: performance.now can stand still during a computer's sleep; the page then asks once, not every second
test('a sleep that the page timer missed is noticed at the next tick', async () => {
  const page = rig([{ ...contest('running'), now: iso(START) }])
  await page.feed.reload()
  page.perf = page.wall = 1_000
  page.feed.check()
  assert.equal(page.asked, 1)
  page.wall += 3_600_000
  page.feed.check()
  page.feed.check()
  await settle()
  assert.equal(page.asked, 2)
})

// Intent: a tab that slept catches up, and a hidden one sends nothing
test('a hidden tab waits, and asks when it is seen again', async () => {
  const page = rig([{ ...contest('before'), now: iso(START - 9_000) }])
  await page.feed.reload()
  page.hidden = true
  page.timers[0].run()
  page.feed.wake()
  assert.equal(page.asked, 1)
  page.hidden = false
  page.feed.wake()
  await settle()
  assert.equal(page.asked, 2)
  // just answered: switching tabs again asks nothing
  page.feed.wake()
  assert.equal(page.asked, 2)
  page.perf += 6_000
  page.feed.wake()
  await settle()
  assert.equal(page.asked, 3)
})

// Why: an outage must not empty a page that already shows the contest, and nothing may run after leaving it
test('a failed refresh is retried with growing waits, and a stopped feed stays quiet', async () => {
  const down = Object.assign(new Error('down'), { status: 0 })
  const page = rig([{ ...contest('running'), now: iso(START) }, down])
  await page.feed.reload()
  await page.feed.reload()
  await page.feed.reload()
  assert.deepEqual(page.timers.slice(1).map((timer) => timer.wait), [2_000, 4_000])
  assert.equal(page.states.at(-1).error, down)
  page.feed.stop()
  await page.feed.reload()
  assert.equal(page.asked, 3)
  // a first load that fails is left to the page's "Try again"
  const first = rig([down])
  await first.feed.reload()
  assert.equal(first.timers.length, 0)
  // but the next page of a ranking whose old rows are still shown has no such button
  const turned = rig([down], planRanking, () => true)
  await turned.feed.reload()
  assert.equal(turned.timers.length, 1)
})

// Why: another person may have signed in in another tab, and a join from this page would enter them under this reader's name
test('after the session is over nothing is written to a contest, and reading goes on', async () => {
  const sent = []
  const request = createHttp({
    base: '',
    fetch: async (url, init) => {
      sent.push(`${init.method} ${url}`)
      return new Response('{}', { status: init.method === 'POST' ? 401 : 200 })
    },
  })
  const api = contestApi(request)
  // the API's own 401 ends it for the whole page
  await assert.rejects(api.join('weekly-1', 'Ada'), { status: 401 })
  assert.equal(request.isOver(), true)
  await assert.rejects(api.join('weekly-1', 'Ada'), { status: 401 })
  await api.get('weekly-1')
  assert.deepEqual(sent, ['POST /v1/contests/weekly-1/join', 'GET /v1/contests/weekly-1'])
})

// Why: the API's refusals are codes, and the reader needs a sentence
test('every refusal of a join is a sentence', () => {
  const say = (status, error, more) => joinRefusal({ status, body: { error }, ...more })
  assert.match(say(400, 'bad_name'), /3 to 20/)
  assert.match(say(409, 'name_taken'), /has that name/)
  assert.match(say(409, 'contest_over'), /is over/)
  assert.match(say(401, 'Signed out'), /signed out/)
  assert.match(say(429, 'slow', { retryAfter: 7 }), /in 7 seconds/)
  assert.equal(joinRefusal({ status: 0, error: 'Check your connection and reload.' }), 'Check your connection and reload.')
})

// Why: the reader's own state per half decides what they try next
test('each half says its own state, and the LLD says when it opens', () => {
  const half = (state, wrong = 0, solvedAt = null) => ({ state, wrong, solvedAt })
  const own = (hld, lld) => ({ hld, lld })
  assert.equal(halfState('hld', null), null)
  assert.deepEqual(halfState('hld', own(half('open'), half('open'))), { kind: 'open', text: 'Open' })
  assert.equal(halfState('lld', own(half('pending'), half('open'))).text, 'Opens after HLD')
  assert.equal(halfState('hld', own(half('open', 2), half('open'))).text, 'Open, 2 wrong')
  assert.equal(halfState('lld', own(half('solved', 0, 5), half('pending', 1))).text, 'Being judged')
  assert.equal(halfState('hld', own(half('solved', 3, 754), half('open'))).text, 'Solved 0:12:34')
})

// Why: times in the ranking and the countdown must read the same way at every size
test('times are written as h:mm:ss', () => {
  assert.equal(hms(0), '0:00:00')
  assert.equal(hms(3_661.9), '1:01:01')
  assert.equal(countdown(999), '0:00:01')
  assert.equal(countdown(-5_000), '0:00:00')
  assert.equal(countdown(90_000_000), '1 d 1:00:00')
  assert.equal(lengthWords(contest('before')), '2 h')
  assert.equal(lengthWords({ start: iso(START), end: iso(START + 5_400_000) }), '1 h 30 min')
})

// Intent: the reader's own row is always on screen, marked once
test('the own row is marked on its page and added on every other', () => {
  const rows = [{ name: 'ann' }, { name: 'bob' }]
  const here = rankingRows({ rows, own: { name: 'bob', page: 1 }, page: 1 })
  assert.deepEqual(here.rows.map((row) => row.mine), [false, true])
  assert.equal(here.extra, null)
  const away = rankingRows({ rows, own: { name: 'zed', page: 2 }, page: 1 })
  assert.deepEqual(away.rows.map((row) => row.mine), [false, false])
  assert.deepEqual(away.extra, { name: 'zed', page: 2, mine: true })
  assert.equal(rankingRows({ rows, own: null, page: 1 }).extra, null)
})

// Why: these addresses are the API's contract (docs/API-DESIGN.md 3.8)
test('the calls go to the contest routes', () => {
  const sent = []
  const api = contestApi((...args) => sent.push(args))
  api.list()
  api.mine()
  api.get('weekly-1')
  api.join('weekly-1', 'ann')
  api.ranking('weekly-1', 2)
  assert.deepEqual(sent, [
    ['GET', '/v1/contests'],
    ['GET', '/v1/contests/mine'],
    ['GET', '/v1/contests/weekly-1'],
    ['POST', '/v1/contests/weekly-1/join', { body: { name: 'ann' } }],
    ['GET', '/v1/contests/weekly-1/ranking', { query: { page: 2 } }],
  ])
})
