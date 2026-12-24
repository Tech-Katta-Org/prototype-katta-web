// Why one error type: pages handle a refusal the same way whether it came from the browser or the API
export class BackendError extends Error {
  constructor({ status, error, retryAfter = null, body = null }) {
    super(error)
    this.name = 'BackendError'
    // the HTTP status, or the closest one for a failure inside the browser
    this.status = status
    // words that can be shown to the visitor
    this.error = error
    // seconds to wait, set by a 429
    this.retryAfter = retryAfter
    this.body = body
  }
}
