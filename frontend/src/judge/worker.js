// The judge's Web Worker (FRONTEND.md 7.1, JUDGE.md 6.2): Pyodide and the judge core run here, off the page's thread, in the same worker, so the harness's calls to
// Python are plain function calls (core/pyinit.js createInProcessHost) and the page needs no SharedArrayBuffer and no cross-origin isolation.
// One Run per worker: the page ends the worker after the Run (or at the 30 s backstop), so memory a Run left behind never reaches the next one.
//
// Messages out: { t: 'progress', pct }, { t: 'ready' }, { t: 'failed', message } (could not load Python),
//               { t: 'started', id } (judging began: the page's backstop clock starts here, so the download never counts),
//               { t: 'result', id, result } and { t: 'error', id, message }
// Messages in:  { t: 'run', id, judge, canvas, files }
import { judgeDesign, createInProcessHost, PYODIDE_OPTIONS, ScenarioRunner } from './vendor/judge-core.js'
import { watchTraces } from './traces.js'
import components from './vendor/components.json'
import { buildLookup } from './lookup.js'
import { prefetchPyodide } from './pyodide.js'

// Why watched once at load: Run is the only caller of this worker, so every test it judges is recorded for the Trace tab; the server's judge never loads this file, so a Submit has no traces
const traces = watchTraces(ScenarioRunner)

// Why BASE_URL: the hosted build lives under /p/renovate/, and Pyodide is copied next to the site's own files (public/pyodide)
const BASE = new URL(`${import.meta.env.BASE_URL}pyodide/`, self.location.origin)

// Why the figure stops at 90: the last tenth is Python starting up and the judge's own modules installing, which has no bytes to count
const DOWNLOAD_SHARE = 0.9

// Why one promise: the page may send the Run before Python has finished loading; it simply waits on this
const booted = (async () => {
  await prefetchPyodide(BASE, (p) => postMessage({ t: 'progress', pct: Math.round(p * DOWNLOAD_SHARE * 100) }))
  // Why a runtime URL import: the file is a static asset, not part of the bundle, and the bundler must not try to resolve it
  const { loadPyodide } = await import(/* @vite-ignore */ new URL('pyodide.mjs', BASE).href)
  const py = await loadPyodide({ indexURL: BASE.href, ...PYODIDE_OPTIONS, stdout: () => {}, stderr: () => {} })
  const host = createInProcessHost(py)
  postMessage({ t: 'progress', pct: 100 })
  return { host, lookup: buildLookup(components) }
})()

booted.then(
  () => postMessage({ t: 'ready' }),
  (err) => postMessage({ t: 'failed', message: String((err && err.message) || err) }),
)

// Why mode 'run': the browser judges the visible tests only and decides nothing; Submit does (JUDGE.md 6)
self.onmessage = async (e) => {
  const m = e.data
  if (!m || m.t !== 'run') return
  try {
    const { host, lookup } = await booted
    postMessage({ t: 'started', id: m.id })
    const result = await judgeDesign(host, { judge: m.judge, canvas: m.canvas, files: m.files, mode: 'run', lookup })
    // Why only when there is one: a result that stopped before any test ran (compile, wiring, canvas-only) has no requests to show
    const seen = traces.take()
    if (Object.keys(seen).length) result.traces = seen
    postMessage({ t: 'result', id: m.id, result })
  } catch (err) {
    postMessage({ t: 'error', id: m.id, message: String((err && err.message) || err) })
  }
}
