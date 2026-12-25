// The code screen's Web Worker: Pyodide and the LLD judge run here, off the page's thread, so the page never freezes and a Run can be ended by ending the
// worker (21 section 12). It is fetched only when the code screen opens.
// Why it stays alive between Runs: loading Python takes seconds and each test builds a fresh World of its own, as on the server, which also judges every
// design with one loaded Python.
//
// In:  { t: 'boot', base, data }            load Python; `data` is the problem's public data { problem, lld, visible }
//      { t: 'run', id, canvas, files }      Run: the visible tests
//      { t: 'submit', id, canvas, files, hidden }   Submit while sign-in is off: every test, the hidden ones sent with it
//      { t: 'send', id, canvas, files, endpoint, send, reset }   one request of the reader's own through main.py
//      { t: 'main', id, canvas }            the read-only main.py of this design
// Out: { t: 'progress', pct }, { t: 'ready' }, { t: 'failed', message }, { t: 'started', id }, { t: 'step', id, done, total, title, endpoint, error }, { t: 'done', id, value }, { t: 'error', id, message }
import { createBrowserRuntime, mainPyText, PYODIDE_ENV, runBrowser, sendBrowser, submitBrowser } from './vendor/lld-judge.js'
import runtimeFiles from './vendor/lld-runtime.js'
import { prefetchPyodide } from '../../pyodideLoad.js'

// Why the last tenth is left: after the download Python still starts and the judge's files are written, with no bytes to count
const DOWNLOAD_SHARE = 90

let data = null
let booted = null
const messageOf = (err) => String((err && err.message) || err)

const boot = (base) => {
  booted = (async () => {
    const url = new URL(base, self.location.origin)
    await prefetchPyodide(url, (p) => postMessage({ t: 'progress', pct: Math.round(p * DOWNLOAD_SHARE) }))
    // Why a runtime URL import: Pyodide is a static file of our own site, not part of the bundle
    const { loadPyodide } = await import(/* @vite-ignore */ new URL('pyodide.mjs', url).href)
    // Why PYODIDE_ENV: the fixed hash seed makes this Run's traces the same as the server's
    const pyodide = await loadPyodide({ indexURL: url.href, env: { ...PYODIDE_ENV }, stdout: () => {}, stderr: () => {} })
    return createBrowserRuntime(pyodide, runtimeFiles)
  })()
  booted.then(() => postMessage({ t: 'ready' }), (err) => postMessage({ t: 'failed', message: messageOf(err) }))
}

self.onmessage = async (e) => {
  const m = e.data
  if (m.t === 'boot') {
    data = m.data
    boot(m.base)
    return
  }
  try {
    const runtime = await booted
    // Why told: the page's time limit starts here, so the download never counts against the reader's code
    postMessage({ t: 'started', id: m.id })
    // Why posted before each test: Python blocks this thread, and these are all the page knows about a run it has to end
    const onStep = (at) => postMessage({ ...at, t: 'step', id: m.id })
    const input = { data, canvas: m.canvas, files: m.files, runtime }
    const value = m.t === 'run' ? await runBrowser({ ...input, onStep })
      : m.t === 'submit' ? await submitBrowser({ ...input, hidden: m.hidden, onStep })
        : m.t === 'send' ? await sendBrowser({ ...input, endpoint: m.endpoint, send: m.send, reset: m.reset })
          : mainPyText({ problem: data.problem, canvas: m.canvas, runtime })
    postMessage({ t: 'done', id: m.id, value })
  } catch (err) {
    postMessage({ t: 'error', id: m.id, message: messageOf(err) })
  }
}
