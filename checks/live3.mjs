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
await S('Page.navigate', { url: 'https://prototype.katta.cc/p/renovate/problems/url-shortener' })
const b = `[...document.querySelectorAll('button')].find(b=>b.getAttribute('aria-label')==='Run for HLD'&&!b.disabled)`
await until(`!!${b}`)
console.log('buttons:', await ev(`[...document.querySelectorAll('button[aria-label]')].map(b=>b.getAttribute('aria-label')).filter(x=>/HLD|LLD/.test(x)).join(' | ')`))
await ev(`${b}.click()`)
let tries=0; while(!(await ev(`(document.querySelector('[data-testid=verdict-message]')||{}).innerText`)) && tries++<200) await new Promise(r=>setTimeout(r,300))
console.log('waited', tries*0.3, 's; result pane:', await ev(`(document.querySelector('#pane-console-result')||{}).innerText?.replace(/\n+/g,' | ').slice(0,400)`)); console.log('errors', errs.slice(0,3)); if(tries>200){p.kill();process.exit(1)}
console.log('message:', await until(`(document.querySelector('[data-testid=verdict-message]')||{}).innerText`))
console.log('verdict:', await ev(`(document.body.innerText.match(/Design Error|Compile Error|Design Accepted/)||[])[0]`))
await ev(`[...document.querySelectorAll('button')].find(b=>b.innerText.trim()==='Go for LLD').click()`); console.log('go for lld on an empty design:', await until(`(document.querySelector('.topbar-note')||{}).innerText`)); console.log('table:', await ev(`document.querySelector('[data-testid=contract]').innerText.replace(/\\n+/g,' | ').slice(0,420)`))
console.log('page errors:', errs.length, 'python requests:', py)
p.kill(); process.exit(0)
