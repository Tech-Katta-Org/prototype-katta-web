// Why this file: the page's one way to the price worker. Unlike a Run, a newer question simply replaces the older one, and nothing here can stop or delay the judge

// the judge's own limit: it covers the first download on a slow line
export const LIMIT_MS = 20_000

// Why a factory: tests give it a fake worker and fake timers
export function createPricer({ spawn, limit = LIMIT_MS, timers = globalThis }) {
  let worker = null
  let pending = null
  let ids = 0

  // Why the pending question is forgotten without an answer: its drawing is no longer on screen
  function forget() {
    if (pending) timers.clearTimeout(pending.timer)
    pending = null
  }
  // Why the worker is thrown away: the browser remembers a failed import inside it, so only a new one can try again
  function fail() {
    const asked = pending
    stop()
    asked?.reject(new Error('unavailable'))
  }
  function stop() {
    forget()
    worker?.terminate()
    worker = null
  }

  function ask(request) {
    forget()
    return new Promise((resolve, reject) => {
      const id = ++ids
      // Why a limit: a worker that never answers must end in "unavailable", not in loading for ever
      pending = { id, resolve, reject, timer: timers.setTimeout(fail, limit) }
      try {
        if (!worker) {
          worker = spawn()
          worker.onmessage = ({ data }) => {
            // "ready" and late answers to replaced questions are dropped
            if (data.id === undefined || data.id !== pending?.id) return
            if (data.failed) return fail()
            const asked = pending
            forget()
            asked.resolve(data.answer)
          }
          worker.onerror = fail
        }
        worker.postMessage({ ...request, id, mode: 'price' })
      } catch {
        fail()
      }
    })
  }

  return { ask, stop }
}
