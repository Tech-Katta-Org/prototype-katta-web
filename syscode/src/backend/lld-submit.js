// Why this file: Submit for LLD over the API. The server only queues the job (202), so the page waits for it, and a reload or a leave must
// find the same job again instead of sending another one
import { pollSubmission } from '@renovate/judge2/lld/submit.js'
import { BackendError } from './error.js'

// Why a margin: the server's clock and this one differ, and the row it made is compared with the time of the press
const SKEW_MS = 60_000
// Why a stand-in: without a page (in Node) nothing is ever hidden
const NO_PAGE = { hidden: false, addEventListener() {}, removeEventListener() {} }

// Why its own kind: a wait that was given up is no failure and says nothing to the reader
const left = () => Object.assign(new Error('left'), { kind: 'left' })

// Why marked: from here on the server has the code, so no words may say that nothing was submitted
const accepted = (error) => Object.assign(error, { sent: true })

// Whether `submission` can be the job of the press that wrote `record`. Why `seen` (the newest id before that press) beside the time: an earlier
// job can be younger than the clock margin
const madeBy = (record, submission) =>
  record.id ? record.id === submission.id : submission.id !== record.seen && Date.parse(submission.createdAt) >= record.at - SKEW_MS
// Why null without `seen` (a record from before it was kept, or a failed look): the job may be another one, so its code is not known
const sentBy = (record, submission) => (record && madeBy(record, submission) && (record.id || record.seen !== undefined) ? record.sent : null)

// Why a parameter: a contest sends and reads through its own routes, while `latest` stays the judge's own, as only it can find a job by problem
export const judgeUrls = (path) => ({
  post: (slug) => `${path(slug)}/lld/submissions`,
  read: (slug, id) => `${path(slug)}/lld/submissions/${encodeURIComponent(id)}`,
  latest: (slug) => `${path(slug)}/lld/submissions/latest`,
})

// `gaps` keeps in this browser what is on its way: { id, at, sent, seen }; `page` and `timers` are replaced in tests.
// Both switches are off for the normal page; a contest turns them on. `postFirst`: the server's time of arrival counts, so nothing is asked
// before the POST. `onlyOwn`: `latest` also knows jobs sent elsewhere, so a job found there is used only once `urls.read` has answered for it
export function createLldSubmit({ request, gaps, path, page = globalThis.document ?? NO_PAGE, timers, urls = judgeUrls(path), postFirst = false, onlyOwn = false }) {
  // Why remembered: without a look before the POST, this is how an earlier job is told from this press's after its record is gone
  const followed = new Map()

  // Why asked again with the smaller record: a full browser must still find the job, and only loses the mark for later edits
  const keep = (slug, record) => gaps.keepSubmit(slug, record) || gaps.keepSubmit(slug, { ...record, sent: null })

  // Why null on failure: these two looks only help, and the request that matters tells its own failure
  const ask = (url) => request('GET', url).catch(() => null)

  // Why three answers: only a 404 says the job is someone else's; any other failure says nothing, so the record must stay
  const whose = async (slug, id) => {
    if (!onlyOwn) return 'own'
    try {
      await request('GET', urls.read(slug, id))
      return 'own'
    } catch (error) {
      return error.status === 404 ? 'foreign' : 'unknown'
    }
  }

  // Looks until the job is done. Why renovate's loop: it slows down, rests while the page is hidden and gives up only after many failures
  const wait = (slug, id, { signal, onWait }) =>
    new Promise((resolve, reject) => {
      if (signal?.aborted) return reject(left())
      const give = () => {
        stop()
        reject(left())
      }
      const end = (settle, value) => {
        signal?.removeEventListener('abort', give)
        settle(value)
      }
      const stop = pollSubmission({
        ...timers,
        doc: page,
        read: () => request('GET', urls.read(slug, id)),
        onRow: (answer) => (answer.submission.status === 'done' ? end(resolve, answer) : onWait?.(answer.submission.status)),
        onFail: (error) => end(reject, accepted(error)),
      })
      signal?.addEventListener('abort', give)
    })

  // Why dropped only once the result is in hand: a page closed before that must find the job next time
  async function follow(slug, submission, sent, options) {
    followed.set(slug, submission.id)
    options.onWait?.(submission.status)
    const answer = await wait(slug, submission.id, options)
    gaps.dropSubmit(slug)
    return { ...answer, sent }
  }

  // the newest job of this problem on the server, or null
  const latest = async (slug) => (await ask(urls.latest(slug))) ?? null
  const unfinished = (answer) => answer?.submission && answer.submission.status !== 'done'

  async function submitLld(slug, body, options = {}) {
    // Why asked first: with no runner the job would be queued and end as Judge Error, after a wait and at the cost of one of the day's Submits
    if (!postFirst) {
      const health = await ask('/health')
      if (health?.judge?.reachable === 0) throw new BackendError({ status: 503, error: 'no_runner', body: { error: 'no_runner' } })
    }
    const before = gaps.pendingSubmit(slug)
    const sent = options.sent ?? null
    // Why looked at first: a job that is there already must never pass for this press's. With `postFirst` the newest one known here stands in
    let seen = before?.id ?? followed.get(slug) ?? before?.seen ?? null
    if (!postFirst) {
      const newest = await latest(slug)
      seen = newest ? (newest.submission?.id ?? null) : undefined
    }
    const press = { id: null, at: Date.now(), sent, seen }
    // Why kept before sending: a page closed while the request is under way must still look for the job
    keep(slug, press)
    let submission
    try {
      ;({ submission } = await request('POST', urls.post(slug), { body }))
    } catch (error) {
      // Why looked up: an answer lost on the way, or a job still running for this problem, is found and waited for, never sent twice
      const running = error.status === 0 || error.body?.error === 'submission_pending' ? await latest(slug) : null
      const whom = unfinished(running) ? await whose(slug, running.submission.id) : null
      if (whom === 'own') {
        const { submission: found } = running
        // Why never ours after a refusal: the server made no job for this press
        const ours = error.status === 0 && found.id !== before?.id && madeBy(press, found)
        const its = sentBy(ours ? press : before, found)
        keep(slug, { id: found.id, at: press.at, sent: its })
        // Why not said when the code is the same: its verdict is then the one that was asked for
        const earlier = !ours && !(its && JSON.stringify(its) === JSON.stringify(sent))
        try {
          return { ...(await follow(slug, found, its, options)), earlier }
        } catch (failure) {
          throw Object.assign(failure, { earlier })
        }
      }
      // Why marked: the caller can then say that the job in the way is not one of its own
      if (whom === 'foreign' && error.body?.error === 'submission_pending') error.foreign = true
      // Why the older record comes back: this press made no job, and an earlier one may still be unread. Why one is kept on 'unknown' too: the
      // job in the way may be this caller's, and a reload looks only with a record. Without the code, which is not that job's
      if (error.status !== 0) {
        if (before) keep(slug, before)
        else if (whom === 'unknown') keep(slug, { ...press, sent: null })
        else gaps.dropSubmit(slug)
      }
      throw error
    }
    keep(slug, { id: submission.id, at: press.at, sent })
    return follow(slug, submission, sent, options)
  }

  // What a reload or a return finds: the result of the job under way or finished meanwhile, else null. Sends nothing
  async function resumeLld(slug, options = {}) {
    const record = gaps.pendingSubmit(slug)
    if (record?.id) {
      try {
        return await follow(slug, { id: record.id }, record.sent, options)
      } catch (error) {
        if (error.status !== 404) throw error
        gaps.dropSubmit(slug)
        return null
      }
    }
    // Why the server is asked too: the page may have closed before the answer, or the Submit was made on another device
    const answer = await latest(slug)
    if (unfinished(answer)) {
      const whom = await whose(slug, answer.submission.id)
      // Why dropped: the job in progress is not one of this caller's, so there is nothing of its own to wait for
      if (whom === 'foreign') gaps.dropSubmit(slug)
      if (whom !== 'own') return null
      const its = sentBy(record, answer.submission)
      keep(slug, { id: answer.submission.id, at: Date.now(), sent: its })
      return follow(slug, answer.submission, its, options)
    }
    if (!record || !answer?.submission || !madeBy(record, answer.submission)) return null
    const whom = await whose(slug, answer.submission.id)
    if (whom === 'unknown') return null
    gaps.dropSubmit(slug)
    if (whom === 'foreign') return null
    followed.set(slug, answer.submission.id)
    return { submission: answer.submission, result: answer.result, sent: sentBy(record, answer.submission) }
  }

  return { submitLld, resumeLld }
}
