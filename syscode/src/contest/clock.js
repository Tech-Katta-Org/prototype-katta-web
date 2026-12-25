// Why pure: contest times are the server's, and when to ask again decides what a whole room of readers sends; both are tested without a browser

// Why spread: every reader's countdown ends in the same instant, and they must not all ask in it
const SPREAD_MS = 4_000
// Why growing and capped: a server whose state has not moved yet is asked again, less and less often
const RETRY_MS = 2_000
const RETRY_MAX_MS = 60_000
// Why a limit: a timer longer than 24 days fires at once, and a contest can be weeks away
const LONGEST_WAIT_MS = 6 * 60 * 60 * 1000
// Why these: a verdict is awaited, a ranking is only watched
export const PENDING_MS = 10_000
export const RANKING_MS = 30_000

// Why above a second: the two timers never agree to the millisecond
const JUMP_MS = 2_000

// Why performance.now and not Date.now: changing the computer's clock during the visit must change nothing
export function createClock(perf = () => performance.now(), wall = Date.now) {
  let offset = 0
  let gap = wall() - perf()
  return {
    // every answer carries the server's time
    see(serverNow) {
      offset = Date.parse(serverNow) - perf()
      gap = wall() - perf()
    },
    now: () => perf() + offset,
    // Why: some browsers stop performance.now while the computer sleeps, so the time left would be too long. The wall clock only tells that this
    // may have happened, never the time. True once per jump, so a failing server is not asked every second
    jumped() {
      const before = gap
      gap = wall() - perf()
      return Math.abs(gap - before) > JUMP_MS
    },
  }
}

// the next instant at which a contest's state changes, or null once it is over
export const boundaryOf = ({ state, start, end }) => (state === 'before' ? Date.parse(start) : state === 'running' ? Date.parse(end) : null)

// Why random on top: readers who failed together must not retry together
export const backoff = (misses, random = Math.random) => Math.min(RETRY_MS * 2 ** misses, RETRY_MAX_MS) + random() * RETRY_MS

// Why `overdue`: a boundary that has passed while the server still says the old state is retried with growing waits
function boundaryWait(contests, now, misses, random) {
  const next = Math.min(...contests.map((c) => boundaryOf(c) ?? Infinity))
  if (next === Infinity) return null
  if (next <= now) return { wait: backoff(misses, random), overdue: true }
  return { wait: Math.min(next - now + random() * SPREAD_MS, LONGEST_WAIT_MS), overdue: false }
}

// the list changes only when one of its contests starts or ends
export const planList = ({ contests }, now, misses, random = Math.random) => boundaryWait(contests, now, misses, random)

const isPending = (problem) => ['hld', 'lld'].some((half) => [problem.own.live, problem.own.virtual].some((own) => own?.[half].state === 'pending'))

// a contest page asks at its boundaries, and sooner while one of the reader's Submits is being judged
export function planContest(data, now, misses, random = Math.random) {
  // Why the private run too: its end changes the page as the contest's does
  const runs = data.virtual?.state === 'running' ? [{ state: 'running', end: data.virtual.endsAt }] : []
  const boundary = boundaryWait([data, ...runs], now, misses, random)
  if (!data.problems?.some(isPending)) return boundary
  return boundary && boundary.wait < PENDING_MS ? boundary : { wait: PENDING_MS, overdue: false }
}

// "provisional" is true while the contest runs and until everything is judged
export const planRanking = ({ provisional }) => (provisional ? { wait: RANKING_MS, overdue: false } : null)

// The run a Submit would count for now: `key` keeps its work apart, `own` names its state in the problems. Null when there is none
export function runOf({ state, end, entry, virtual }) {
  if (state === 'running' && entry) return { key: 'live', own: 'live', end }
  if (state === 'ended' && virtual?.state === 'running') return { key: virtual.startedAt, own: 'virtual', end: virtual.endsAt }
  return null
}

// The run a workspace is on: the one it has (`held`), else the running one, else what `left` finds after the end.
// Why the held one first: an open workspace never changes its run by itself, as the reader may be typing in it
export const holdRun = (held, data, left) => held ?? runOf(data) ?? left()

// The running run that is not the workspace's (`key`), else null. Why: the server counts a Submit for the newer run, so the page must know
export function newerRun(key, data) {
  const running = runOf(data)
  return running && running.key !== key ? running : null
}

// Why five minutes: time enough to Submit what is there
const LAST_MS = 5 * 60_000
export const runPhase = (end, now) => (Date.parse(end) <= now ? 'over' : Date.parse(end) - now <= LAST_MS ? 'last' : 'on')
