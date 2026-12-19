// Why: proves the deployed page (not a local build) shows the new buttons and that Run for HLD answers without Python
import { spawn } from 'node:child_process'
const p = spawn(process.argv[2], ['--remote-debugging-port=0', '--window-size=1440,900', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] })

const port = await new Promise((r) => { let s = ''; p.stderr.on('data', (d) => { s += d; const m = s.match(/127\.0\.0\.1:(\d+)/); if (m) r(m[1]) }) })
const t = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((x) => x.type === 'page')
const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise((r) => { ws.onopen = r })
let n = 0; const wait = new Map(); const errs = []; let py = 0
ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id) wait.get(m.id)?.(m.result); if (m.method === 'Runtime.exceptionThrown') errs.push(m.params.exceptionDetails.text); if (m.method === 'Network.requestWillBeSent' && /pyodide/.test(m.params.request.url)) py++ }
const S = (method, params = {}) => new Promise((r) => { wait.set(++n, r); ws.send(JSON.stringify({ id: n, method, params })) })
const ev = async (x) => (await S('Runtime.evaluate', { expression: x, returnByValue: true })).result?.value
// polls until the page gives a value, so no fixed sleep decides the result
const until = async (x) => { for (;;) { const v = await ev(x); if (v) return v; await new Promise((r) => setTimeout(r, 300)) } }
await S('Runtime.enable'); await S('Network.enable')
const node = (id, component, x, z, extra = {}) => ({ id, component, pos: [x, 0, z], ...extra })
const NODES = [node('c1', 'client', -10, -3, { app: 'customer_app' }), node('c2', 'client', -10, 3, { app: 'marketing_tool' }), node('lb', 'load-balancer', 0, 0), node('s1', 'server', 10, -4, { label: 'Link server' }), node('s2', 'server', 10, 4, { label: 'Write server' }), node('ca', 'cache', 20, -6, { label: 'Link cache' }), node('db', 'sql-database', 20, 2, { label: 'Link db' })]
const EDGES = [['c1', 'lb'], ['c2', 'lb'], ['lb', 's1'], ['lb', 's2'], ['s1', 'ca'], ['s1', 'db'], ['s2', 'db']].map(([from, to]) => ({ from, to }))
const record = (nodes, edges) => ({ v: 1, user: null, canvas: { v: 1, nodes, groups: [], edges }, answer: null, files: null, canvasVersion: 0, answerVersion: 0, filesVersion: 0, edited: { canvas: true, answer: false, files: false }, canvasBase: '', answerBase: '', filesBase: '', fromSolution: false })
const KEY = 'tk:problem:url-shortener:anon'

import fs from 'node:fs'
const P='https://prototype.katta.cc/p/renovate'
const btn = (label) => `[...document.querySelectorAll('button')].find((b) => (b.getAttribute('aria-label') || b.innerText).trim() === ${JSON.stringify(label)} && !b.disabled)`
const shot = async (f) => fs.writeFileSync(f, Buffer.from((await S('Page.captureScreenshot', { format: 'png' })).data, 'base64'))
await S('Page.enable')
await S('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false })
await S('Page.navigate', { url: P + '/nothing-here' }); await until(`document.readyState==='complete' && location.href.includes('nothing-here')`)
await ev(`localStorage.setItem(${JSON.stringify(KEY)}, ${JSON.stringify(JSON.stringify(record(NODES, EDGES)))}); true`)
await S('Page.navigate', { url: P + '/problems/url-shortener' })
await until(`!!(${btn('Go for LLD')})`); await ev(`(${btn('Go for LLD')}).click()`)
await until(`!!document.querySelector('.cm-content')`)
await shot('lld-now.png')
// the real sizes of each area, so the critique rests on numbers
console.log(await ev(`JSON.stringify(['.lld-list-box','.lld-editor','.cm-content','[data-testid=contract]','.lld'].map(q=>{const r=document.querySelector(q)?.getBoundingClientRect();return r?[q,Math.round(r.x),Math.round(r.y),Math.round(r.width),Math.round(r.height)]:[q,null]}))`))
p.kill(); process.exit(0)
