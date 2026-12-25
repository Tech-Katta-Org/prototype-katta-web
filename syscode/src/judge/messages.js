// Why this file: what the reader is told when a Run or Submit does not answer, for the browser today and for the API later (submit/controller.js)

const wait = (seconds) => (seconds > 90 ? `${Math.ceil(seconds / 60)} minutes` : `${seconds || 1} seconds`)

// `reload` for a file that did not arrive; `retry` when the same press can work
export function failureOf(error) {
  const status = error?.status
  const code = error?.body?.error
  const say = (message, extra) => ({ message, reload: false, retry: true, ...extra })
  // Why first: a contest's refusal brings its own sentence (contest/source.js), and only a busy judge is worth the same press again
  if (error?.said) return say(error.said, { retry: code === 'judge_busy' })
  if (status === 401) return say('Sign in to submit. Your drawing is kept.', { retry: false })
  if (status === 429) {
    if (code === 'submission_pending' || error.error === 'submission_pending') return say('Your last Submit is still being judged. Try again in a moment.')
    return say(error.retryAfter ? `Too many submissions. Try again in ${wait(error.retryAfter)}.` : 'Too many submissions. Try again later.')
  }
  if (status === 503) return say('The judge is busy. Try again in a few seconds.')
  if (status === 0) return say(error.error ?? 'Check your connection and reload.', { reload: true, retry: false })
  // Why not the API's `error` for the rest: it can be a code such as judge_error, which says nothing to a reader
  return say(error?.body?.judge && error.error ? error.error : 'The judge could not answer. Try again.')
}
