// Why this file: proves the two risks of the move in a real browser with made-up addresses (context 34-SYSCODE-MERGE.md): syscode beside another site
// at one address, and a reader's browser work crossing from the old address. Nothing leaves this computer. Run: npm run build && node dev/merge-trial.mjs
import { createServer } from 'node:http'
import { readFileSync, existsSync, statSync } from 'node:fs'
import { createRequire } from 'node:module'
import { extname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'

// Why require: Playwright is installed for the machine, not for this project
const { chromium } = createRequire(import.meta.url)('playwright')
const dist = fileURLToPath(new URL('../dist', import.meta.url))
const PORT = 4801
const NEW = `http://tech.merge.test:${PORT}`
const OLD = `http://prototype.merge.test:${PORT}`
// Why a third, unrelated site: it must get nothing out of the old page
const OTHER = `http://stranger.test:${PORT}`
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json', '.wasm': 'application/wasm' }
// Why these: the addresses that would become Worker routes of syscode; everything else stays with the site of today
const SYSCODE = /^\/(problems|plan|profile|sys)(\/|$)/

const server = createServer((req, res) => {
  const { pathname } = new URL(req.url, NEW)
  const html = (text) => res.writeHead(200, { 'content-type': 'text/html' }).end(text)
  if (req.headers.host.startsWith('stranger') || pathname === '/seed') return html('<body>empty</body>')
  if (!SYSCODE.test(pathname)) return html(`<body><h1>lab page ${pathname}</h1><a href="/problems">Problems</a></body>`)
  const file = join(dist, pathname)
  const found = existsSync(file) && statSync(file).isFile() ? file : join(dist, 'index.html')
  res.writeHead(200, { 'content-type': TYPES[extname(found)] ?? 'application/octet-stream' }).end(readFileSync(found))
}).listen(PORT)

const browser = await chromium.launch({ args: [`--host-resolver-rules=MAP *.merge.test 127.0.0.1, MAP stranger.test 127.0.0.1`] })
try {
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))

  // 1. one address, two sites
  await page.goto(`${NEW}/`)
  await page.click('text=Problems')
  await page.waitForSelector('a[href="/problems/url-shortener"]')
  await page.click('a[href="/problems/url-shortener"]')
  await page.waitForURL(`${NEW}/problems/url-shortener`)
  await page.waitForSelector('canvas, svg')
  await page.reload()
  await page.waitForSelector('canvas, svg')
  for (const path of ['/plan', '/profile']) {
    await page.goto(NEW + path)
    await page.waitForSelector('main')
    assert.doesNotMatch(await page.innerText('body'), /nothing at this address/)
  }
  await page.goto(`${NEW}/learn/concepts/caching`)
  assert.match(await page.innerText('body'), /lab page/)
  console.log('ok: pages at the new addresses, deep links and reload, the other site untouched')

  // 2. browser work crosses
  const work = { 'syscode.v1.notes.url-shortener': 'my note', 'syscode.v1.u.abc.draft': '{}', 'tk-note:leaderboard': 'renovate note', 'other-app': 'not ours' }
  await page.goto(`${OLD}/seed`)
  await page.evaluate((w) => Object.entries(w).forEach(([k, v]) => localStorage.setItem(k, v)), work)
  // Why bundled code from the source: the site does not call it yet, so the page loads the module itself
  const module = readFileSync(new URL('../src/backend/carry.js', import.meta.url), 'utf8').replace(/^import .*store.js'$/m, "const PREFIX = 'syscode.v1.'")
  const ask = (where) => async () => {
    await page.goto(where)
    return page.evaluate(async ([code, old]) => {
      const m = await import(URL.createObjectURL(new Blob([code], { type: 'text/javascript' })))
      return m.askOldAddress(old, 2000)
    }, [module, `${OLD}/sys/carry.html`])
  }
  const got = Object.fromEntries(await ask(`${NEW}/`)())
  const { 'other-app': _, ...ours } = work
  assert.deepEqual(got, ours)
  assert.equal(await ask(`${OTHER}/`)(), null)
  await page.goto(`${OLD}/seed`)
  assert.equal(await page.evaluate(() => localStorage.length >= 4), true)
  console.log('ok: browser work read across addresses, nothing for a stranger, the old copy stays')
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  server.close()
}
