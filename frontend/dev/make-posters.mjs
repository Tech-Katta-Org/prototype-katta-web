// make-posters: renders the landing's posters (FRONTEND.md 3.3): an image of the 3D scene, shown until the engine has loaded. One image per theme and
// size: public/posters/landing-{dark,light}-{wide,phone}.webp. Run against a built, served site, with Playwright and Pillow installed:
//   npm run build && npx vite preview --port 4173 &   then   node dev/make-posters.mjs
// The posters are committed, so a build never needs a GPU or a browser; re-run this when the scene or the palette changes.
import { createRequire } from 'node:module'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { routeStub } from './stub-api.mjs'

const here = path.dirname(fileURLToPath(import.meta.url))
const require = createRequire(import.meta.url)
const { chromium } = require('playwright')
const BASE = process.env.BASE || 'http://localhost:4173'
const OUT = path.join(here, '..', 'public', 'posters')
// wide: the desktop stage; phone: the phone stage at 2x. `out` is the ceiling the image is shrunk to, so the poster stays a few KB.
const SIZES = { wide: { viewport: { width: 1366, height: 900 }, dpr: 1, out: [1280, 720] }, phone: { viewport: { width: 390, height: 844 }, dpr: 2, out: [450, 975] } }

// swiftshader: software WebGL, so this runs on a machine with no GPU (CI)
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
for (const theme of ['dark', 'light']) {
  for (const [size, cfg] of Object.entries(SIZES)) {
    const ctx = await browser.newContext({ viewport: cfg.viewport, deviceScaleFactor: cfg.dpr, isMobile: size === 'phone', hasTouch: size === 'phone' })
    const page = await ctx.newPage()
    await routeStub(page)
    // the theme is the reader's stored choice; tk-3d-played lets a machine with reduced motion draw 3D too
    await page.addInitScript((t) => {
      try { localStorage.setItem('tk-theme', t); sessionStorage.setItem('tk-3d-played', '1') } catch { /* blocked */ }
    }, theme)
    await page.goto(`${BASE}/`)
    await page.locator('.stage[data-three="on"]').waitFor({ timeout: 60000 })
    await page.waitForTimeout(5000) // the parts have risen
    // only the canvas is kept: everything else is hidden and the background made transparent, so the poster sits on the page's own colour
    await page.addStyleTag({ content: 'html,body,.stage-wrap,.stage{background:transparent!important} body *{visibility:hidden!important} body::before{display:none!important} .overlay,.view-switch,.stage::after{display:none!important} .world-host,.world-host canvas{visibility:visible!important;-webkit-mask-image:none!important;mask-image:none!important;opacity:1!important;filter:none!important}' })
    const tmp = path.join(here, `.tmp-${theme}-${size}.png`)
    await page.locator('.world-host canvas').first().screenshot({ path: tmp, omitBackground: true })
    // Pillow writes the WebP: alpha kept (the poster sits on the page colour), near-transparent noise cleared so the edges stay clean
    execFileSync('python3', ['-I', '-c', "import sys;from PIL import Image;i=Image.open(sys.argv[1]).convert('RGBA');r,g,b,a=i.split();i=Image.merge('RGBA',(r,g,b,a.point(lambda v:0 if v<10 else v)));i.thumbnail((int(sys.argv[3]),int(sys.argv[4])));i.save(sys.argv[2],'WEBP',quality=40,method=6,alpha_quality=40)", tmp, path.join(OUT, `landing-${theme}-${size}.webp`), String(cfg.out[0]), String(cfg.out[1])])
    fs.unlinkSync(tmp)
    await ctx.close()
    console.log('made', theme, size)
  }
}
await browser.close()
