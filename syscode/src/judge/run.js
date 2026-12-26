// Why this file: the page's one way to the worker, with a time limit, Stop, one run at a time and words for every failure
import { BackendError } from '../backend/error.js'

// far above the judge's own tens of milliseconds, and it covers the first download on a slow line
export const LIMIT_MS = 20_000

// the status of each failure; 0 is "a file did not arrive", which only a reload mends
const FAILURES = {
  stopped: [499, 'Stopped.'],
  timeout: [504, 'The judge took too long. Try again.'],
  crash: [500, 'The judge stopped working. Try again.'],
  missing: [0, 'The judge could not be loaded. Check your connection and reload.'],
  busy: [409, 'A run is already going.'],
}
export const judgeError = (kind) => new BackendError({ status: FAILURES[kind][0], error: FAILURES[kind][1], body: { judge: kind } })

// Why a factory: tests give it a fake worker and fake timers
export function createRunner({ spawn, limit = LIMIT_MS, timers = globalThis }) {
  let worker = null
  let ready = false
  let pending = null
  // Why the last answer of each kind is kept: a second Run on the unchanged drawing answers at once
  const last = new Map()
  let ids = 0

  // Why terminate: a stopped or stuck judge cannot be interrupted, only thrown away
  function drop(kind) {
    worker?.terminate()
    worker = null
    ready = false
    finish(judgeError(kind))
  }
  function finish(error, answer) {
    if (!pending) return
    const { resolve, reject, timer } = pending
    pending = null
    timers.clearTimeout(timer)
    error ? reject(error) : resolve(answer)
  }

  function start() {
    if (worker) return worker
    try {
      worker = spawn()
    } catch {
      return null
    }
    worker.onmessage = ({ data }) => {
      if (data.ready) ready = true
      else if (data.id !== pending?.id) return
      else if (data.failed === 'missing') drop('missing')
      else if (data.failed) finish(judgeError('crash'))
      else finish(null, data.answer)
    }
    // before "ready" the script itself did not load
    worker.onerror = () => drop(ready ? 'crash' : 'missing')
    return worker
  }

  // Why `files` is not in the key: a lesson's slug is "lesson:<slug>", and its texts change only with the build
  function run(slug, design, mode = 'run', files) {
    if (pending) return Promise.reject(judgeError('busy'))
    const key = `${mode} ${slug} ${JSON.stringify(design)}`
    if (last.get(mode)?.key === key) return Promise.resolve(last.get(mode).answer)
    return new Promise((resolve, reject) => {
      const id = ++ids
      pending = {
        id,
        resolve: (answer) => {
          last.set(mode, { key, answer })
          resolve(answer)
        },
        reject,
        timer: timers.setTimeout(() => drop('timeout'), limit),
      }
      if (!start()) return drop('missing')
      worker.postMessage(files ? { id, slug, design, mode, files } : { id, slug, design, mode })
    })
  }

  // preload only starts the worker; the browser keeps its file for the first Run
  return { run, stop: () => pending && drop('stopped'), preload: () => void start(), busy: () => Boolean(pending) }
}

// Why named: the cost meter starts a second worker of the same script, so it downloads nothing extra and a Run or its Stop never touches the price
export const spawnJudge = () => new Worker(new URL('./worker.js', import.meta.url), { type: 'module' })
export const runner = createRunner({ spawn: spawnJudge })
