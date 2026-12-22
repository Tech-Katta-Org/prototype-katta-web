// mainpy: when the screen asks the worker for main.py and what it shows after. Pure, so the rules are tested without a browser.

// The front door's name, in the file list and in the judge's errors
export const MAIN = 'main.py'

// Whether to ask now. `shown`: main.py is the open file; `complete`: every part has its file (the judge's input can be made); `main` what is held;
// `key` the drawing as it is. Why read from what is held: an answer that never came leaves nothing held, so this turns true again by itself
export const wantsMain = ({ shown, complete, main, key }) => shown && complete && main?.key !== key

// What to hold after the worker answered
export const mainAnswer = (reply, key) => ({ key, text: reply.ok ? reply.text : null, error: reply.ok ? null : reply.error?.message || 'main.py could not be made' })

// What to hold when no answer came. Why nothing after a Stop or the time limit: a fresh worker is already there, so it is asked again. Why an error is
// kept otherwise: asking again at once would start a broken Python over and over; reopening main.py tries again
export const mainFailure = (err, key) => (err.kind === 'stopped' || err.kind === 'timeout' ? null : { key, text: null, error: `main.py could not be made: ${err.message}` })
