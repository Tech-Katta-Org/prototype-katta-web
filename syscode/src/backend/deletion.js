// Why this file: deleting cannot be undone and its answer can get lost, so what really happened is decided in one place, tested in Node

// Why a sentence for every answer: the reader must know whether the account is still there
const kept = (text) => ({ state: 'kept', text })

// Why not "deleted": the session also ends when another tab signs out, and calling that a deletion would wipe unsaved work of a living account
const CANNOT_TELL = { state: 'unknown', text: 'You are signed out, so this page cannot tell whether your account was deleted. Nothing in this browser was removed. Reload the page and sign in to see.' }

// The API's route is DELETE /v1/me with the typed phrase; 204 means deleted (API controllers/meController.js).
// `unsure` is true when an earlier try lost its answer: a signed-out answer then means that try did delete.
// Answers { state: 'deleted' | 'kept' | 'unknown', text }. Only 'deleted' lets the page remove the browser's copy
export async function deleteAccount({ request, auth }, phrase, { unsure = false } = {}) {
  if (unsure && request.isOver()) return CANNOT_TELL
  try {
    await request('DELETE', '/v1/me', { body: { confirm: phrase } })
    return { state: 'deleted' }
  } catch (error) {
    const { status, retryAfter } = error
    if (status === 401) return unsure ? { state: 'deleted' } : kept('You are signed out, so nothing was deleted. Reload the page, sign in and try again.')
    if (status === 429) return kept(`Too many requests, so nothing was deleted. Wait ${retryAfter ?? 60} seconds and try again.`)
    // the one account the API never deletes: the shared one of a test deployment
    if (error.body?.error === 'test_account') return kept('This is a shared test account, which cannot be deleted.')
    if (status >= 400 && status < 500) return kept('The server refused, so nothing was deleted. Reload the page and try again.')
    // Why asked: with no answer, or a server fault, the account may or may not be gone; the session tells
    try {
      // null is "signed out": the account's sessions are deleted with it
      if (await auth.me()) return kept('That did not work, and your account is still there. Try again.')
      return request.isOver() ? CANNOT_TELL : { state: 'deleted' }
    } catch {
      return { state: 'unknown', text: 'The connection was lost, so we cannot tell whether your account was deleted. Nothing in this browser was removed. Check your connection, then press Delete my account again.' }
    }
  }
}
