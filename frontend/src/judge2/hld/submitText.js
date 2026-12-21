// submitText: what the page says when Submit for HLD does not give a verdict. One function over the ApiError, so each answer of the Submit route
// (backend/judge2/hld/submit/controller.js) has its own plain sentence, and the limits are named instead of hidden behind "try again later".
import { errorText } from '../../hooks.js'

// Why these two numbers here: they are the route's own (submit/limits.js, 21 section 11), repeated because the browser cannot load the API's files. If they change
// there, a 429 still says the right thing in its Retry-After; only this sentence would be stale, and a test pins the sentence.
export const SUBMIT_LIMITS_TEXT = 'Submit for HLD allows 10 a minute and 100 a day.'

// "Try again in 5 seconds." from Retry-After; empty when the server gave no hint
const after = (err) => (err && Number.isFinite(err.retryAfter) && err.retryAfter > 0 ? ` Try again in ${err.retryAfter} second${err.retryAfter === 1 ? '' : 's'}.` : '')

export const submitErrorText = (err) => {
  if (!err || typeof err.status !== 'number') return errorText(err)
  // no answer at all: nothing reached the judge, so nothing was used up
  if (err.status === 0) return 'Could not reach the server, so nothing was submitted. Check your connection and press Submit for HLD again.'
  if (err.status === 400) return `The server did not accept this drawing: ${err.error || 'it is not a drawing'}. Nothing was submitted.`
  if (err.status === 401) return 'Your sign-in has ended. Sign in again, then press Submit for HLD.'
  if (err.status === 404) return 'Submit for HLD is not available for this problem.'
  // the two 429s: a Submit of this reader is still being judged (one at a time), or a limit was used up
  if (err.status === 429 && err.error === 'submission_pending') return `Your last Submit for HLD is still being judged. Wait for it to finish.${after(err)}`
  if (err.status === 429) return `Too many Submits. ${SUBMIT_LIMITS_TEXT}${after(err)}`
  if (err.status === 503) return `The judge is busy: its waiting line is full.${after(err)} Nothing was submitted.`
  if (err.status === 500) return 'The judge could not finish this Submit. Nothing was saved and it did not count against your limits. Press Submit for HLD again.'
  return errorText(err)
}
