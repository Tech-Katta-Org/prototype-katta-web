// perf-landing: measures how smooth the landing page scrolls, in the same conditions before and after a change (owner feedback of 2026-12-18:
// "animations not smooth, glitches near What's inside, scrolling not smooth"). Run against a built, served site:
//   npm run build && npx vite preview --port 4173 &   then   node dev/perf-landing.mjs [desktop|phone] [cpu=1|4] [label]
// It scrolls top to bottom at a fixed speed with the page's own rAF (the worst case for the main thread: nothing is scrolled by the compositor alone),
// and reports: average fps while scrolling, the worst frame, frames over 33 ms, long tasks over 50 ms, layout shift (CLS), and Chrome's own counters
// (style recalculations, layouts, script time) per scrolled screen. swiftshader draws the 3D in software, so absolute fps is lower than on a real GPU;
// only same-machine before/after numbers are comparable.
import { createRequire } from 'node:module'
import { routeStub } from './stub-api.mjs'

const require = createRequire(import.meta.url)
const { chromium, devices } = require('playwright')
const BASE = process.env.BASE || 'http://localhost:4173'
const [kind = 'desktop', cpuArg = '1', label = ''] = process.argv.slice(2)
const cpu = Number(String(cpuArg).replace('cpu=', '')) || 1
const SCROLL_SECONDS = Number(process.env.SECONDS || 14)

// BROWSER_ARGS / CHANNEL: try other GPU settings (software GL is the default; the numbers are only comparable run to run on one setup)
const browser = await chromium.launch({ headless: !process.env.HEADED, channel: process.env.CHANNEL || undefined, args: (process.env.BROWSER_ARGS ? process.env.BROWSER_ARGS.split(' ') : ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-gpu-rasterization']) })
const ctxOpts = kind === 'phone' ? { ...devices['iPhone 13'] } : { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 }
const ctx = await browser.newContext(ctxOpts)
const page = await ctx.newPage()
await routeStub(page)
// observers must exist before the page's own scripts run, so layout shifts and long tasks from the very first paint are seen
await page.addInitScript(() => {
  window.__perf = { cls: 0, long: [], shifts: [] }
  try {
    new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) { window.__perf.cls += e.value; window.__perf.shifts.push([Math.round(e.startTime), +e.value.toFixed(4), (e.sources || []).map((s) => (s.node && (s.node.className || s.node.nodeName)) + '').slice(0, 2)]) } }).observe({ type: 'layout-shift', buffered: true })
    new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__perf.long.push([Math.round(e.startTime), Math.round(e.duration)]) }).observe({ type: 'longtask', buffered: true })
  } catch { /* observers unsupported */ }
  try { sessionStorage.setItem('tk-3d-played', '1') } catch { /* blocked */ }
})
// experiments: start at a given 3D quality level (0 full .. 3 lowest) or in the flat view, to see how much of the cost is the 3D
if (process.env.Q) await page.addInitScript((q) => { try { q === '2d' ? localStorage.setItem('tk-view-2d', '1') : localStorage.setItem('tk-r3d-q', `${q}@${Date.now()}`) } catch { /* blocked */ } }, process.env.Q)
const cdp = await ctx.newCDPSession(page)
await cdp.send('Performance.enable')
await page.goto(BASE + '/')
if (process.env.EXTRA_CSS) await page.addStyleTag({ content: process.env.EXTRA_CSS }) // experiments: try a style change without rebuilding
await page.locator('.stage').waitFor()
// the engine starts on the first scroll or after 4 s; wait for it so the numbers are for the 3D page, then let the opening settle
await page.mouse.move(5, 5)
await page.evaluate(() => window.scrollTo(0, 60))
await page.locator('.stage[data-three="on"]').waitFor({ timeout: 60000 }).catch(() => console.log('3D did not start (flat view)'))
await page.waitForTimeout(3000)
await page.evaluate(() => window.scrollTo(0, 0))
await page.waitForTimeout(1500)
if (cpu > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: cpu })

const metrics = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((m) => [m.name, m.value]))
if (process.env.PROFILE) { await cdp.send('Profiler.enable'); await cdp.send('Profiler.start') }
const m0 = await metrics()
const t0 = Date.now()
const res = await page.evaluate((secs) => new Promise((resolve) => {
  const total = document.documentElement.scrollHeight - innerHeight
  const frames = []
  const longStart = window.__perf.long.length
  const clsStart = window.__perf.cls
  let last = performance.now()
  const start = last
  const tick = (now) => {
    frames.push(now - last)
    last = now
    const p = Math.min(1, (now - start) / (secs * 1000))
    window.scrollTo(0, Math.round(total * p))
    if (p < 1) requestAnimationFrame(tick)
    else resolve({ frames, total, long: window.__perf.long.slice(longStart), cls: window.__perf.cls - clsStart, shifts: window.__perf.shifts, dpr: devicePixelRatio, vh: innerHeight })
  }
  requestAnimationFrame(tick)
}), SCROLL_SECONDS)
const m1 = await metrics()
if (process.env.PROFILE) {
  const { profile } = await cdp.send('Profiler.stop')
  const self = new Map()
  const byId = new Map(profile.nodes.map((n) => [n.id, n]))
  const dt = profile.timeDeltas
  profile.samples.forEach((id, i) => { const n = byId.get(id); const k = `${n.callFrame.functionName || '(anon)'} ${n.callFrame.url.split('/').pop()}:${n.callFrame.lineNumber}`; self.set(k, (self.get(k) || 0) + (dt[i] || 0)) })
  const total = [...self.values()].reduce((a, b) => a + b, 0)
  console.log('PROFILE top self time (ms of ' + Math.round(total / 1000) + ')')
  for (const [k, v] of [...self.entries()].sort((a, b) => b[1] - a[1]).slice(0, 18)) console.log((v / 1000).toFixed(0).padStart(6), k)
}
const wall = (Date.now() - t0) / 1000
const f = res.frames.slice(1)
const sorted = [...f].sort((a, b) => a - b)
const avgMs = f.reduce((a, b) => a + b, 0) / f.length
const pct = (q) => sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * q))]
const screens = res.total / res.vh
const d = (k) => (m1[k] - m0[k])
const out = {
  label: label || `${kind} cpu${cpu}`,
  fps: +(1000 / avgMs).toFixed(1),
  p95ms: +pct(0.95).toFixed(1),
  worstMs: +sorted[sorted.length - 1].toFixed(1),
  framesOver33: f.filter((x) => x > 33.4).length,
  framesOver50: f.filter((x) => x > 50).length,
  frames: f.length,
  longTasksOver50: res.long.length,
  longTaskMs: res.long.reduce((a, [, ms]) => a + ms, 0),
  cls: +res.cls.toFixed(4),
  mainThreadMsPerFrame: +((d('TaskDuration') * 1000) / f.length).toFixed(1),
  perScreen: { styleRecalcs: +(d('RecalcStyleCount') / screens).toFixed(1), layouts: +(d('LayoutCount') / screens).toFixed(1), scriptMs: +((d('ScriptDuration') * 1000) / screens).toFixed(1), layoutMs: +((d('LayoutDuration') * 1000) / screens).toFixed(1), styleMs: +((d('RecalcStyleDuration') * 1000) / screens).toFixed(1) },
  scrollSeconds: +wall.toFixed(1),
  pageScreens: +screens.toFixed(1),
}
console.log(JSON.stringify(out))
if (process.env.VERBOSE) console.log(JSON.stringify({ longTasks: res.long, shifts: res.shifts }))
await browser.close()
