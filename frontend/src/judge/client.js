// The page's side of Run (FRONTEND.md 7.1): owns the judge workers, shows their loading progress, ends one that runs too long, and keeps one loaded spare.
// Plain JavaScript with the worker, the timer and the clock injected, so the rules (a fresh worker per Run, the 30 s backstop, the spare) are unit-tested without a browser.

// Why 30 s: the same wall-clock backstop as the server's judge (JUDGE.md 5.3); the line counts end nearly every runaway code long before it
export const BACKSTOP_MS = 30000

// Why the server's own wording: a reader who sees "cut off by the time limit" here and on Submit knows it is the same rule (core/verdict.js TIMEOUT_MESSAGE)
const TIMEOUT_MESSAGE = 'cut off by the time limit; long built-in work on big data is the usual cause'

// What the backstop returns instead of a judge result. Run never decides a verdict (JUDGE.md 6.2), so this is advice about this device, not a grade.
export const timeoutResult = () => ({
  verdict: 'Judge Timeout',
  stage: 'run',
  message: `${TIMEOUT_MESSAGE} (Run was cut off on this device)`,
  passed: 0,
  total: 0,
  hiddenPassed: false,
  results: [],
  hints: [],
})

// makeWorker: () => Worker. Returns { run, warm, dispose }.
export const createRunner = ({ makeWorker, setTimer = setTimeout, clearTimer = clearTimeout, backstopMs = BACKSTOP_MS }) => {
  let spare = null
  let disposed = false
  let nextId = 1
  const live = new Set()

  // One worker that is loading or loaded, with what it last said about its progress (a Run that starts after the loading began must still see it).
  const start = () => {
    const slot = { worker: makeWorker(), pct: 0, onProgress: null, dead: false }
    live.add(slot)
    slot.ready = new Promise((resolve, reject) => {
      slot.worker.onmessage = (e) => {
        const m = e.data
        if (m.t === 'progress') {
          slot.pct = m.pct
          if (slot.onProgress) slot.onProgress(m.pct)
        } else if (m.t === 'ready') resolve()
        else if (m.t === 'failed') reject(new Error(m.message))
      }
      slot.worker.onerror = (e) => reject(new Error((e && e.message) || 'The Python worker could not start'))
    })
    // a spare nobody used that failed to load is not an unhandled rejection; the Run that takes it sees the same error through slot.ready
    slot.ready.catch(() => {})
    return slot
  }

  // Why terminate: every Run gets a fresh worker (JUDGE.md 6.2), so the one that ran is never reused
  const end = (slot) => {
    slot.dead = true
    live.delete(slot)
    slot.worker.terminate()
  }

  // Why a spare: loading Python takes seconds, and the second Run should not wait for it. Started after a Run, not before the first, so the first Run's download is not shared.
  const refill = () => {
    if (!disposed && !spare) spare = start()
  }

  // payload: { judge, canvas, files }. onProgress(pct) while Python loads. Resolves with the judge's result, the backstop's result, or rejects with an Error.
  const run = async (payload, onProgress = () => {}) => {
    if (disposed) throw new Error('The page is closing')
    const slot = spare && !spare.dead ? spare : start()
    spare = null
    slot.onProgress = onProgress
    onProgress(slot.pct)
    try {
      await slot.ready
    } catch (err) {
      end(slot)
      throw err
    }
    const id = nextId++
    return new Promise((resolve, reject) => {
      let timer = null
      const finish = (fn, value) => {
        if (timer !== null) clearTimer(timer)
        end(slot)
        refill()
        fn(value)
      }
      // Why an abort hook: leaving the page ends the worker mid-Run, and the page's await must not hang on a worker that can no longer answer
      slot.abort = (err) => finish(reject, err)
      slot.worker.onmessage = (e) => {
        const m = e.data
        if (m.id !== id) return
        // Why the clock starts at 'started': the download and Python's start-up are not the reader's code and must not eat the 30 s
        if (m.t === 'started') timer = setTimer(() => finish(resolve, timeoutResult()), backstopMs)
        else if (m.t === 'result') finish(resolve, m.result)
        else if (m.t === 'error') finish(reject, new Error(m.message))
      }
      slot.worker.onerror = (e) => finish(reject, new Error((e && e.message) || 'The judge worker stopped'))
      slot.worker.postMessage({ t: 'run', id, ...payload })
    })
  }

  return {
    run,
    // starts loading without running anything (a caller that knows a Run is coming)
    warm: refill,
    dispose() {
      disposed = true
      for (const slot of [...live]) {
        if (slot.abort) slot.abort(new Error('The page is closing'))
        else end(slot)
      }
      spare = null
    },
  }
}
