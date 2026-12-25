// Why a real browser: what fails, what fires and what the cache keeps is the browser's doing, so index.html's guard is run in Chromium
import test from 'node:test'
import assert from 'node:assert/strict'
import { execSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { createRequire } from 'node:module'

// Why optional: Playwright is not a dependency of syscode; CI without it skips these
let chromium
try {
  ;({ chromium } = createRequire(`${execSync('npm root -g').toString().trim()}/`)('playwright'))
} catch {}

const guard = readFileSync(new URL('../index.html', import.meta.url), 'utf8').match(/<script data-guard>[\s\S]*?<\/script>/)[0]
// Why shortened: the real waits add up to half a minute
const PAGE = `<!doctype html><head>${guard.replace(/const WAITS = \[[^\]]*\]/, 'const WAITS = [50, 50, 50]')}
<script type="module" crossorigin src="/p/syscode/assets/index-a.js"></script><link rel="stylesheet" crossorigin href="/p/syscode/assets/index-a.css"></head>
<body><div id="root"><p data-loading>Loading</p></div></body>`
const FILES = { '/p/syscode/assets/index-a.js': ['text/javascript', "document.getElementById('root').textContent = 'started'"], '/p/syscode/assets/index-a.css': ['text/css', 'body { color: rgb(1, 2, 3) }'] }

// Why this server: like the Worker during a release, it answers a file that is "not there yet" with the page, to be kept for an hour
async function run(t, bad, extra = '') {
  const asked = {}
  const server = createServer((req, res) => {
    const file = FILES[req.url]
    const n = (asked[req.url] = (asked[req.url] ?? 0) + 1)
    const [type, body] = file && !bad(req.url, n) ? file : ['text/html', PAGE.replace('</head>', `${extra}</head>`)]
    res.writeHead(200, { 'content-type': type, 'cache-control': file ? 'public, max-age=3600' : 'no-cache' })
    res.end(body)
  })
  await new Promise((done) => server.listen(0, done))
  const browser = await chromium.launch()
  t.after(() => (server.close(), browser.close()))
  const page = await browser.newPage()
  await page.goto(`http://localhost:${server.address().port}/`)
  return { page, asked }
}

const colour = (page) => page.evaluate(() => getComputedStyle(document.body).color)

for (const [what, url] of [['script', '/p/syscode/assets/index-a.js'], ['stylesheet', '/p/syscode/assets/index-a.css']]) {
  test(`a ${what} answered as a page at first is fetched again and the page reloads`, { skip: !chromium }, async (t) => {
    const { page, asked } = await run(t, (path, n) => path === url && n === 1)
    await page.waitForFunction(() => document.getElementById('root')?.textContent === 'started' && getComputedStyle(document.body).color === 'rgb(1, 2, 3)')
    assert.equal(await colour(page), 'rgb(1, 2, 3)')
    assert.equal(asked[url], 2)
  })
}

test('a script that never comes ends in a sentence and a button, without looping', { skip: !chromium }, async (t) => {
  let broken = true
  const { page, asked } = await run(t, (path) => path === '/p/syscode/assets/index-a.js' && broken)
  await page.getByRole('button', { name: 'Reload' }).waitFor()
  const tries = asked['/p/syscode/assets/index-a.js']
  await page.waitForTimeout(500)
  assert.equal(asked['/p/syscode/assets/index-a.js'], tries)
  assert.equal(await page.getByText('Loading', { exact: true }).count(), 0)
  broken = false
  await page.getByRole('button', { name: 'Reload' }).click()
  await page.waitForFunction(() => document.getElementById('root')?.textContent === 'started')
})

// Why: ad blockers stop Google's and Cloudflare's scripts, and a page that works must not reload for that
test("another site's script that fails does not reload the page", { skip: !chromium }, async (t) => {
  const { page, asked } = await run(t, () => false, '<script src="http://127.0.0.1:1/blocked.js"></script>')
  await page.waitForTimeout(500)
  assert.equal(await page.locator('#root').textContent(), 'started')
  assert.equal(asked['/'], 1)
})

// Why: seen live on 2026-12-25: Google's sign-in style may not be read by the page, and a style still loading has no rules yet
test('a foreign style, an empty one and one still on its way do not reload the page', { skip: !chromium }, async (t) => {
  const foreign = createServer((req, res) => (res.writeHead(200, { 'content-type': 'text/css' }), res.end('i { color: red }')))
  await new Promise((done) => foreign.listen(0, done))
  t.after(() => foreign.close())
  const extra = `<link rel="stylesheet" href="http://127.0.0.1:${foreign.address().port}/style.css"><style></style>
<script>addEventListener('load', () => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = '/later.css'; document.head.append(l) }, { capture: true, once: true })</script>`
  const { page, asked } = await run(t, () => false, extra)
  await page.waitForTimeout(500)
  assert.equal(await page.locator('#root').textContent(), 'started')
  assert.equal(await page.getByRole('button', { name: 'Reload' }).count(), 0)
  assert.equal(asked['/'], 1)
})
