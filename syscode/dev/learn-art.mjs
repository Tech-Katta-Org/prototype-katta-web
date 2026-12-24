// Why this file: the learn cards show the site's own 3D parts as still pictures, because four more live WebGL views on the start page are too many.
// Run it by hand (`node dev/learn-art.mjs`) after a change to a track's drawing, to src/scene, or to the scene tokens of theme.css, then look at the pictures and commit them.
// It is no part of build or test. It needs Playwright and a headless Chrome;
// PLAYWRIGHT and CHROME point elsewhere if yours are not at the default paths.
import { writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'
import { TRACKS } from '../src/learn/tracks.js'

const root = fileURLToPath(new URL('..', import.meta.url))
const cache = join(homedir(), '.cache')
const playwright = process.env.PLAYWRIGHT ?? join(cache, 'codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright')
const executablePath = process.env.CHROME ?? join(homedir(), 'Library/Caches/ms-playwright/chromium_headless_shell-1260/chrome-headless-shell-mac-arm64/chrome-headless-shell')

// the size of the picture on the card (style.css, .lcard img)
const WIDTH = 150
const HEIGHT = 124
// the limit for one file, so four cards cost less than one photograph
const LIMIT = 12 * 1024
// Why by hand for each: the scene frames a drawing with air around it, and each shape fills that differently.
// w, h: the box the drawing is fitted into; x, y: where its middle sits on the card's picture.
const FRAME = {
  'system-design': { w: 150, h: 112, x: 86, y: 66 },
  aws: { w: 140, h: 100, x: 90, y: 64 },
  azure: { w: 140, h: 100, x: 90, y: 64 },
  gcp: { w: 140, h: 100, x: 90, y: 64 },
}
// the scene keeps 24 px of air on every side of what it fits
const AIR = 48

const server = await createServer({ root, server: { port: 5292, strictPort: true } })
await server.listen()
const { chromium } = createRequire(import.meta.url)(playwright)
const browser = await chromium.launch({ executablePath, args: ['--use-angle=metal'] })
try {
  // Why reduced motion: the scene then draws no dots, which would freeze as red specks on the arrows. 2x for sharp screens.
  const page = await browser.newPage({ viewport: { width: 600, height: 400 }, deviceScaleFactor: 2, reducedMotion: 'reduce' })
  // Why a bare page instead of the app: the app imports these very pictures, so it could not start before they exist. It needs only the colour tokens.
  const base = server.resolvedUrls.local[0]
  await page.route(base, (route) => route.fulfill({ contentType: 'text/html', body: '<!doctype html><style>canvas{display:block;width:100%;height:100%}</style><body style="margin:0">' }))
  await page.goto(base)
  await page.evaluate((base) => import(`${base}src/theme.css`), base)
  for (const { slug, drawing } of TRACKS) {
    for (const look of ['light', 'dark']) {
      const { w, h, x, y } = FRAME[slug]
      // a bare page that keeps the site's tokens: the picture's window, with the scene larger than it behind
      await page.evaluate(
        async ({ base, drawing, look, box, WIDTH, HEIGHT }) => {
          const { createScene } = await import(`${base}src/scene/view.js`)
          window.view?.dispose()
          document.documentElement.dataset.look = look
          document.documentElement.style.background = document.body.style.background = 'transparent'
          document.body.innerHTML = `<div id="shot" style="position:relative;overflow:hidden;width:${WIDTH}px;height:${HEIGHT}px"><div style="position:absolute;left:${box.left}px;top:${box.top}px;width:${box.width}px;height:${box.height}px"></div></div>`
          window.view = createScene(document.querySelector('#shot > div'), { labels: false, nearest: 4 })
          window.view.setDoc(drawing)
          await new Promise((done) => setTimeout(done, 500))
        },
        { base, drawing, look, box: { left: x - (w + AIR) / 2, top: y - (h + AIR) / 2, width: w + AIR, height: h + AIR }, WIDTH, HEIGHT },
      )
      const png = await page.locator('#shot').screenshot({ omitBackground: true })
      // Why the browser encodes: no image library to install; quality steps down only as far as the limit needs
      const webp = await page.evaluate(
        async ({ src, LIMIT }) => {
          const image = new Image()
          image.src = src
          await image.decode()
          const canvas = document.createElement('canvas')
          canvas.width = image.width
          canvas.height = image.height
          canvas.getContext('2d').drawImage(image, 0, 0)
          let out = ''
          for (let quality = 0.92; quality > 0.3; quality -= 0.04) {
            out = canvas.toDataURL('image/webp', quality).split(',')[1]
            if ((out.length * 3) / 4 <= LIMIT) break
          }
          return out
        },
        { src: `data:image/png;base64,${png.toString('base64')}`, LIMIT },
      )
      const bytes = Buffer.from(webp, 'base64')
      writeFileSync(join(root, 'src/learn/art', `${slug}-${look}.webp`), bytes)
      console.log(`${slug}-${look}.webp ${(bytes.length / 1024).toFixed(1)} KB`)
    }
  }
} finally {
  await browser.close()
  await server.close()
}
