// Why this file: the contest pictures show our own 3D parts, and stills cost a list page no live WebGL view and no three.js.
// Run it by hand (`node dev/contest-art.mjs <folder>`, the site's folder is src/contest/art) after a change to contest-designs.js,
// contest-art-render.js or the models, look at the pictures and commit them. It is no part of build or test.
// It needs Playwright and a headless Chrome; PLAYWRIGHT and CHROME point elsewhere if yours are not at the default paths; PORT if 5293 is taken.
import { mkdirSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { homedir } from 'node:os'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'
import { DESIGNS } from './contest-designs.js'

const [folder] = process.argv.slice(2)
// Why checked first: a slip must not start a browser only to fail on the path
if (!folder) throw new Error('usage: node dev/contest-art.mjs <folder>')

const root = fileURLToPath(new URL('..', import.meta.url))
const cache = join(homedir(), '.cache')
const playwright = process.env.PLAYWRIGHT ?? join(cache, 'codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright')
const executablePath = process.env.CHROME ?? join(homedir(), 'Library/Caches/ms-playwright/chromium_headless_shell-1260/chrome-headless-shell-mac-arm64/chrome-headless-shell')
// the limit for one file: a list page shows a few of these
const LIMIT = 30 * 1024
// Why by platform: Metal exists only on a Mac; elsewhere Chrome must be let draw WebGL in software
const gl = process.platform === 'darwin' ? ['--use-angle=metal'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']

const server = await createServer({ root, server: { port: Number(process.env.PORT ?? 5293), strictPort: true } })
await server.listen()
const { chromium } = createRequire(import.meta.url)(playwright)
const browser = await chromium.launch({ executablePath, args: gl })
try {
  const page = await browser.newPage()
  page.on('pageerror', (error) => console.error(error.message))
  // Why a bare page instead of the app: the app imports these very pictures, so it could not start before they exist
  const base = server.resolvedUrls.local[0]
  await page.route(base, (route) => route.fulfill({ contentType: 'text/html', body: '<!doctype html><html><body>' }))
  await page.goto(base)
  mkdirSync(resolve(folder), { recursive: true })
  for (let index = 0; index < DESIGNS.length; index++) {
    for (const look of ['light', 'dark']) {
      const { webp, covered } = await page.evaluate(
        async ({ base, index, look, LIMIT }) => {
          const { render } = await import(`${base}dev/contest-art-render.js`)
          const { encode } = await import(`${base}dev/learn-render.js`)
          const { canvas, covered } = render(index, look)
          return { webp: encode(canvas, LIMIT), covered }
        },
        { base, index, look, LIMIT },
      )
      const bytes = Buffer.from(webp, 'base64')
      const name = `${index + 1}-${look}.webp`
      writeFileSync(join(resolve(folder), name), bytes)
      console.log(`${name} ${(bytes.length / 1024).toFixed(1)} KB${covered.length ? ` COVERED or cut: ${covered.join(', ')}` : ''}`)
    }
  }
} finally {
  await browser.close()
  await server.close()
}
