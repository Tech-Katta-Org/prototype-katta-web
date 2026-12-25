// Why this file: what the workspace saves and submits through inside a contest (problem/work.js). Only what the workspace needs: no solutions,
// notes, submissions or browser check, so a contest cannot reach them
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
}
// Why on the error and not thrown anew: the LLD's wait still reads the status and the body
const worded = (error) => {
  const code = error?.body?.error
  if (Object.hasOwn(REFUSALS, code ?? '')) error.said = REFUSALS[code]
  throw error
}

// `solved()` answers whether the server lists this problem's HLD as solved in this run; `page` and `timers` are for tests
export function contestSource({ request, userId, contest, run, end, solved, page, timers }) {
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
  })

  return {
    ...drafts,
    // the contest's Submit runs every test on the server
    HIDDEN_TESTS: true,
    getProblem,
    hldSolved,
    async submitHld(slug, design) {
      const answer = await request('POST', `${at(slug)}/hld`, { body: { design } }).catch(worded)
      passed ||= answer.submission.passed
      return answer
    },
    async askLldGate(slug, drawing) {
      if (!hldSolved()) return { open: false, reason: 'no_record' }
      const { open, reason } = await request('POST', `${mine(slug)}/lld/gate`, { body: { drawing } })
      return open ? { open } : { open, reason }
    },
    submitLld: (slug, body, options) => lld.submitLld(slug, body, options).catch(worded),
    // Why only with a record of this run: `latest` also knows jobs sent outside the contest, whose verdict must not show as the contest's
    resumeLld: async (slug, options) => (gaps.pendingSubmit(own(slug)) ? lld.resumeLld(slug, options) : null),
  }
}
