// The inline rescue of index.html (script id="boot-rescue"): it runs before any bundle, so its real text is run here against small fakes.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'

// why the file, not a copy: the test must fail when the shipped text changes behaviour
const html = readFileSync(new URL('../../index.html', import.meta.url), 'utf8')
const script = /<script id="boot-rescue">([\s\S]*?)<\/script>/.exec(html)[1]

// the two entry tags the script listens for, as the DOM would hand them over
const ENTRY = { tagName: 'SCRIPT', type: 'module', src: '/a/index.js' }
const SHEET = { tagName: 'LINK', rel: 'stylesheet', href: '/a/index.css' }

// a stylesheet tag in a fake <head>, so a swap can be seen
const sheetIn = (head, more = {}) => {
  const tag = { ...SHEET, crossOrigin: '', ...more, parentNode: null, remove() { head.splice(head.indexOf(this), 1) } }
  tag.parentNode = { insertBefore: (link, old) => { link.parentNode = tag.parentNode; link.remove = tag.remove; head.splice(head.indexOf(old), 0, link) } }
  head.push(tag)
  return tag
}

// why: a fake page with a clock the test drives, so 90 seconds take no time; `answer(url, now)` is the host
const page = ({ answer = () => 'text/javascript', online = true, store = new Map(), storage = true, body = 0, abort = AbortController, onFetch } = {}) => {
  const seen = { fetched: [], reloads: 0 }
  let now = 1e6
  const listeners = {}
  let timers = []
  let ids = 0
  // timers ordered by their time, as a browser runs them
  const later = (fn, ms) => { timers.push({ fn, at: now + ms, id: ++ids }); timers.sort((a, b) => a.at - b.at || a.id - b.id); return ids }
  // just enough of an element for the script: children and text
  const element = () => ({
    children: [],
    text: '',
    set textContent(v) { this.text = v; this.children = [] },
    get textContent() { return this.text + this.children.map((c) => c.textContent).join('') },
    get firstElementChild() { return this.children[0] ?? null },
    appendChild(c) { this.children.push(c) },
    setAttribute(k, v) { this[k] = v },
  })
  const root = element()
  const navigator = { onLine: online }
  vm.runInNewContext(script, {
    document: {
      getElementById: () => root,
      createElement: (tag) => Object.assign(element(), { tagName: tag.toUpperCase() }),
      addEventListener: (type, fn, capture) => { assert.equal(capture, true); listeners[type] = fn },
    },
    setTimeout: (fn, ms) => later(fn, ms),
    clearTimeout: (id) => { timers = timers.filter((t) => t.id !== id) },
    Date: { now: () => now },
    AbortController: abort,
    navigator,
    location: { reload: () => { seen.reloads += 1 } },
    sessionStorage: {
      getItem: (k) => { if (!storage) throw new Error('blocked'); return store.get(k) ?? null },
      setItem: (k, v) => store.set(k, v),
    },
    // 'hang' is a host that sends no headers until aborted; `body` is how long the file takes after them
    fetch: async (url, opts) => {
      assert.equal(opts.cache, 'reload')
      seen.fetched.push(url)
      onFetch?.(root)
      const type = answer(url, now - 1e6)
      if (type === 'hang') return new Promise((ok, no) => opts.signal.addEventListener('abort', () => no(new Error('aborted'))))
      return { ok: true, headers: { get: () => type }, text: () => new Promise((ok) => (body ? later(ok, body) : ok(''))) }
    },
  })
  return {
    seen,
    root,
    navigator,
    fail: (target) => listeners.error({ type: 'error', target }),
    loaded: (target) => listeners.load({ type: 'load', target }),
    line: () => root.textContent,
    // runs every due timer in order until none is left; a loop that never ends would trip the guard
    async run() {
      await new Promise((r) => setImmediate(r))
      for (let i = 0; timers.length; i++) {
        assert.ok(i < 100, 'the looking never ends')
        const next = timers.shift()
        now = next.at
        next.fn()
        await new Promise((r) => setImmediate(r))
      }
      return now - 1e6
    },
  }
}

// why: a healthy load must cost nothing, and errors of other things (images, window errors, a drawn app) are not ours
test('healthy load and unrelated errors: no line, no request, no reload', async () => {
  const p = page()
  p.fail({ tagName: 'IMG', src: '/x.png' })
  p.fail({ tagName: 'SCRIPT', type: '', src: '/analytics.js' })
  p.fail({})
  p.loaded(ENTRY)
  p.loaded({ ...SHEET, sheet: { cssRules: [1] } })
  p.root.appendChild({ textContent: 'app' })
  p.fail(SHEET)
  await p.run()
  assert.deepEqual([p.line(), p.seen.fetched.length, p.seen.reloads], ['app', 0, 0])
})

// why: the case this exists for
test('the file arrives later: one line, then one reload', async () => {
  const p = page({ answer: (url, at) => (at < 12000 ? 'text/html' : 'text/javascript') })
  p.fail(ENTRY)
  assert.equal(p.line(), 'A new version is arriving. One moment...')
  assert.equal(p.root.firstElementChild.role, 'alert')
  const took = await p.run()
  assert.equal(p.seen.reloads, 1)
  assert.equal(took, 13000)
})

// why: script and stylesheet can lag apart; reloading on the first one alone would waste one of the three reloads
test('waits for every failed file', async () => {
  const p = page({ answer: (url, at) => (url.endsWith('.js') ? 'text/javascript' : at < 8000 ? 'text/html' : 'text/css') })
  p.fail(ENTRY)
  p.fail(SHEET)
  assert.equal(await p.run(), 8000)
  assert.equal(p.seen.reloads, 1)
})

// why: what Chrome really does with a stylesheet answered with HTML: a load event and an empty sheet, no error
test('an empty stylesheet counts as missing', async () => {
  const p = page({ answer: (url, at) => (at < 6000 ? 'text/html' : 'text/css') })
  p.loaded({ ...SHEET, sheet: { cssRules: [] } })
  assert.equal(p.line(), 'A new version is arriving. One moment...')
  await p.run()
  assert.equal(p.seen.reloads, 1)
})

// why: the end must be a way out for the reader, after about 90 seconds and never a loop
test('never arrives: the final line with a link, after about 90 seconds', async () => {
  const p = page({ answer: () => 'text/html' })
  p.fail(ENTRY)
  const took = await p.run()
  assert.ok(took >= 90000 && took < 100000, `${took}`)
  assert.equal(p.line(), 'The page did not load. Reload the page')
  assert.equal(p.root.firstElementChild.children[0].href, '')
  assert.equal(p.seen.reloads, 0)
})

// why: offline no wait helps
test('offline: the final line at once, no request', async () => {
  const p = page({ online: false })
  p.fail(ENTRY)
  assert.equal(await p.run(), 0)
  assert.equal(p.line(), 'The page did not load. Reload the page')
  assert.equal(p.seen.fetched.length, 0)
})

// why: a release that stays broken must stop reloading, and blocked storage cannot count, so it never reloads
test('reload limit: three a tab in five minutes, none without storage', async () => {
  const store = new Map()
  const reloads = []
  for (let i = 0; i < 5; i++) {
    const p = page({ store })
    p.fail(ENTRY)
    await p.run()
    reloads.push(p.seen.reloads)
  }
  assert.deepEqual(reloads, [1, 1, 1, 0, 0])
  store.set('tk:boot-reload', JSON.stringify([1, 2, 3]))
  for (const [opts, want] of [[{ store }, 1], [{ storage: false }, 0]]) {
    const p = page(opts)
    p.fail(ENTRY)
    await p.run()
    assert.equal(p.seen.reloads, want)
  }
})

// why: a reader may be typing on the unstyled page: never a reload there, the styles arrive by themselves
test('a running app is never reloaded: the stylesheet tag is swapped when it answers CSS', async () => {
  const head = []
  const p = page({ answer: (url, at) => (at < 8000 ? 'text/html' : 'text/css') })
  const old = sheetIn(head)
  p.fail(old)
  p.root.children = [{ textContent: 'app' }]
  await p.run()
  assert.equal(p.seen.reloads, 0)
  assert.equal(head.length, 1)
  assert.notEqual(head[0], old)
  assert.deepEqual([head[0].rel, head[0].href, head[0].rescue, p.line()], ['stylesheet', SHEET.href, true, 'app'])
})

// why: the app can start while the file is being fetched; that last moment counts too
test('an app that starts during the look is not reloaded', async () => {
  const head = []
  const p = page({ answer: () => 'text/css', onFetch: (root) => { root.children = [{ textContent: 'app' }] } })
  p.fail(sheetIn(head))
  await p.run()
  assert.equal(p.seen.reloads, 0)
  assert.equal(head[0].rescue, true)
})

// why: the fresh tag can still meet an old edge; it is looked at again, and the 90 seconds still end it
test('a fresh stylesheet that comes empty is tried again, never for ever', async () => {
  const head = []
  const p = page({ answer: () => 'text/css' })
  p.fail(sheetIn(head))
  p.root.children = [{ textContent: 'app' }]
  let rounds = 0
  for (let took = 0; rounds < 50; rounds++) {
    took = await p.run()
    if (took >= 90000) break
    p.loaded(Object.assign(head[0], { sheet: { cssRules: [] } }))
  }
  await p.run()
  assert.ok(rounds > 5 && rounds < 40, `${rounds}`)
  assert.equal(p.seen.reloads, 0)
})

// why: Safari before 16 has no AbortSignal.timeout, and anything else missing must not leave "One moment..." for ever
test('a browser that throws while looking still reaches the final line', async () => {
  const p = page({ abort: null })
  p.fail(ENTRY)
  await p.run()
  assert.equal(p.line(), 'The page did not load. Reload the page')
  assert.doesNotMatch(script, /AbortSignal/)
})

// why: the time limit is for a dead connection, not for a slow one: a long download is neither restarted nor called failed
test('a slow body is waited for; missing headers are given up on', async () => {
  const slow = page({ body: 200000 })
  slow.fail(ENTRY)
  assert.equal(await slow.run(), 203000)
  assert.deepEqual([slow.seen.fetched.length, slow.seen.reloads, slow.line()], [1, 1, 'A new version is arriving. One moment...'])
  const dead = page({ answer: () => 'hang' })
  dead.fail(ENTRY)
  await dead.run()
  assert.equal(dead.line(), 'The page did not load. Reload the page')
  assert.ok(dead.seen.fetched.length > 3)
})

// why: a failed preload hint alone must not reload an app that then started fine
test('a drawn app is left alone when only a preload failed', async () => {
  const p = page()
  p.fail({ tagName: 'LINK', rel: 'modulepreload', href: '/a/dep.js' })
  p.root.children = [{ textContent: 'app' }]
  await p.run()
  assert.deepEqual([p.line(), p.seen.fetched.length, p.seen.reloads], ['app', 0, 0])
})
