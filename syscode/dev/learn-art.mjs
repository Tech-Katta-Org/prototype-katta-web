// Why this file: the learn cards show fine still objects, because four more live WebGL views on the start page are too many.
// Run it by hand (`node dev/learn-art.mjs <folder> [track...]`, the site's folder is src/learn/art) after a change to learn-models.js or learn-render.js, look at the pictures and commit them.
// It is no part of build or test. It needs Playwright and a headless Chrome;
// PLAYWRIGHT and CHROME point elsewhere if yours are not at the default paths; PORT if 5292 is taken.
import { mkdirSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { homedir } from 'node:os'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'
import { TRACKS } from '../src/learn/tracks.js'

const [folder, ...only] = process.argv.slice(2)
// Why checked first: a slip must not start a browser only to fail on the path
if (!folder) throw new Error('usage: node dev/learn-art.mjs <folder> [track...]')

const root = fileURLToPath(new URL('..', import.meta.url))
const cache = join(homedir(), '.cache')
const playwright = process.env.PLAYWRIGHT ?? join(cache, 'codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright')
const executablePath = process.env.CHROME ?? join(homedir(), 'Library/Caches/ms-playwright/chromium_headless_shell-1260/chrome-headless-shell-mac-arm64/chrome-headless-shell')
// the limit for one file, so four cards cost less than one photograph
const LIMIT = 12 * 1024

const server = await createServer({ root, server: { port: Number(process.env.PORT ?? 5292), strictPort: true } })
await server.listen()
const { chromium } = createRequire(import.meta.url)(playwright)
const browser = await chromium.launch({ executablePath, args: ['--use-angle=metal'] })
try {
  const page = await browser.newPage()
  page.on('pageerror', (error) => console.error(error.message))
  // Why a bare page instead of the app: the app imports these very pictures, so it could not start before they exist
  const base = server.resolvedUrls.local[0]
  await page.route(base, (route) => route.fulfill({ contentType: 'text/html', body: '<!doctype html><body>' }))
  await page.goto(base)
  mkdirSync(resolve(folder), { recursive: true })
  for (const { slug } of TRACKS.filter(({ slug }) => !only.length || only.includes(slug))) {
    for (const look of ['light', 'dark']) {
      const webp = await page.evaluate(
        async ({ base, slug, look, LIMIT }) => {
          const { render, encode } = await import(`${base}dev/learn-render.js`)
          return encode(render(slug, look), LIMIT)
        },
        { base, slug, look, LIMIT },
      )
      const bytes = Buffer.from(webp, 'base64')
      writeFileSync(join(resolve(folder), `${slug}-${look}.webp`), bytes)
      console.log(`${slug}-${look}.webp ${(bytes.length / 1024).toFixed(1)} KB`)
    }
  }
} finally {
  await browser.close()
  await server.close()
}
