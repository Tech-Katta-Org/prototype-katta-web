// Headless check of the built page over the Chrome DevTools protocol (no Playwright installed). Real API app on in-memory Mongo; the page's API host is redirected to it.
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { spawn } from 'node:child_process'
import { pathToFileURL } from 'node:url'

const WEB = process.argv[2]
const HARNESS = pathToFileURL(path.join(WEB, 'frontend/dev/harness.mjs')).href
const DIST = path.join(WEB, 'frontend/dist')
const CHROME = process.env.CHROME
const failures = []
const check = (ok, what) => { if (!ok) failures.push(what); console.log(ok ? 'ok  ' : 'FAIL', what) }

const { startHarness } = await import(HARNESS)
const api = await startHarness({ port: 0 })
// the harness has no judge routes without a judge-runner, so the page's judge file is served from the API's own judge store
import { createRequire } from 'node:module'
const API = process.env.API_DIR
const req = createRequire(path.join(API, 'backend/package.json'))
const store = req(path.join(API, 'backend/services/articleStore.js')).loadArticles(path.join(API, 'content/articles'))
const problems = req(path.join(API, 'backend/services/problemStore.js')).loadProblems(path.join(API, 'content/problems'), store)
const judges = req(path.join(API, 'backend/services/judgeStore.js')).loadJudges(path.join(API, 'content/judges'), problems)

// static server for dist at /p/renovate/, logging every path so a Pyodide request is seen even from the worker
const seen = []
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.mjs': 'text/javascript', '.wasm': 'application/wasm' }
const site = http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x').pathname
  seen.push(u)
  let f = path.join(DIST, u)
  if (!f.startsWith(DIST) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) f = path.join(DIST, 'p/renovate/index.html')
  res.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' })
  fs.createReadStream(f).pipe(res)
})
await new Promise((r) => site.listen(0, '127.0.0.1', r))
const origin = `http://127.0.0.1:${site.address().port}`

const chrome = spawn(CHROME, ['--no-sandbox', '--remote-debugging-port=9351', '--user-data-dir=' + fs.mkdtempSync('/private/tmp/claude-501/s/598612978624/scratchpad/check/prof-'), '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', 'about:blank'], { stdio: 'ignore' })
let ws
for (let i = 0; i < 50 && !ws; i += 1) {
  try {
    const v = await (await fetch('http://127.0.0.1:9351/json/version')).json()
    ws = new WebSocket(v.webSocketDebuggerUrl)
    await new Promise((r, j) => { ws.onopen = r; ws.onerror = j })
  } catch { ws = null; await new Promise((r) => setTimeout(r, 200)) }
}
let id = 0
const pending = new Map()
const handlers = []
ws.onmessage = (m) => {
  const d = JSON.parse(m.data)
  if (d.id && pending.has(d.id)) { const { r, j } = pending.get(d.id); pending.delete(d.id); d.error ? j(new Error(d.error.message)) : r(d.result) } else handlers.forEach((h) => h(d))
}
const send = (method, params = {}, sessionId) => new Promise((r, j) => { const i = ++id; pending.set(i, { r, j }); ws.send(JSON.stringify({ id: i, method, params, sessionId })) })

const run = async (width) => {
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' })
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true })
  const S = (m, p) => send(m, p, sessionId)
  const errors = []
  handlers.push(async (d) => {
    if (d.sessionId !== sessionId) return
    if (d.method === 'Runtime.exceptionThrown') errors.push(d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text)
    if (d.method === 'Fetch.requestPaused') {
      const r = d.params.request; 
      const url = r.url.replace('https://renovate-api.katta.cc', api.url)
      const jm = /\/v1\/problems\/([^/]+)\/judge$/.exec(new URL(r.url).pathname)
      if (jm && judges.bySlug.get(jm[1])) {
        await new Promise((r) => setTimeout(r, 2000))
        await S('Fetch.fulfillRequest', { requestId: d.params.requestId, responseCode: 200, responseHeaders: [{ name: 'content-type', value: 'application/json' }, { name: 'access-control-allow-origin', value: origin }, { name: 'access-control-allow-credentials', value: 'true' }], body: Buffer.from(judges.bySlug.get(jm[1]).json).toString('base64') })
        return
      }
      try {
        const x = await fetch(url, { method: r.method, headers: { accept: 'application/json' } })
        const body = Buffer.from(await x.arrayBuffer()).toString('base64')
        await S('Fetch.fulfillRequest', { requestId: d.params.requestId, responseCode: x.status, responseHeaders: [{ name: 'content-type', value: 'application/json' }, { name: 'access-control-allow-origin', value: origin }, { name: 'access-control-allow-credentials', value: 'true' }], body })
      } catch { await S('Fetch.failRequest', { requestId: d.params.requestId, errorReason: 'Failed' }) }
    }
  })
  await S('Page.enable'); await S('Runtime.enable')
  await S('Fetch.enable', { patterns: [{ urlPattern: 'https://renovate-api.katta.cc/*' }] })
  await S('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: width < 500 })
  const ev = async (expr) => (await S('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true })).result.value
  const until = async (expr, ms = 30000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await ev(expr)) return true; await new Promise((r) => setTimeout(r, 200)) } return false }
  seen.length = 0
  await S('Page.navigate', { url: `${origin}/p/renovate/problems/url-shortener` })
  const run1 = `[...document.querySelectorAll('button')].find((b) => b.getAttribute('aria-label') === 'Run for HLD')`
  check(await until(`!!(${run1})`), `${width}: a button named "Run for HLD" appears`)
  check(await ev(`!![...document.querySelectorAll('button')].find((b) => b.getAttribute('aria-label') === 'Submit for HLD')`), `${width}: a button named "Submit for HLD" appears`)
  const mid = await ev(`document.querySelector('.topbar-mid').innerText`)
  check(width === 900 ? mid.includes('Run HLD') && !mid.includes('Run for HLD') : mid.includes('Run for HLD') && mid.includes('Submit for HLD'), `${width}: the visible words (${mid.replace(/\n/g, ' ')})`)
  check(await until(`!(${run1}).disabled`), `${width}: Run is enabled with no Python loading`)
  await ev(`(${run1}).click()`)
  const gotVerdict = await until(`document.querySelector('[data-testid=verdict]')?.textContent === 'Design Error'`, 40000)
  check(gotVerdict, `${width}: Run for HLD shows Design Error on a fresh url-shortener`)
  console.log('   console:', ((await ev(`document.querySelector('#pane-console-result')?.innerText`)) || '').replace(/\n/g, ' ').slice(0, 260))
  if (!gotVerdict) console.log('   verdict now:', await ev(`document.querySelector('[data-testid=verdict]')?.textContent`), '| console:', (await ev(`document.querySelector('#pane-console-result')?.innerText`) || '').slice(0, 300), '| errors', errors.slice(0, 2))
  check(await ev(`/never reaches a server|no server|add a server|missing/i.test(document.querySelector('#pane-console-result').innerText)`), `${width}: the Design Error names a missing server`)
  check(await ev(`document.documentElement.scrollWidth <= window.innerWidth && document.body.scrollWidth <= window.innerWidth`), `${width}: no sideways scroll`)
  await new Promise((r) => setTimeout(r, 1500))
  check(!seen.some((p) => /pyodide/i.test(p)), `${width}: no Pyodide request (${seen.filter((p) => /pyodide/i.test(p)).length})`)
  check(errors.length === 0, `${width}: no page errors ${errors.slice(0, 2).join(' | ')}`)
  await send('Target.closeTarget', { targetId })
}
try {
  if (process.env.ONLY) { await run(Number(process.env.ONLY)); chrome.kill(); site.close(); await api.close(); process.exit(0) }
  await run(1440)
  await run(390)
  await run(900)
} finally {
  chrome.kill(); site.close(); await api.close()
}
console.log(failures.length ? `FAILED: ${failures.length}` : 'ALL OK')
process.exit(failures.length ? 1 : 0)
