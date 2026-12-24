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

// `gaps` keeps in this browser what is on its way: { id, at, sent }; `page` and `timers` are replaced in tests
export function createLldSubmit({ request, gaps, path, page = globalThis.document ?? NO_PAGE, timers }) {
  // Why asked again with the smaller record: a full browser must still find the job, and only loses the mark for later edits
  const keep = (slug, record) => gaps.keepSubmit(slug, record) || gaps.keepSubmit(slug, { ...record, sent: null })

  // Why null on failure: these two looks only help, and the request that matters tells its own failure
  const ask = (url) => request('GET', url).catch(() => null)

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
        read: () => request('GET', `${path(slug)}/lld/submissions/${encodeURIComponent(id)}`),
        onRow: (answer) => (answer.submission.status === 'done' ? end(resolve, answer) : onWait?.(answer.submission.status)),
        onFail: (error) => end(reject, accepted(error)),
      })
      signal?.addEventListener('abort', give)
    })

  // Why dropped only once the result is in hand: a page closed before that must find the job next time
  async function follow(slug, submission, sent, options) {
    options.onWait?.(submission.status)
    const answer = await wait(slug, submission.id, options)
    gaps.dropSubmit(slug)
    return { ...answer, sent }
  }

  // the newest job of this problem on the server, or null
  const latest = async (slug) => (await ask(`${path(slug)}/lld/submissions/latest`)) ?? null
  const unfinished = (answer) => answer?.submission && answer.submission.status !== 'done'

  async function submitLld(slug, body, options = {}) {
    // Why asked first: with no runner the job would be queued and end as Judge Error, after a wait and at the cost of one of the day's Submits
    const health = await ask('/health')
    if (health?.judge?.reachable === 0) throw new BackendError({ status: 503, error: 'no_runner', body: { error: 'no_runner' } })
    const before = gaps.pendingSubmit(slug)
    const sent = options.sent ?? null
    const at = Date.now()
    // Why kept before sending: a page closed while the request is under way must still look for the job
    keep(slug, { id: null, at, sent })
    let submission
    try {
      ;({ submission } = await request('POST', `${path(slug)}/lld/submissions`, { body }))
    } catch (error) {
      // Why looked up: an answer lost on the way, or a job still running for this problem, is found and waited for, never sent twice
      const running = error.status === 0 || error.body?.error === 'submission_pending' ? await latest(slug) : null
      if (unfinished(running)) {
        const its = error.status === 0 ? sent : (before?.sent ?? null)
        keep(slug, { id: running.submission.id, at, sent: its })
        return follow(slug, running.submission, its, options)
      }
      // Why the older record comes back: this press made no job, and an earlier one may still be unread
      if (error.status !== 0) before ? keep(slug, before) : gaps.dropSubmit(slug)
      throw error
    }
    keep(slug, { id: submission.id, at, sent })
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
      keep(slug, { id: answer.submission.id, at: Date.now(), sent: record?.sent ?? null })
      return follow(slug, answer.submission, record?.sent ?? null, options)
    }
    if (!record || !answer?.submission || Date.parse(answer.submission.createdAt) < record.at - SKEW_MS) return null
    gaps.dropSubmit(slug)
    return { submission: answer.submission, result: answer.result, sent: record.sent }
  }

  return { submitLld, resumeLld }
}
