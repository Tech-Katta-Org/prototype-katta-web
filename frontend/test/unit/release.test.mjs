// release: when a failed chunk reloads the page by itself, and when it must not
import test from 'node:test'
import assert from 'node:assert/strict'
import { CHUNK_AFTER_MS, chunkOf, createReleaseGuard, entryOf, FLUSH_LIMIT_MS, LOOK_AFTER_MS, RELOAD_GAP_MS, RELOAD_KEY } from '../../src/release.js'
import { createSaver } from '../../src/autosave.js'

// the HTML as Vite writes it, with the theme script first, which must not be taken for the entry
const html = (name) => `<script id="boot-theme">1</script><script type="module" crossorigin src="/p/renovate/assets/index-${name}.js"></script>`

const ORIGIN = 'https://prototype.katta.cc'
const failed = new TypeError(`Failed to fetch dynamically imported module: ${ORIGIN}/p/renovate/assets/Account-x.js`)
const HTML = { status: 200, type: 'text/html; charset=utf-8' }
const JS = { status: 200, type: 'text/javascript' }

// a guard on fakes: `pages` are the answers of successive looks (the last repeats; an Error rejects); waits are instant unless `hang` is set
const make = ({ pages = ['new'], online = true, at = null, hang = false, save, chunks = [] } = {}) => {
  const seen = { chunkLooks: 0, looks: 0, reloads: 0, waits: [] }
  const store = new Map(at === null ? [] : [[RELOAD_KEY, String(at)]])
  const guard = createReleaseGuard({
    running: () => '/p/renovate/assets/index-old.js',
    fetchHtml: async () => {
      const page = pages[Math.min(seen.looks++, pages.length - 1)]
      if (page instanceof Error) throw page
      return page && html(page)
    },
    online: () => online,
    origin: () => ORIGIN,
    // successive answers for the failed chunk, the last repeating
    fetchChunk: async () => {
      const answer = chunks[Math.min(seen.chunkLooks++, chunks.length - 1)]
      if (answer instanceof Error) throw answer
      return answer
    },
    storage: () => ({ getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) }),
    reload: () => (seen.reloads += 1),
    // the flush limit must lose the race against a save that works, so it is the one wait that takes real time
    wait: (ms) => (seen.waits.push(ms), ms === FLUSH_LIMIT_MS ? new Promise((r) => setTimeout(r, hang ? 0 : 20)) : Promise.resolve()),
    now: () => 1_000_000,
  })
  if (save) guard.onBeforeReload(save)
  return { guard, seen }
}

test('the entry is the module script, and HTML without one has none', () => {
  assert.equal(entryOf(html('abc')), '/p/renovate/assets/index-abc.js')
  assert.equal(entryOf('<html>a captive portal</html>'), null)
})

test('a new release reloads once, after saving, and the error page stays held', async () => {
  let saves = 0
  const { guard, seen } = make({ save: () => ((saves += 1), { unsaved: false }) })
  const first = guard.chunkFailed()
  assert.equal(guard.chunkFailed(), first)
  assert.equal(await first, 'reload')
  assert.equal(seen.reloads, 1)
  assert.equal(saves, 2)
  assert.equal(guard.checking(), true)
})

test('the same release looks a few times, then lets the error page show', async () => {
  const { guard, seen } = make({ pages: ['old'] })
  let told = 0
  guard.subscribe(() => (told += 1))
  assert.equal(await guard.chunkFailed(), 'stay')
  assert.equal(seen.looks, LOOK_AFTER_MS.length)
  assert.equal(seen.reloads, 0)
  assert.equal(told, 1)
  assert.equal(guard.checking(), false)
})

test('a release that is still spreading is found on a later look', async () => {
  const { guard, seen } = make({ pages: ['old', 'old', 'new'] })
  assert.equal(await guard.chunkFailed(), 'reload')
  assert.equal(seen.looks, 3)
})

test('offline, a network fault or a page without an entry never reloads', async () => {
  const off = make({ online: false })
  assert.equal(await off.guard.chunkFailed(), 'stay')
  assert.equal(off.seen.looks, 0)
  for (const page of [new Error('no network'), '']) {
    const { guard, seen } = make({ pages: [page] })
    assert.equal(await guard.chunkFailed(), 'stay')
    assert.equal(seen.looks, 1)
  }
})

test('a reload done within the last minute is not repeated; an older one does not count', async () => {
  assert.equal(await make({ at: 1_000_000 - RELOAD_GAP_MS + 1 }).guard.chunkFailed(), 'stay')
  assert.equal(await make({ at: 1_000_000 - RELOAD_GAP_MS }).guard.chunkFailed(), 'reload')
})

test('a save that is refused, throws or hangs stops the reload', async () => {
  const saves = [
    { save: () => ({ unsaved: true }) },
    { save: () => Promise.reject(new Error('x')) },
    { save: () => new Promise(() => {}), hang: true },
  ]
  for (const options of saves) {
    const { guard, seen } = make(options)
    assert.equal(await guard.chunkFailed(), 'stay')
    assert.equal(seen.reloads, 0)
  }
})

test('a save that failed when the chunk failed still counts after its page is gone', async () => {
  const { guard } = make()
  const off = guard.onBeforeReload(() => (off(), { unsaved: true }))
  assert.equal(await guard.chunkFailed(), 'stay')
})

// the reload's flush and the left page's flush run together; the second must not report "unsaved" while the first one's request is out
test('two flushes at once both wait for the one request', async () => {
  let done
  const saver = createSaver({
    halves: { answer: { serialize: (v) => v, send: () => new Promise((r) => (done = () => r({ value: 'b', version: 1 }))), body: (v) => v } },
    setTimer: () => 0,
    clearTimer: () => {},
  })
  saver.init('answer', { value: 'a', version: 0 })
  saver.edit('answer', 'b')
  const both = Promise.all([saver.flush(), saver.flush()])
  await new Promise((r) => setTimeout(r, 0))
  done()
  assert.deepEqual(await both, [{ unsaved: false }, { unsaved: false }])
})

test('the chunk URL is read from Chrome and Firefox messages, same origin only', () => {
  const url = `${ORIGIN}/p/renovate/assets/Account-x.js`
  assert.equal(chunkOf(failed, ORIGIN), url)
  assert.equal(chunkOf(new TypeError(`error loading dynamically imported module: ${url}`), ORIGIN), url)
  assert.equal(chunkOf(new TypeError('Importing a module script failed.'), ORIGIN), null)
  assert.equal(chunkOf(new TypeError('Failed to fetch dynamically imported module: https://elsewhere.test/a.js'), ORIGIN), null)
})

test('a chunk that has not reached the edge is waited for, then the page reloads', async () => {
  const { guard, seen } = make({ pages: ['old'], chunks: [HTML, HTML, HTML, HTML, HTML, JS] })
  assert.equal(await guard.chunkFailed(failed), 'reload')
  assert.equal(seen.chunkLooks, 6)
})

test('a chunk that stays HTML is looked at for about 20 seconds, then the error page shows', async () => {
  const { guard, seen } = make({ pages: ['old'], chunks: [HTML] })
  assert.equal(await guard.chunkFailed(failed), 'stay')
  assert.equal(seen.chunkLooks, CHUNK_AFTER_MS.length)
  assert.equal(seen.waits.reduce((a, b) => a + (b === FLUSH_LIMIT_MS ? 0 : b), 0), 20000)
})

test('a chunk that is a script at the first look reloads once, and not again within the minute', async () => {
  const { guard, seen } = make({ pages: ['old'], chunks: [JS] })
  assert.equal(await guard.chunkFailed(failed), 'reload')
  assert.equal(seen.chunkLooks, 1)
  assert.equal(await make({ pages: ['old'], chunks: [JS], at: 999_999 }).guard.chunkFailed(failed), 'stay')
})

test('a network fault or a 5xx for the chunk does not reload', async () => {
  for (const answer of [new Error('no network'), { status: 503, type: 'text/html' }]) {
    const { guard, seen } = make({ pages: ['old'], chunks: [answer] })
    assert.equal(await guard.chunkFailed(failed), 'stay')
    assert.equal(seen.chunkLooks, 1)
  }
})
