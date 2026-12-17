// world-lazy: when the 3D starts, and that it never starts where the rules say no (FRONTEND.md 3.3, 5.3, 10). The browser is replaced by a small fake,
// so these run under `node --test`: a fake page with no WebGL, a fake storage and a fake media query.
import test from 'node:test'
import assert from 'node:assert/strict'

// why: world-lazy reads window, document and storage only when a world is made, so the fake is installed per test and removed after, which keeps
// the other test files (which have no browser) honest
const install = ({ reduced = false, store = {}, session = {}, webgl = false } = {}) => {
  const mem = (o) => ({ getItem: (k) => (k in o ? o[k] : null), setItem: (k, v) => { o[k] = String(v) }, removeItem: (k) => { delete o[k] } })
  const events = {}
  globalThis.window = {
    localStorage: mem(store),
    sessionStorage: mem(session),
    matchMedia: () => ({ matches: reduced }),
    addEventListener: (n, f) => { (events[n] ||= []).push(f) },
    removeEventListener: () => {},
    scrollY: 0,
    requestIdleCallback: (f) => f(),
  }
  globalThis.document = {
    readyState: 'loading',
    createElement: () => ({ getContext: () => (webgl ? {} : null), setAttribute() {}, addEventListener() {}, removeEventListener() {} }),
  }
  globalThis.IntersectionObserver = undefined
  globalThis.performance ??= { now: () => 0 }
  return () => {
    delete globalThis.window
    delete globalThis.document
    delete globalThis.IntersectionObserver
  }
}
const host = () => ({ replaceChildren() {}, append() {}, addEventListener() {}, removeEventListener() {} })
const modes = []
const make = async (opts) => {
  modes.length = 0
  const { createLazyWorld } = await import('../../src/world/world-lazy.js')
  return createLazyWorld(host(), { ...opts, onMode: (m) => modes.push(m) })
}

// why: 3D is the default (owner, 2026-11-29): a normal visit starts on the poster and waits for the engine
test('a normal visit starts on the poster, in 3D', async () => {
  const off = install()
  try {
    const w = await make({ start: 'idle' })
    assert.deepEqual(modes[0], { status: 'poster', mode: '3d', why: '' })
    w.destroy()
  } finally { off() }
})

// why: the reader's 2D choice (tk-view-2d) must be honoured on the first paint, with the reason ready for the switch
test('a stored 2D choice starts flat and says why', async () => {
  const off = install({ store: { 'tk-view-2d': '1' } })
  try {
    const w = await make({ start: 'idle' })
    assert.deepEqual(modes[0], { status: 'flat', mode: '2d', why: 'view-2d' })
    w.destroy()
  } finally { off() }
})

// why: reduced motion is an accessibility setting: 3D must wait for the reader, and "Try it in 3D" this visit lifts it
test('reduced motion starts flat until the reader has asked for 3D this visit', async () => {
  let off = install({ reduced: true })
  try {
    const w = await make({ start: 'idle' })
    assert.deepEqual(modes[0], { status: 'flat', mode: '2d', why: 'reduced-motion' })
    w.destroy()
  } finally { off() }
  off = install({ reduced: true, session: { 'tk-3d-played': '1' } })
  try {
    const w = await make({ start: 'idle' })
    assert.equal(modes[0].status, 'poster')
    w.destroy()
  } finally { off() }
})

// why: without WebGL the engine must never be loaded; the page gets the flat view and the reason instead of a blank stage
test('a browser without WebGL goes flat with its reason when 3D is asked for', async () => {
  const off = install({ webgl: false })
  try {
    const w = await make({ start: 'idle' })
    await w.play()
    assert.deepEqual(modes.at(-1), { status: 'flat', mode: '2d', why: 'no-webgl' })
    assert.equal(w.ready, false)
    w.destroy()
  } finally { off() }
})

// why: "Try it in 2D" must be remembered under the shared keys, and "Try it in 3D" must clear it, so every scene on the site follows the one choice
test('the switch writes and clears the shared 2D choice', async () => {
  const store = {}
  const off = install({ store, webgl: false })
  try {
    const w = await make({ start: 'idle' })
    w.to2d()
    assert.equal(store['tk-view-2d'], '1')
    assert.equal(modes.at(-1).why, 'view-2d')
    await w.to3d()
    assert.equal('tk-view-2d' in store, false)
    w.destroy()
  } finally { off() }
})

// why: what a page says before the engine exists (system, camera) must be remembered, because the story sets its first shot before 3D loads
test('the camera frame before the engine comes from the kept system', async () => {
  const off = install()
  try {
    const w = await make({ start: 'idle' })
    assert.deepEqual(w.frame(), { t: [0, 0], dist: 30 })
    w.setSystem({ parts: { a: { x: 0, z: 0 }, b: { x: 10, z: 4 } } })
    const f = w.frame()
    assert.deepEqual(f.t, [5, 2])
    assert.equal(f.dist, 10 * 2.2 + 12)
    assert.deepEqual(w.getCamera().t, [0, 0])
    w.destroy()
  } finally { off() }
})
