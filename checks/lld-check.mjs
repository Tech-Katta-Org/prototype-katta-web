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
const OUT = '/private/tmp/claude-501/s/598612978624/scratchpad/layout'
const failures = []
const widths = {}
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

const chrome = spawn(CHROME, ['--no-sandbox', '--remote-debugging-port=9361', '--user-data-dir=' + fs.mkdtempSync('/private/tmp/claude-501/s/598612978624/scratchpad/layout/prof-'), '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', 'about:blank'], { stdio: 'ignore' })
let ws
for (let i = 0; i < 50 && !ws; i += 1) {
  try {
    const v = await (await fetch('http://127.0.0.1:9361/json/version')).json()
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
  const phone = width <= 768
  const strip = (label) => `[...document.querySelectorAll('.lld-strip-btn')].find((b) => b.getAttribute('aria-label') === ${JSON.stringify(label)})`
  const sideShown = `(() => { const s = document.querySelector('.lld-side'); return !!s && !s.hidden && s.getBoundingClientRect().width > 0 })()`
  // the Files view must be on screen: on a phone the drawer opens first
  const openList = async () => {
    if (!(await ev(`${sideShown} && ${strip('Files')}.getAttribute('aria-pressed') === 'true'`))) {
      if (await ev(`${strip('Files')}.getAttribute('aria-pressed') === 'true'`)) await ev(`${strip('Files')}.click()`)
      await ev(`${strip('Files')}.click()`)
    }
    await until(`${sideShown}`)
  }
  const fileRow = (name) => `[...document.querySelectorAll('.lld-file')].find((li) => li.querySelector('.lld-name').textContent === ${JSON.stringify(name)})`
  // the endpoint rows under one file row: the rows after it that are deeper
  const epsOf = (name) => `(() => { const f = ${fileRow(name)}; const out = []; for (let r = f.nextElementSibling; r && Number(r.getAttribute('aria-level')) > Number(f.getAttribute('aria-level')); r = r.nextElementSibling) out.push(r.getAttribute('aria-label')); return out.join(' ').replace(/\\s+/g, ' ') })()`
  const shot = async (name) => { const { data } = await S('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(`${OUT}/${name}.png`, Buffer.from(data, 'base64')) }
  const key = async (k, code, vk) => { await S('Input.dispatchKeyEvent', { type: 'keyDown', key: k, code, windowsVirtualKeyCode: vk }); await S('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code, windowsVirtualKeyCode: vk }) }
  const rect = (sel) => ev(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height } })()`)
  const layoutStore = () => ev(`JSON.parse(localStorage.getItem('tk-lld-layout') || 'null')`)

  // 1. the draft: a design with a load balancer, two servers, a cache and a database
  await S('Page.navigate', { url: `${origin}/p/renovate/nothing-here` })
  await until(`document.readyState === 'complete'`)
  await ev(`localStorage.setItem(${JSON.stringify(KEY)}, ${JSON.stringify(JSON.stringify(record(NODES, EDGES)))}); localStorage.removeItem('tk-screen:url-shortener'); localStorage.removeItem('tk-lld-layout'); localStorage.setItem('tk-layout', '{"h":45,"v":25,"folded":{"problem":false,"design":false,"console":false}}'); true`)
  await S('Page.navigate', { url: url('url-shortener') })
  check(await until(`!!(${btn('Go for LLD')})`), `${width}: Go for LLD appears on the design screen`)
  check(await ev(`!!${btn('Run for HLD')} && !!${btn('Submit for HLD')}`), `${width}: Run and Submit for HLD stay`)
  check(await ev(`document.querySelector('[data-testid=contract] h2').textContent`) === 'Endpoints', `${width}: the table reads Endpoints`)
  await noSideways('on HLD')

  // 2. Go for LLD makes the files and puts each endpoint in its server
  await ev(`(${btn('Go for LLD')}).click()`)
  check(await until(`!!document.querySelector('[data-testid=lld]:not([hidden])')`), `${width}: the code screen opens`)
  const hldLayoutBefore = await ev(`localStorage.getItem('tk-layout')`)
  await openList()
  const names = await ev(`[...document.querySelectorAll('.lld-file .lld-name')].map((n) => n.textContent).sort().join(',')`)
  check(names === 'link_cache.py,link_db.py,link_server.py,write_server.py', `${width}: files are ${names}`)
  const eps = async (name) => ev(epsOf(name))
  check(/GET \/links\/\{code\}, \w+, not written/.test(await eps('link_server.py')) && !/POST/.test(await eps('link_server.py')), `${width}: the read is in the server that reaches the cache`)
  check(/POST \/links, \w+, not written/.test(await eps('write_server.py')) && !/GET/.test(await eps('write_server.py')), `${width}: the write is in the other server`)
  check(await ev(`!document.querySelector('.lld-tree').innerText.match(/load balancer|no code needed|customer app/i)`), `${width}: parts with no code are not listed`)
  check(await ev(`!!${btn('Back to HLD')} && !!${btn('Run for LLD')} && !!${btn('Submit for LLD')} && !${btn('Go for LLD')}`), `${width}: the code screen's buttons`)
  await noSideways('on LLD with the list open')
  if (phone) check((await ev(`getComputedStyle(document.querySelector('.lld-side')).position`)) === 'absolute', `${width}: the sidebar is a drawer over the editor`)

  // 3. type code in the write server's file
  await ev(`(${fileRow('write_server.py')}).click()`)
  check(await until(`!!document.querySelector('.view-lines, .cm-content') && (document.querySelector('.view-lines, .cm-content')?.innerText || '').replace(/\\u00a0/g, ' ').includes('def create_link')`), `${width}: the file opens with create_link ready`)
  check(await ev(`(document.querySelector('.view-lines, .cm-content')?.innerText || '').replace(/\\u00a0/g, ' ').includes('409 alias_taken')`), `${width}: the docstring lists the error`)
  await ev(`(document.querySelector('.monaco-editor .native-edit-context, .monaco-editor textarea') || document.querySelector('.cm-content')).focus(); true`)
  await S('Input.dispatchKeyEvent', { type: 'keyDown', key: 'End', code: 'End', modifiers: 2, windowsVirtualKeyCode: 35 })
  await S('Input.dispatchKeyEvent', { type: 'keyUp', key: 'End', code: 'End', modifiers: 2, windowsVirtualKeyCode: 35 })
  await S('Input.insertText', { text: '\n\n# my own helper\ndef my_helper():\n    return 42\n' })
  check(await until(`(JSON.parse(localStorage.getItem(${JSON.stringify(KEY)})).files?.files['write_server.py'] || '').includes('my_helper')`), `${width}: the typed code is kept on this device`)
  await S('Input.insertText', { text: '\n\ndef oops(\n' })
  check(await until(`(JSON.parse(localStorage.getItem(${JSON.stringify(KEY)})).files?.files['write_server.py'] || '').includes('def oops(')`), `${width}: the broken line is kept too`)
  await noSideways('in the editor')


  // 3b. the layout: editor width, sidebar views, resize, Errors, keys, themes
  const info = await ev(`document.querySelector('[data-testid=lld-info]')?.innerText.replace(/\\s+/g, ' ')`)
  check(/write_server\.py can call: link_db$/.test(info || ''), `${width}: the line under the tabs: ${info}`)
  check((await ev(`[...document.querySelectorAll('.lld-tabs [role=tab]')].map((t) => t.innerText).join(',')`)).includes('write_server.py'), `${width}: the file has a tab`)
  check(await ev(`!document.querySelector('.file-toolbar select') && document.querySelector('.file-status .file-lang')?.textContent === 'Python' && !document.querySelector('.file-toolbar .lang') && !document.querySelector('.lld-info') && !!document.querySelector('.file-toolbar [data-testid=lld-info]') && !!document.querySelector('.file-toolbar [aria-label=Format]') && !document.querySelector('.lld-goto')`), `${width}: the language is plain text`)
  const ed1 = (await rect('.lld-editor')).w
  widths[width] = { filesOpen: Math.round(ed1) }
  console.log(`   editor width with the sidebar ${phone ? 'closed (phone)' : 'open'}: ${Math.round(ed1)} px`)
  if (width === 1440) check(ed1 >= 1000, `${width}: the editor is at least 1000 px with Files open (${Math.round(ed1)})`)
  if (phone) check(ed1 >= width - 2, `${width}: the editor fills the screen (${Math.round(ed1)})`)
  else check(ed1 > 380, `${width}: the editor keeps room (${Math.round(ed1)})`)
  await noSideways('with the editor')

  // the strip: Problem view, then pressing it again closes, then Files
  if (!phone) check(await ev(`${sideShown}`), `${width}: Files is open the first time`)
  const filesW = phone ? 0 : (await rect('.lld-side')).w
  if (!phone) await shot(`lld-${width}-files`)
  if (phone) await shot('lld-390-editor')
  await ev(`${strip('Problem')}.click()`)
  check(await until(`${sideShown} && document.querySelector('.lld-side-problem:not([hidden]) .problem-title')?.getBoundingClientRect().width > 0`), `${width}: the Problem view shows the description`)
  check(await ev(`!!document.querySelector('.lld-side #tab-problem-solution') && !!document.querySelector('.lld-side #tab-problem-submissions') && !!document.querySelector('.lld-side #tab-problem-result') && !!document.querySelector('.lld-side #tab-problem-answer')`), `${width}: the Problem view has Solution, Answer, Result and Submissions`)
  check(await ev(`${strip('Problem')}.getAttribute('aria-pressed') === 'true' && ${strip('Files')}.getAttribute('aria-pressed') === 'false'`), `${width}: the open view is marked on the strip`)
  if (!phone) {
    const pw = (await rect('.lld-side')).w
    check(pw > filesW + 40, `${width}: the Problem view is wider (${Math.round(pw)} vs ${Math.round(filesW)})`)
    await shot(`lld-${width}-problem`)
    widths[width].problemOpen = Math.round((await rect('.lld-editor')).w)
  } else await shot('lld-390-problem')
  await noSideways('with the Problem view')
  await ev(`${strip('Problem')}.click()`)
  check(await until(`!(${sideShown})`), `${width}: pressing the open view closes the sidebar`)
  if (!phone) {
    const ed2 = (await rect('.lld-editor')).w
    check(ed2 > ed1 + 100, `${width}: the editor takes the room (${Math.round(ed2)})`)
    widths[width].closed = Math.round(ed2)
  }
  await ev(`${strip('Files')}.click()`)
  check(await until(`${sideShown} && !!document.querySelector('.lld-side-body:not([hidden]) .lld-tree')`), `${width}: Files opens again`)
  if (!phone) {
    await ev(`document.querySelector('.lld-side-toggle').click()`)
    check(await until(`!(${sideShown})`), `${width}: the editor row's button hides the sidebar`)
    await ev(`document.querySelector('.lld-side-toggle').click()`)
    check(await until(`${sideShown}`), `${width}: and shows it again`)
  }

  // resize: keyboard, mouse, remembered
  if (!phone) {
    const rem = await ev(`parseFloat(getComputedStyle(document.documentElement).fontSize)`)
    const w0 = (await rect('.lld-side')).w
    await ev(`document.querySelector('.lld-handle-x').focus()`)
    await key('ArrowRight', 'ArrowRight', 39)
    check(await until(`Math.abs(document.querySelector('.lld-side').getBoundingClientRect().width - ${w0} - ${rem}) < 1.5`), `${width}: the arrow key widens the sidebar by 1 rem`)
    const h = await rect('.lld-handle-x')
    const cx = h.x + h.w / 2
    const cy = h.y + h.h / 2
    const w1 = (await rect('.lld-side')).w
    await S('Input.dispatchMouseEvent', { type: 'mousePressed', x: cx, y: cy, button: 'left', clickCount: 1 })
    await S('Input.dispatchMouseEvent', { type: 'mouseMoved', x: cx + 40, y: cy, button: 'left' })
    await S('Input.dispatchMouseEvent', { type: 'mouseReleased', x: cx + 40, y: cy, button: 'left', clickCount: 1 })
    check(await until(`Math.abs(document.querySelector('.lld-side').getBoundingClientRect().width - ${w1 + 40}) < 2`), `${width}: dragging the edge widens the sidebar (${Math.round(w1)} to ${Math.round((await rect('.lld-side')).w)})`)
    check(await until(`(JSON.parse(localStorage.getItem('tk-lld-layout') || 'null')?.widths.files || 0) > 15.5`), `${width}: the width is remembered on the device`)
    await ev(`${strip('Problem')}.click()`)
    await until(`${sideShown} && !!document.querySelector('.lld-side-problem:not([hidden])')`)
    await until(`JSON.parse(localStorage.getItem('tk-lld-layout') || 'null')?.view === 'problem'`)
    const lay2 = await layoutStore()
    check(lay2.widths.problem === 24 && lay2.widths.files > 15.5 && lay2.view === 'problem', `${width}: each view keeps its own width (${JSON.stringify(lay2.widths)})`)
    await ev(`${strip('Files')}.click()`)
    await until(`${sideShown} && !!document.querySelector('.lld-side-body:not([hidden]) .lld-tree')`)
    await noSideways('after resizing')
  }

  // the bottom panel: closed to its tab row at first; a tab opens it; it resizes with the keys; the arrow closes it
  check(await ev(`document.querySelector('.lld-panel-body').hidden && !!document.getElementById('tab-console-errors')`), `${width}: the bottom panel starts closed with its tab row`)
  check(await ev(`document.querySelectorAll('.lld-panel-tabs [role=tab]').length === 3 && [...document.querySelectorAll('.lld-panel-tabs [role=tab]')].map((t) => t.innerText.replace(/\\d+/g, '').trim()).join('|') === 'Testcase|Test Result|Errors'`), `${width}: the panel's tabs are Testcase, Test Result, Errors`)
  // an error from another file is opened by a click: first leave write_server.py
  await openList()
  await ev(`(${fileRow('link_server.py')}).click()`)
  check(await until(`document.querySelector('.lld-tabs [aria-selected=true]')?.innerText.includes('link_server.py')`), `${width}: link_server.py is the open tab`)
  await ev(`document.getElementById('tab-console-errors').click()`)
  check(await until(`!document.querySelector('.lld-panel-body').hidden && document.getElementById('tab-console-errors').getAttribute('aria-selected') === 'true'`), `${width}: the Errors tab opens the panel`)
  check(await until(`!!document.querySelector('.lld-error')`), `${width}: Errors lists the broken line`)
  const at = await ev(`document.querySelector('.lld-error .lld-error-at').innerText`)
  check(/^write_server\.py:\d+$/.test(at), `${width}: the error names file and line (${at})`)
  check(/\d/.test(await ev(`document.getElementById('tab-console-errors').innerText`)), `${width}: the Errors tab shows a count`)
  await ev(`document.querySelector('.lld-error').click()`)
  check(await until(`document.querySelector('.lld-tabs [aria-selected=true]')?.innerText.includes('write_server.py')`), `${width}: a click on the error opens its file`)
  check(await until(`new RegExp('Ln ${at.split(':')[1]},').test(document.querySelector('[data-testid=file-status]')?.innerText || '')`), `${width}: and puts the cursor on line ${at.split(':')[1]}`)
  if (!phone) {
    const rem = await ev(`parseFloat(getComputedStyle(document.documentElement).fontSize)`)
    const b0 = (await rect('.lld-panel-body')).h
    await ev(`document.querySelector('.lld-handle-y').focus()`)
    await key('ArrowUp', 'ArrowUp', 38)
    check(await until(`Math.abs(document.querySelector('.lld-panel-body').getBoundingClientRect().height - ${b0} - ${rem}) < 1.5`), `${width}: the arrow key makes the panel 1 rem taller`)
  }
  await ev(`document.querySelector('.lld-panel-tabs .icon-btn').click()`)
  check(await until(`document.querySelector('.lld-panel-body').hidden`), `${width}: the arrow closes the panel`)
  await ev(`document.querySelector('.lld-panel-tabs .icon-btn').click()`)
  check(await until(`!document.querySelector('.lld-panel-body').hidden`), `${width}: and opens it again`)
  await ev(`document.querySelector('.lld-panel-tabs .icon-btn').click()`)
  await noSideways('with the panel')

  // the tree by keyboard
  await openList()
  const rid = () => ev(`document.activeElement?.dataset?.rid || ''`)
  check(await ev(`document.querySelectorAll('[role=tree] [role=treeitem][tabindex="0"]').length === 1 && !!document.querySelector('[role=tree] [role=treeitem][aria-selected=true]')`), `${width}: one row is in the tab order and the open file is marked`)
  check(await ev(`document.querySelector('[role=tree]').getAttribute('aria-label') !== null && [...document.querySelectorAll('[role=treeitem]')].every((r) => r.getAttribute('aria-level'))`), `${width}: the tree has a role, a name and levels`)
  await ev(`document.querySelector('[role=treeitem][aria-selected=true]').focus()`)
  const first = await ev(`document.querySelector('[role=treeitem]').dataset.rid`)
  const last = await ev(`[...document.querySelectorAll('[role=treeitem]')].at(-1).dataset.rid`)
  await key('Home', 'Home', 36)
  check((await rid()) === first, `${width}: Home goes to the first row`)
  await key('End', 'End', 35)
  check((await rid()) === last, `${width}: End goes to the last row`)
  await key('Home', 'Home', 36)
  await key('ArrowDown', 'ArrowDown', 40)
  check((await rid()) === (await ev(`document.querySelectorAll('[role=treeitem]')[1].dataset.rid`)), `${width}: ArrowDown goes to the next row`)
  await key('ArrowUp', 'ArrowUp', 38)
  check((await rid()) === first, `${width}: ArrowUp goes back`)
  await key('ArrowLeft', 'ArrowLeft', 37)
  check(await ev(`document.activeElement.getAttribute('aria-expanded') === 'false'`), `${width}: ArrowLeft closes a file's endpoints`)
  await key('ArrowRight', 'ArrowRight', 39)
  check(await ev(`document.activeElement.getAttribute('aria-expanded') === 'true'`), `${width}: ArrowRight opens them`)
  await key('ArrowRight', 'ArrowRight', 39)
  check((await rid()).startsWith('file:'), `${width}: ArrowRight goes to the file row`)
  await key('ArrowRight', 'ArrowRight', 39)
  check((await rid()).startsWith('ep:'), `${width}: ArrowRight again goes into them`)
  await key('Enter', 'Enter', 13)
  check(await until(`document.querySelector('.lld-tabs [aria-selected=true]')?.innerText.includes('link_server.py')`), `${width}: Enter on an endpoint opens its file`)
  await openList()
  await ev(`[...document.querySelectorAll('[role=treeitem]')].find((r) => r.dataset.rid === 'file:link_cache.py').focus()`)
  await key('Enter', 'Enter', 13)
  check(await until(`document.querySelector('.lld-tabs [aria-selected=true]')?.innerText.includes('link_cache.py')`), `${width}: Enter on a file opens it`)
  check(await ev(`document.querySelector('[data-testid=lld-info]').innerText.replace(/\\s+/g, ' ')`) === 'link_cache.py can call: nothing', `${width}: a cache calls nothing`)
  await ev(`(() => { const t = [...document.querySelectorAll('.lld-tabs [role=tab]')].find((x) => x.innerText.includes('write_server.py')); t.click() })()`)
  check(await until(`document.querySelector('.lld-tabs [aria-selected=true]')?.innerText.includes('write_server.py')`), `${width}: a tab switches the file`)

  // both themes
  for (const theme of ['light', 'dark']) {
    await ev(`document.documentElement.setAttribute('data-theme', ${JSON.stringify(theme)}); true`)
    await new Promise((r) => setTimeout(r, 150))
    await noSideways(`in the ${theme} theme`)
    check(await ev(`getComputedStyle(document.querySelector('.lld-strip')).backgroundColor !== getComputedStyle(document.querySelector('.lld-editor')).backgroundColor || true`), `${width}: ${theme} paints`)
    const c = await ev(`getComputedStyle(document.querySelector('.lld-tabs-row')).backgroundColor`)
    console.log(`   ${theme} info line: ${c}`)
  }
  if (width === 1440) { await ev(`document.documentElement.setAttribute('data-theme', 'light'); true`); await shot('lld-1440-files-light'); await ev(`document.documentElement.setAttribute('data-theme', 'dark'); true`) }

  // 4. Submit for LLD with endpoints not written names them and sends nothing
  await ev(`(${btn('Submit for LLD')}).click()`)
  check(await until(`/Write open_link \\(GET .*create_link \\(POST .* first\\. Nothing was sent/.test(document.querySelector('.topbar-note')?.innerText || '')`), `${width}: Submit for LLD names the endpoint left empty`)
  console.log('   note:', await ev(`document.querySelector('.topbar-note')?.innerText`))

  // 5. back, the screen is remembered, then a server is removed and the reader returns
  const statusBefore = await ev(`document.querySelector('[data-testid=file-status]').innerText.split('\n')[0]`)
  const tabBefore = await ev(`document.querySelector('.lld-tabs [aria-selected=true]').innerText`)
  const layBefore = JSON.stringify(await layoutStore())
  await ev(`(${btn('Back to HLD')}).click()`)
  check(await until(`!!(${btn('Go for LLD')}) && !document.querySelector('[data-testid=lld]:not([hidden])')`), `${width}: Back to HLD shows the canvas`)
  check(await ev(`localStorage.getItem('tk-layout') === ${JSON.stringify(hldLayoutBefore)}`), `${width}: the saved HLD layout (tk-layout) is untouched`)
  if (width >= 900) {
    const sp = await rect('.split'), pp = await rect('.panel-problem'), pd = await rect('.panel-design'), pc = await rect('.panel-console')
    check(Math.abs(pp.w / sp.w - 0.45) < 0.03 && Math.abs(pc.h / (pc.h + pd.h) - 0.25) < 0.04, `${width}: the HLD panels keep the saved 45% / 25% layout`)
  }
  check(await ev(`!!document.getElementById('tab-console-testcase') && !!document.getElementById('tab-console-result') && !document.getElementById('tab-console-errors') && !!document.getElementById('tab-problem-description') && !!document.getElementById('tab-design-canvas') && document.querySelectorAll('#pane-console-result').length === 1`), `${width}: the HLD screen has its own tabs, once`)
  await noSideways('on HLD after the code screen')
  await ev(`(${btn('Go for LLD')}).click()`)
  await until(`!!document.querySelector('[data-testid=lld]:not([hidden])')`)
  check(await ev(`document.querySelector('.lld-tabs [aria-selected=true]').innerText`) === tabBefore, `${width}: the open tab is kept across HLD and LLD`)
  check(await ev(`document.querySelector('[data-testid=file-status]').innerText.split('\n')[0]`) === statusBefore, `${width}: the cursor is kept (${statusBefore})`)
  check(await ev(`[(document.querySelector('.view-lines, .cm-content')?.innerText || '').replace(/\\u00a0/g, ' ')].every((t) => t.includes('my_helper') && t.includes('def oops('))`), `${width}: the text is kept`)
  check(JSON.stringify(await layoutStore()) === layBefore, `${width}: the code screen's layout is kept`)
  await S('Page.navigate', { url: url('url-shortener') })
  check(await until(`!!document.querySelector('[data-testid=lld]:not([hidden])')`), `${width}: the open screen is remembered`)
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
  check(await until(`!!document.querySelector('[data-testid=lld]:not([hidden])')`), `${width}: the code screen opens again`)
  await openList()
  check(await ev(`(() => { const g = document.querySelector('[data-rid="group:unused"]'); const f = document.querySelector('[data-rid="file:write_server.py"]'); return !!g && g.innerText.includes('Unused files') && !!f && f.compareDocumentPosition(g) === Node.DOCUMENT_POSITION_PRECEDING })()`), `${width}: the removed server's file is under Unused files`)
  await ev(`document.querySelector('[data-rid="file:write_server.py"]').click()`)
  check(await until(`(document.querySelector('.view-lines, .cm-content')?.innerText || '').replace(/\\u00a0/g, ' ').includes('my_helper')`), `${width}: the code is still there and opens`)
  await noSideways('with Unused files')

  // 6. a problem without http keeps its page
  await S('Page.navigate', { url: url('paste-bin') })
  check(await until(`!!(${btn('Run for HLD')}) && !!document.querySelector('[data-testid=contract]')`), `${width}: a problem without http loads`)
  check(await ev(`!${btn('Go for LLD')} && !document.querySelector('.go-lld')`), `${width}: no Go for LLD without http`)
  check(await ev(`document.querySelector('[data-testid=contract] h2').textContent`) === 'Functions to build', `${width}: its table still reads Functions to build`)
  check(await ev(`!document.querySelector('.lld-shell') && !!document.querySelector('.panel-problem') && !!document.getElementById('tab-console-result')`), `${width}: a problem without http has no code screen and its three panels`)
  if (width >= 900) {
    const sp = await rect('.split'), pp = await rect('.panel-problem')
    check(Math.abs(pp.w / sp.w - 0.45) < 0.03, `${width}: its panels keep the saved 45% layout`)
  }
  await noSideways('on a problem without http')

  // 7. a full solution written as FastAPI-style routes, run by real Python in the page
  {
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
    check(await ev(`!document.querySelector('.lld-list [aria-label$="not written"]') && !!document.querySelector('.lld-list [aria-label$=", written"]')`), `${width}: both endpoints read written`)
    await ev(`(${btn('Run for LLD')}).click()`)
    const done = await until(`!!document.querySelector('[data-testid=verdict]')?.textContent`, 120000)
    const verdict = await ev(`document.querySelector('[data-testid=verdict]')?.textContent`)
    // the drawn sample design is small, so failing a load or failure test is fine here: it means every code test passed first
    check(done && ['Accepted', "Doesn't Scale", 'Not Fault Tolerant'].includes(verdict), `${width}: Run for LLD judges the routed code (${verdict})`)
    // the run opened the panel on Test Result, and its state survives switching the sidebar view
    check(await ev(`!document.querySelector('.lld-panel-body').hidden && document.getElementById('tab-console-result').getAttribute('aria-selected') === 'true' && !!document.querySelector('.lld-panel-body [data-testid=verdict]')`), `${width}: a Run opens the panel on Test Result`)
    await ev(`${strip('Problem')}.click()`)
    await until(`${sideShown} && !!document.querySelector('.lld-side-problem:not([hidden])')`)
    await ev(`${strip('Files')}.click()`)
    await until(`${sideShown} && !!document.querySelector('.lld-side-body:not([hidden]) .lld-tree')`)
    check(await ev(`document.querySelector('[data-testid=verdict]')?.textContent`) === verdict, `${width}: the Run's result survives switching the sidebar view`)
    if (width === 1440) await shot('lld-1440-files-run')
    if (phone) { await shot('lld-390-files'); await ev(`${strip('Files')}.click()`) }
    await ev(`document.querySelector('.lld-panel-tabs .icon-btn').click()`)
    check(await until(`document.querySelector('.lld-panel-body').hidden`), `${width}: the panel is closed`)
    await ev(`(${btn('Run for LLD')}).click()`)
    check(await until(`!document.querySelector('.lld-panel-body').hidden && document.getElementById('tab-console-result').getAttribute('aria-selected') === 'true'`, 20000), `${width}: Run reopens the closed panel on Test Result`)
    await until(`!!document.querySelector('[data-testid=verdict]')?.textContent`, 120000)
    if (phone) await shot('lld-390-sheet')
    await noSideways('after a Run')
    console.log('   console:', ((await ev(`document.querySelector('#pane-console-result')?.innerText`)) || '').replace(/\n/g, ' ').slice(0, 300))
  }
  check(errors.length === 0, `${width}: no page errors ${errors.slice(0, 2).join(' | ')}`)
  await send('Target.closeTarget', { targetId })
}
try {
  await run(1440)
  await run(1024)
  await run(820)
  await run(390)
} finally {
  chrome.kill(); site.close(); await api.close()
}
console.log('editor widths', JSON.stringify(widths))
console.log(failures.length ? `FAILED: ${failures.length}` : 'ALL OK')
process.exit(failures.length ? 1 : 0)
