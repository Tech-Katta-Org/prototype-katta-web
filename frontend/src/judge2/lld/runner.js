// The page's side of Run for LLD: one worker, a time limit, Stop, and a fresh worker afterwards. The worker and the timer are injected, so these rules are
// unit-tested without a browser.

// Why 30 s: a Run takes a few seconds; the judge's own line budget ends nearly every runaway loop long before this, so it only catches what that cannot
// see (long built-in work on big data)
export const RUN_LIMIT_MS = 30000

// Why an error with a kind: the screen words a stop, a time limit and a broken worker differently
const failure = (kind, message = '') => Object.assign(new Error(message), { kind })

// makeWorker: () => Worker. boot: the worker's first message. onLoad({ state: 'loading' | 'ready' | 'failed', pct, message }) follows Python's loading.
// Returns { call(message) -> Promise of the worker's answer, stop(), dispose() }.
export const createLldRunner = ({ makeWorker, boot, onLoad = () => {}, setTimer = setTimeout, clearTimer = clearTimeout, limitMs = RUN_LIMIT_MS }) => {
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
      call.reject(failure(kind, message))
    }
    waiting.clear()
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
        call.timer = setTimer(() => {
          end('timeout')
          start()
        }, limitMs)
        return undefined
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
    call(message) {
      // Why started here: after a failed load the next Run is the retry
      if (!worker) start()
      if (!worker) return Promise.reject(failure('stopped'))
      nextId += 1
      const id = nextId
      return new Promise((resolve, reject) => {
        waiting.set(id, { resolve, reject, timer: undefined })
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
