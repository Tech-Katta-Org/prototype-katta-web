// make-posters: renders the landing's poster images from the 3D scene itself (FRONTEND.md 3.3). A poster is the picture the page paints first,
// before the 3D engine has loaded, so it must look like the scene does when it is live: this script opens the real page, waits for the live
// scene, and saves just its canvas. One file per theme and size: public/posters/landing-{dark,light}-{wide,phone}.webp.
//
// Run with the site and the API up (dev server on :5173 and the harness, or any build served with its API):
//   API_DIR=../../prototype-katta-api npm run harness      (terminal 1)
//   npm run dev                                            (terminal 2)
//   npm run posters                                        (terminal 3)
// It needs Playwright with a Chromium and python3 with Pillow (the WebP writer); neither is a dependency of the app, because posters are
// made rarely and committed. PLAYWRIGHT=/path/to/node_modules/playwright points at an install that is not on the normal resolution path.
import { createRequire } from 'node:module'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const here = path.dirname(fileURLToPath(import.meta.url))
const out = path.join(here, '..', 'public', 'posters')
const BASE = process.env.BASE || 'http://localhost:5173'
const require = createRequire(import.meta.url)
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright')

// the two sizes the page asks for (a phone-sized screen gets the tall one); `max` caps the file, since a poster is only the first paint
const SIZES = {
  wide: { viewport: { width: 1366, height: 900 }, dpr: 1, max: [1280, 720] },
  phone: { viewport: { width: 390, height: 844 }, dpr: 2, max: [450, 975] },
}

// Chromium without a GPU (a build machine, CI) draws WebGL in software with these flags, which is slow but identical on every machine
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
fs.mkdirSync(out, { recursive: true })
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'posters-'))
try {
  for (const theme of ['dark', 'light']) {
    for (const [size, cfg] of Object.entries(SIZES)) {
      const ctx = await browser.newContext({ viewport: cfg.viewport, deviceScaleFactor: cfg.dpr, isMobile: size === 'phone', hasTouch: size === 'phone' })
      const page = await ctx.newPage()
      // the theme the page boots in, and "3D already played" so reduced-motion settings of the machine cannot hold the scene back
      await page.addInitScript((t) => {
        try {
          localStorage.setItem('tk-theme', t)
          localStorage.removeItem('tk-view-2d')
          sessionStorage.setItem('tk-3d-played', '1')
        } catch { /* storage blocked: the defaults are the same */ }
      }, theme)
      await page.goto(`${BASE}/`)
      // the engine starts on the first scroll: nudge the page, wait for the live scene, then go back to the opening camera
      await page.evaluate(() => window.scrollTo(0, 60))
      await page.locator('.stage[data-three="on"]').waitFor({ timeout: 60000 })
      await page.evaluate(() => window.scrollTo(0, 0))
      await page.waitForTimeout(3000) // the camera and the parts settle
      // keep only the canvas, on a transparent page: the poster sits on the page's own colour in both themes
      await page.addStyleTag({
        content: `html,body,.stage-wrap,.stage{background:transparent!important} body::before{display:none!important} body *{visibility:hidden!important}
          .stage .overlay,.play3d,.part-card,.tap-ring{display:none!important}
          .stage-gl canvas{visibility:visible!important;-webkit-mask-image:none!important;mask-image:none!important;opacity:1!important;filter:none!important}`,
      })
      const png = path.join(tmp, `${theme}-${size}.png`)
      await page.locator('.stage-gl canvas').first().screenshot({ path: png, omitBackground: true })
      const file = path.join(out, `landing-${theme}-${size}.webp`)
      // Pillow writes the WebP (alpha kept; near-transparent noise zeroed so the file compresses well). -I: no user site-packages or cwd imports.
      execFileSync('python3', ['-I', '-c', `
import sys
from PIL import Image
i = Image.open(sys.argv[1]).convert('RGBA')
r, g, b, a = i.split()
i = Image.merge('RGBA', (r, g, b, a.point(lambda v: 0 if v < 10 else v)))
i.thumbnail((int(sys.argv[3]), int(sys.argv[4])))
i.save(sys.argv[2], 'WEBP', quality=40, method=6, alpha_quality=60)
`, png, file, String(cfg.max[0]), String(cfg.max[1])])
      console.log(`made ${path.relative(process.cwd(), file)} (${(fs.statSync(file).size / 1024).toFixed(0)} KB)`)
      await ctx.close()
    }
  }
} finally {
  fs.rmSync(tmp, { recursive: true, force: true })
  await browser.close()
}
