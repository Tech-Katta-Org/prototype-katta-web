// Why this file: what the workspace saves and submits through inside a contest (problem/work.js). Only what the workspace needs: no solutions,
// notes, submissions or browser check, so a contest cannot reach them
import { markAttempted } from '../backend/attempted.js'
import { BackendError } from '../backend/error.js'
import { createGaps } from '../backend/gaps.js'
import { createLldSubmit, judgeUrls } from '../backend/lld-submit.js'
import { getProblem } from '../backend/local.js'
import { createDrafts } from './drafts.js'

// Why words of our own: the API answers with codes. The busy one promises what the API keeps: the time of this press (36-CONTEST-PLAN.md section 5)
export const REFUSALS = {
  contest_over: 'The contest is over, so this Submit was not counted. Your work is kept.',
  contest_not_started: 'The contest has not started yet. Nothing was submitted.',
  not_joined: 'You have not joined this contest. Nothing was submitted.',
  hld_first: 'Solve the HLD of this problem in this contest first: press Submit HLD. Nothing was submitted.',
  judge_busy: 'The judge is busy. Submit again within 2 minutes without changing anything: the time of this press counts.',
  // not a code of the API: a job from the normal page is in the way (`foreign`, lld-submit.js)
  normal_pending: 'An LLD Submit from the normal page is still being judged. Submit again when it is done. Nothing was submitted.',
}
// Why on the error and not thrown anew: the LLD's wait still reads the status and the body
const worded = (error) => {
  const code = error?.foreign ? 'normal_pending' : error?.body?.error
  if (Object.hasOwn(REFUSALS, code ?? '')) error.said = REFUSALS[code]
  throw error
}

// Why built here: a Submit refused in the page must read exactly as the API's own refusal
const over = () => new BackendError({ status: 409, error: 'contest_over', body: { error: 'contest_over' } })

// `solved()` answers whether the server lists this problem's HLD as solved in this run; `stale()` whether a newer run has started, which the
// server would count a Submit for; `page` and `timers` are for tests
export function contestSource({ request, userId, contest, run, end, solved, stale = () => false, page, timers }) {
  const gaps = createGaps(userId)
  const drafts = createDrafts({ gaps, contest, run, end })
  const at = (slug) => `/v1/contests/${encodeURIComponent(contest)}/problems/${encodeURIComponent(slug)}`
  const mine = (slug) => `/v1/me/problems/${encodeURIComponent(slug)}`
  // Why remembered: the page's own pass must open LLD before the contest's data has been asked again
  let passed = false
  // Why this run only: an older pass opens the normal gate, but the contest would refuse the Submit (hld_first)
  const hldSolved = () => passed || solved()

  // Why the key holds contest and run: a job sent from the normal page, or in another run, must never pass for this one's
  const own = (slug) => `${contest}.${run}.${slug}`
  const lld = createLldSubmit({
    request,
    gaps: {
      pendingSubmit: (slug) => gaps.pendingSubmit(own(slug)),
      keepSubmit: (slug, record) => gaps.keepSubmit(own(slug), record),
      dropSubmit: (slug) => gaps.dropSubmit(own(slug)),
    },
    urls: { ...judgeUrls(mine), post: (slug) => `${at(slug)}/lld`, read: (slug, id) => `${at(slug)}/lld/${encodeURIComponent(id)}` },
    page,
    timers,
    postFirst: true,
    onlyOwn: true,
  })

  return {
    ...drafts,
    // the contest's Submit runs every test on the server
    HIDDEN_TESTS: true,
    getProblem,
    hldSolved,
    async submitHld(slug, design) {
      if (stale()) worded(over())
      const answer = await request('POST', `${at(slug)}/hld`, { body: { design } }).catch(worded)
      passed ||= answer.submission.passed
      // as the normal page does, so a failed try shows on the rest of the site
      if (!answer.submission.passed) await markAttempted(request, slug)
      return answer
    },
    async askLldGate(slug, drawing) {
      if (!hldSolved()) return { open: false, reason: 'no_record' }
      const { open, reason } = await request('POST', `${mine(slug)}/lld/gate`, { body: { drawing } })
      return open ? { open } : { open, reason }
    },
    // Why still one tick to the POST: an async function runs up to its first await at once
    async submitLld(slug, body, options) {
      if (stale()) worded(over())
      return lld.submitLld(slug, body, options).catch(worded)
    },
    // Why only with a record of this run: `latest` also knows jobs sent outside the contest, whose verdict must not show as the contest's
    resumeLld: async (slug, options) => (gaps.pendingSubmit(own(slug)) ? lld.resumeLld(slug, options) : null),
  }
}
