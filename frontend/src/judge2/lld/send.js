// send: the two pure rules of the old "Try an endpoint" tab that the "Send a request" panel (L12b) can use; its styles are still problem.css's `.try-*`.

// What the reader typed into the request box: { args } for a JSON object, else { error } in plain words. Why checked here: a typo must not start Python
export const parseArgs = (text) => {
  let v
  try {
    v = JSON.parse(text)
  } catch {
    return { error: 'The request is not valid JSON. Write it like {"code": "abc"}.' }
  }
  if (v === null || typeof v !== 'object' || Array.isArray(v)) return { error: 'The request must be an object, like {"code": "abc"}.' }
  return { args: v }
}

// The colour class of a status: 2xx good, 3xx plain, 4xx a warning (the reader's request or the problem's own error), 5xx bad. The number is shown too,
// so nothing is told by colour alone
export const statusTone = (status) => (status >= 500 ? 'bad' : status >= 400 ? 'warn' : status >= 300 ? 'info' : status >= 200 ? 'ok' : 'muted')
