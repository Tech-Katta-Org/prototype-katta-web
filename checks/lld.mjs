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

// The fixture: url-shortener's judge with the `http` the judge agent adds (create_link = POST /links, open_link = GET /links/{code}); every other problem is served as it is
const judgeJson = (slug) => {
  const raw = judges.bySlug.get(slug).json
  return raw // the real judge file now carries http
}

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


// the design the reader drew: two callers -> load balancer -> two servers; the first reaches a cache and a database, the second a database
const node = (id, component, x, z, extra = {}) => ({ id, component, pos: [x, 0, z], ...extra })
const NODES = [node('c1', 'client', -10, -3, { app: 'customer_app' }), node('c2', 'client', -10, 3, { app: 'marketing_tool' }), node('lb', 'load-balancer', 0, 0), node('s1', 'server', 10, -4, { label: 'Link server' }), node('s2', 'server', 10, 4, { label: 'Write server' }), node('ca', 'cache', 20, -6, { label: 'Link cache' }), node('db', 'sql-database', 20, 2, { label: 'Link db' })]
const EDGES = [['c1', 'lb'], ['c2', 'lb'], ['lb', 's1'], ['lb', 's2'], ['s1', 'ca'], ['s1', 'db'], ['s2', 'db']].map(([from, to]) => ({ from, to }))
const record = (nodes, edges) => ({ v: 1, user: null, canvas: { v: 1, nodes, groups: [], edges }, answer: null, files: null, canvasVersion: 0, answerVersion: 0, filesVersion: 0, edited: { canvas: true, answer: false, files: false }, canvasBase: '', answerBase: '', filesBase: '', fromSolution: false })
const KEY = 'tk:problem:url-shortener:anon'

const run = async (width) => {
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' })
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true })
  const S = (m, p) => send(m, p, sessionId)
  const errors = []
  handlers.push(async (d) => {
    if (d.sessionId !== sessionId) return
    if (d.method === 'Runtime.exceptionThrown') errors.push(d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text)
    if (d.method === 'Fetch.requestPaused') {
      const r = d.params.request
      const url = r.url.replace('https://renovate-api.katta.cc', api.url)
      const jm = /\/v1\/problems\/([^/]+)\/judge$/.exec(new URL(r.url).pathname)
      const headers = [{ name: 'content-type', value: 'application/json' }, { name: 'access-control-allow-origin', value: origin }, { name: 'access-control-allow-credentials', value: 'true' }]
      if (jm && judges.bySlug.get(jm[1])) {
        await S('Fetch.fulfillRequest', { requestId: d.params.requestId, responseCode: 200, responseHeaders: headers, body: Buffer.from(judgeJson(jm[1])).toString('base64') })
        return
      }
      try {
        const x = await fetch(url, { method: r.method, headers: { accept: 'application/json' } })
        await S('Fetch.fulfillRequest', { requestId: d.params.requestId, responseCode: x.status, responseHeaders: headers, body: Buffer.from(await x.arrayBuffer()).toString('base64') })
      } catch { await S('Fetch.failRequest', { requestId: d.params.requestId, errorReason: 'Failed' }) }
    }
  })
  await S('Page.enable'); await S('Runtime.enable')
  await S('Fetch.enable', { patterns: [{ urlPattern: 'https://renovate-api.katta.cc/*' }] })
  await S('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: width < 500 })
  const ev = async (expr) => (await S('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true })).result.value
  const until = async (expr, ms = 30000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await ev(expr)) return true; await new Promise((r) => setTimeout(r, 150)) } return false }
  const url = (slug) => `${origin}/p/renovate/problems/${slug}`
  const btn = (label) => `[...document.querySelectorAll('button')].find((b) => (b.getAttribute('aria-label') || b.innerText).trim() === ${JSON.stringify(label)} && !b.disabled)`
  const noSideways = async (what) => check(await ev(`document.documentElement.scrollWidth <= window.innerWidth && document.body.scrollWidth <= window.innerWidth`), `${width}: no sideways scroll ${what}`)
  const phone = width < 500
  // on a phone the list is a dropdown: open it before reading or choosing a file
  const openList = async () => { if (phone && !(await ev(`!!document.querySelector('.lld.menu-open')`))) await ev(`document.querySelector('.lld-toggle').click()`) }
  const fileRow = (name) => `[...document.querySelectorAll('.lld-file')].find((li) => li.querySelector('.lld-name').textContent === ${JSON.stringify(name)})`

  // 1. the draft: a design with a load balancer, two servers, a cache and a database
  await S('Page.navigate', { url: `${origin}/p/renovate/nothing-here` })
  await until(`document.readyState === 'complete'`)
  await ev(`localStorage.setItem(${JSON.stringify(KEY)}, ${JSON.stringify(JSON.stringify(record(NODES, EDGES)))}); localStorage.removeItem('tk-screen:url-shortener'); true`)
  await S('Page.navigate', { url: url('url-shortener') })
  check(await until(`!!(${btn('Go for LLD')})`), `${width}: Go for LLD appears on the design screen`)
  check(await ev(`!!${btn('Run for HLD')} && !!${btn('Submit for HLD')}`), `${width}: Run and Submit for HLD stay`)
  check(await ev(`document.querySelector('[data-testid=contract] h2').textContent`) === 'Endpoints', `${width}: the table reads Endpoints`)
  await noSideways('on HLD')

  // 2. Go for LLD makes the files and puts each endpoint in its server
  await ev(`(${btn('Go for LLD')}).click()`)
  check(await until(`!!document.querySelector('[data-testid=lld]')`), `${width}: the code screen opens`)
  await openList()
  const names = await ev(`[...document.querySelectorAll('.lld-files .lld-name')].map((n) => n.textContent).sort().join(',')`)
  check(names === 'link_cache.py,link_db.py,link_server.py,write_server.py', `${width}: files are ${names}`)
  const eps = async (name) => ev(`(${fileRow(name)}).querySelector('.lld-eps')?.innerText.replace(/\\s+/g, ' ') || ''`)
  check(/GET \/links\/\{code\}\s*not written/.test(await eps('link_server.py')) && !/POST/.test(await eps('link_server.py')), `${width}: the read is in the server that reaches the cache`)
  check(/POST \/links\s*not written/.test(await eps('write_server.py')) && !/GET/.test(await eps('write_server.py')), `${width}: the write is in the other server`)
  check(await ev(`document.querySelector('.lld-nocode').innerText.includes('no code needed')`), `${width}: parts with no code are listed`)
  check(await ev(`!!${btn('Back to HLD')} && !!${btn('Run for LLD')} && !!${btn('Submit for LLD')} && !${btn('Go for LLD')}`), `${width}: the code screen's buttons`)
  await noSideways('on LLD with the list open')
  if (phone) check(await ev(`getComputedStyle(document.querySelector('.lld-toggle')).display !== 'none'`) && (await ev(`getComputedStyle(document.querySelector('.lld-list-box')).position`)) === 'absolute', `${width}: the list is a dropdown over the editor`)

  // 3. type code in the write server's file
  await ev(`(${fileRow('write_server.py')}).querySelector('.lld-file-open').click()`)
  check(await until(`!!document.querySelector('.cm-content') && document.querySelector('.cm-content').innerText.includes('def create_link')`), `${width}: the file opens with create_link ready`)
  check(await ev(`document.querySelector('.cm-content').innerText.includes('409 alias_taken')`), `${width}: the docstring lists the error`)
  await ev(`document.querySelector('.cm-content').focus(); true`)
  await S('Input.dispatchKeyEvent', { type: 'keyDown', key: 'End', code: 'End', modifiers: 2, windowsVirtualKeyCode: 35 })
  await S('Input.dispatchKeyEvent', { type: 'keyUp', key: 'End', code: 'End', modifiers: 2, windowsVirtualKeyCode: 35 })
  await S('Input.insertText', { text: '\n\n# my own helper\ndef my_helper():\n    return 42\n' })
  check(await until(`(JSON.parse(localStorage.getItem(${JSON.stringify(KEY)})).files?.files['write_server.py'] || '').includes('my_helper')`), `${width}: the typed code is kept on this device`)
  await noSideways('in the editor')

  // 4. Submit for LLD with endpoints not written names them and sends nothing
  await ev(`(${btn('Submit for LLD')}).click()`)
  check(await until(`/Write open_link \\(GET .*create_link \\(POST .* first\\. Nothing was sent/.test(document.querySelector('.topbar-note')?.innerText || '')`), `${width}: Submit for LLD names the endpoint left empty`)
  console.log('   note:', await ev(`document.querySelector('.topbar-note')?.innerText`))

  // 5. back, the screen is remembered, then a server is removed and the reader returns
  await ev(`(${btn('Back to HLD')}).click()`)
  check(await until(`!!(${btn('Go for LLD')}) && !document.querySelector('[data-testid=lld]')`), `${width}: Back to HLD shows the canvas`)
  await ev(`(${btn('Go for LLD')}).click()`)
  await until(`!!document.querySelector('[data-testid=lld]')`)
  await S('Page.navigate', { url: url('url-shortener') })
  check(await until(`!!document.querySelector('[data-testid=lld]')`), `${width}: the open screen is remembered`)
  await ev(`(${btn('Back to HLD')}).click()`)
  await until(`!!(${btn('Go for LLD')})`)
  await new Promise((r) => setTimeout(r, 600))
  // the server is removed from the draft, as the reader would on the canvas
  await S('Page.navigate', { url: `${origin}/p/renovate/nothing-here` })
  await until(`document.readyState === 'complete'`)
  const kept = await ev(`(() => { const r = JSON.parse(localStorage.getItem(${JSON.stringify(KEY)})); r.canvas.nodes = r.canvas.nodes.filter((n) => n.id !== 's2'); r.canvas.edges = r.canvas.edges.filter((e) => e.from !== 's2' && e.to !== 's2'); localStorage.setItem(${JSON.stringify(KEY)}, JSON.stringify(r)); return Object.keys(r.files.files).join(',') })()`)
  check(kept.includes('write_server.py'), `${width}: the draft holds the files (${kept})`)
  await S('Page.navigate', { url: url('url-shortener') })
  check(await until(`!!(${btn('Go for LLD')})`), `${width}: the design screen is back`)
  await ev(`(${btn('Go for LLD')}).click()`)
  check(await until(`!!document.querySelector('[data-testid=lld]')`), `${width}: the code screen opens again`)
  await openList()
  check(await ev(`[...document.querySelectorAll('.lld-group')].some((g) => g.querySelector('h3').textContent === 'Unused files' && g.innerText.includes('write_server.py'))`), `${width}: the removed server's file is under Unused files`)
  await ev(`[...document.querySelectorAll('[aria-label="Unused files"] .lld-file-open')].find((b) => b.innerText.includes('write_server.py')).click()`)
  check(await until(`(document.querySelector('.cm-content')?.innerText || '').includes('my_helper')`), `${width}: the code is still there and opens`)
  await noSideways('with Unused files')

  // 6. a problem without http keeps its page
  await S('Page.navigate', { url: url('paste-bin') })
  check(await until(`!!(${btn('Run for HLD')}) && !!document.querySelector('[data-testid=contract]')`), `${width}: a problem without http loads`)
  check(await ev(`!${btn('Go for LLD')} && !document.querySelector('.go-lld')`), `${width}: no Go for LLD without http`)
  check(await ev(`document.querySelector('[data-testid=contract] h2').textContent`) === 'Functions to build', `${width}: its table still reads Functions to build`)
  await noSideways('on a problem without http')

  // 7. a full solution written as FastAPI-style routes, run by real Python in the page
  if (!phone) {
    const SOL = {
      'write_server.py': 'from katta import app, db, new_id, now, HTTPException\n\n@app.post("/links")\ndef make(url: str, alias: str, expires_in_s: int, idempotency_key: str):\n    links = db("link_db").Links\n    seen = links.find_one(idempotency_key=idempotency_key)\n    if seen:\n        return {"code": seen["code"], "url": seen["url"]}\n    if alias and links.get(alias) is not None:\n        raise HTTPException(409, "alias_taken")\n    code = alias or new_id()[3:11]\n    links.insert({"code": code, "url": url, "expires_at": now() + expires_in_s if expires_in_s else 0, "idempotency_key": idempotency_key})\n    return {"code": code, "url": url}\n',
      'link_server.py': 'from katta import app, db, cache, now, HTTPException\n\n@app.get("/links/{code}")\ndef go(code: str):\n    links = cache("link_cache")\n    row = links.get(code)\n    if row is None:\n        row = db("link_db").Links.get(code)\n        if row is None:\n            raise HTTPException(404, "not_found")\n        links.set(code, row)\n    if row["expires_at"] and now() >= row["expires_at"]:\n        raise HTTPException(410, "gone")\n    return {"code": code, "url": row["url"]}\n',
      'link_db.py': 'from katta import Table, key, unique\n\nclass Links(Table):\n    code: str = key()\n    url: str\n    expires_at: int\n    idempotency_key: str = unique()\n',
    }
    await ev(`localStorage.setItem(${JSON.stringify(KEY)}, ${JSON.stringify(JSON.stringify(record(NODES, EDGES)))}); localStorage.removeItem('tk-screen:url-shortener'); true`)
    await S('Page.navigate', { url: url('url-shortener') })
    await until(`!!(${btn('Go for LLD')})`)
    await ev(`(${btn('Go for LLD')}).click()`)
    await until(`Object.keys(JSON.parse(localStorage.getItem(${JSON.stringify(KEY)})).files?.files || {}).length === 4`)
    const draft = JSON.parse(await ev(`localStorage.getItem(${JSON.stringify(KEY)})`))
    Object.assign(draft.files.files, SOL)
    await S('Page.navigate', { url: `${origin}/p/renovate/nothing-here` })
    await until(`document.readyState === 'complete'`)
    await ev(`localStorage.setItem(${JSON.stringify(KEY)}, ${JSON.stringify(JSON.stringify(draft))}); true`)
    await S('Page.navigate', { url: url('url-shortener') })
    check(await until(`!!(${btn('Run for LLD')})`), `${width}: the solution is open on the code screen`)
    check(await ev(`!document.querySelector('.lld-list').innerText.includes('not written')`), `${width}: both endpoints read written`)
    await ev(`(${btn('Run for LLD')}).click()`)
    const done = await until(`!!document.querySelector('[data-testid=verdict]')?.textContent`, 120000)
    const verdict = await ev(`document.querySelector('[data-testid=verdict]')?.textContent`)
    // the drawn sample design is small, so failing a load or failure test is fine here: it means every code test passed first
    check(done && ['Accepted', "Doesn't Scale", 'Not Fault Tolerant'].includes(verdict), `${width}: Run for LLD judges the routed code (${verdict})`)
    console.log('   console:', ((await ev(`document.querySelector('#pane-console-result')?.innerText`)) || '').replace(/\n/g, ' ').slice(0, 300))
  }
  check(errors.length === 0, `${width}: no page errors ${errors.slice(0, 2).join(' | ')}`)
  await send('Target.closeTarget', { targetId })
}
try {
  await run(1440)
  await run(390)
} finally {
  chrome.kill(); site.close(); await api.close()
}
console.log(failures.length ? `FAILED: ${failures.length}` : 'ALL OK')
process.exit(failures.length ? 1 : 0)
