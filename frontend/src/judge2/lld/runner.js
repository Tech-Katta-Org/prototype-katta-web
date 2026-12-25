// The page's side of Run for LLD: one worker, a time limit, Stop, and a fresh worker afterwards. The worker and the timer are injected, so these rules are
// unit-tested without a browser.

// Why 30 s: a Run takes a few seconds; the judge's own line budget ends nearly every runaway loop long before this, so it only catches what that cannot
// see (long built-in work on big data)
export const RUN_LIMIT_MS = 30000
// Why longer for a Submit: it runs the hidden tests too, and on the reference solutions the slowest single test took 24 s on a fast machine
export const SUBMIT_LIMIT_MS = 60000
// Why 90 s: slow but honest code that still finishes one test after another deserves its answer, and nobody waits longer than this
export const HARD_LIMIT_MS = 90000

// Why an error with a kind: the screen words a stop, a time limit and a broken worker differently
const failure = (kind, message = '') => Object.assign(new Error(message), { kind })

// makeWorker: () => Worker. boot: the worker's first message. onLoad({ state: 'loading' | 'ready' | 'failed', pct, message }) follows Python's loading.
// Returns { call(message, onStep) -> Promise of the worker's answer, stop(), dispose() }. A time limit rejects with `at`, the last test the worker
// named, and `hard` when the run was still advancing at the hard end.
export const createLldRunner = ({ makeWorker, boot, onLoad = () => {}, setTimer = setTimeout, clearTimer = clearTimeout, limitMs = RUN_LIMIT_MS, hardMs = HARD_LIMIT_MS, now = Date.now }) => {
  let worker = null
  let nextId = 0
  let disposed = false
  const waiting = new Map()

  // Ends the worker and fails everything still waiting on it. Why terminate: nothing else can stop Python in the middle of a loop
  const end = (kind, message) => {
    if (!worker) return
    worker.terminate()
    worker = null
    for (const call of waiting.values()) {
      clearTimer(call.timer)
      call.reject(Object.assign(failure(kind, message), call.at && { at: call.at }, call.hard && { hard: true }))
    }
    waiting.clear()
  }

  // Why one timer, set again at each test: it ends a run in which no test finishes for limitMs, and any run at hardMs
  const arm = (call) => {
    clearTimer(call.timer)
    const left = call.since + hardMs - now()
    call.timer = setTimer(() => {
      // Why noted: the two endings need different words
      call.hard = left < call.limit
      end('timeout')
      start()
    }, Math.max(0, Math.min(call.limit, left)))
  }

  const start = () => {
    if (disposed) return
    const own = makeWorker()
    worker = own
    onLoad({ state: 'loading', pct: 0 })
    own.onmessage = (e) => {
      // Why checked: a message already on its way from an ended worker must not answer for the new one
      if (worker !== own) return
      const m = e.data
      if (m.t === 'progress') return onLoad({ state: 'loading', pct: m.pct })
      if (m.t === 'ready') return onLoad({ state: 'ready', pct: 100 })
      if (m.t === 'failed') {
        onLoad({ state: 'failed', message: m.message })
        return end('load', m.message)
      }
      const call = waiting.get(m.id)
      if (!call) return undefined
      if (m.t === 'started') {
        call.since = now()
        return arm(call)
      }
      if (m.t === 'step') {
        const { t, id, ...at } = m
        call.at = at
        arm(call)
        return call.onStep?.(at)
      }
      clearTimer(call.timer)
      waiting.delete(m.id)
      return m.t === 'done' ? call.resolve(m.value) : call.reject(failure('error', m.message))
    }
    own.onerror = (e) => {
      if (worker !== own) return
      const message = (e && e.message) || 'the Python worker could not start'
      onLoad({ state: 'failed', message })
      end('load', message)
    }
    own.postMessage(boot)
  }

  start()
  return {
    call(message, onStep) {
      // Why started here: after a failed load the next Run is the retry
      if (!worker) start()
      if (!worker) return Promise.reject(failure('stopped'))
      nextId += 1
      const id = nextId
      return new Promise((resolve, reject) => {
        waiting.set(id, { resolve, reject, onStep, limit: message.t === 'submit' ? SUBMIT_LIMIT_MS : limitMs, timer: undefined })
        worker.postMessage({ ...message, id })
      })
    },
    // Why a new worker at once: the next Run should not wait for the load to begin
    stop() {
      end('stopped')
      start()
    },
    dispose() {
      disposed = true
      end('stopped')
    },
  }
}
