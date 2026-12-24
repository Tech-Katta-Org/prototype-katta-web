// release: when a failed chunk reloads the page by itself, and when it must not
import test from 'node:test'
import assert from 'node:assert/strict'
import { CHUNK_AFTER_MS, chunkOf, createReleaseGuard, entryOf, FLUSH_LIMIT_MS, LOOK_AFTER_MS, RELOAD_GAP_MS, RELOAD_KEY, watchReleases } from '../../src/release.js'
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
  // a failure that reaches the error page: noted by the event, then handed over by the boundary
  const fail = (error = new TypeError('Failed to fetch dynamically imported module'), shown) => (guard.noted(error), guard.chunkFailed(error, shown))
  return { guard, seen, fail }
}

test('the entry is the module script, and HTML without one has none', () => {
  assert.equal(entryOf(html('abc')), '/p/renovate/assets/index-abc.js')
  assert.equal(entryOf('<html>a captive portal</html>'), null)
})

test('a new release reloads once, after saving, and the error page stays held', async () => {
  let saves = 0
  const { guard, seen, fail } = make({ save: () => ((saves += 1), { unsaved: false }) })
  const error = new TypeError('Failed to fetch dynamically imported module')
  const first = fail(error)
  assert.equal(guard.chunkFailed(error), first)
  assert.equal(await first, 'reload')
  assert.equal(seen.reloads, 1)
  assert.equal(saves, 2)
  assert.equal(guard.checking(), true)
})

test('the same release looks a few times, then lets the error page show', async () => {
  const { guard, seen, fail } = make({ pages: ['old'] })
  let told = 0
  guard.subscribe(() => (told += 1))
  assert.equal(await fail(), 'stay')
  assert.equal(seen.looks, LOOK_AFTER_MS.length)
  assert.equal(seen.reloads, 0)
  assert.equal(told, 1)
  assert.equal(guard.checking(), false)
})

test('a release that is still spreading is found on a later look', async () => {
  const { guard, seen, fail } = make({ pages: ['old', 'old', 'new'] })
  assert.equal(await fail(), 'reload')
  assert.equal(seen.looks, 3)
})

test('offline, a network fault or a page without an entry never reloads', async () => {
  const off = make({ online: false })
  assert.equal(await off.fail(), 'stay')
  assert.equal(off.seen.looks, 0)
  for (const page of [new Error('no network'), '']) {
    const { guard, seen, fail } = make({ pages: [page] })
    assert.equal(await fail(), 'stay')
    assert.equal(seen.looks, 1)
  }
})

test('a reload done within the last minute is not repeated; an older one does not count', async () => {
  assert.equal(await make({ at: 1_000_000 - RELOAD_GAP_MS + 1 }).fail(), 'stay')
  assert.equal(await make({ at: 1_000_000 - RELOAD_GAP_MS }).fail(), 'reload')
})

test('a save that is refused, throws or hangs stops the reload', async () => {
  const saves = [
    { save: () => ({ unsaved: true }) },
    { save: () => Promise.reject(new Error('x')) },
    { save: () => new Promise(() => {}), hang: true },
  ]
  for (const options of saves) {
    const { guard, seen, fail } = make(options)
    assert.equal(await fail(), 'stay')
    assert.equal(seen.reloads, 0)
  }
})

test('a save that failed when the chunk failed still counts after its page is gone', async () => {
  const { guard, fail } = make()
  const off = guard.onBeforeReload(() => (off(), { unsaved: true }))
  assert.equal(await fail(), 'stay')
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
  const { guard, seen, fail } = make({ pages: ['old'], chunks: [HTML, HTML, HTML, HTML, HTML, JS] })
  assert.equal(await fail(failed), 'reload')
  assert.equal(seen.chunkLooks, 6)
})

test('a chunk that stays HTML is looked at for about 20 seconds, then the error page shows', async () => {
  const { guard, seen, fail } = make({ pages: ['old'], chunks: [HTML] })
  assert.equal(await fail(failed), 'stay')
  assert.equal(seen.chunkLooks, CHUNK_AFTER_MS.length)
  assert.equal(seen.waits.reduce((a, b) => a + (b === FLUSH_LIMIT_MS ? 0 : b), 0), 20000)
})

test('a chunk that is a script at the first look reloads once, and not again within the minute', async () => {
  const { guard, seen, fail } = make({ pages: ['old'], chunks: [JS] })
  assert.equal(await fail(failed), 'reload')
  assert.equal(seen.chunkLooks, 1)
  assert.equal(await make({ pages: ['old'], chunks: [JS], at: 999_999 }).fail(failed), 'stay')
})

test('a network fault or a 5xx for the chunk does not reload', async () => {
  for (const answer of [new Error('no network'), { status: 503, type: 'text/html' }]) {
    const { guard, seen, fail } = make({ pages: ['old'], chunks: [answer] })
    assert.equal(await fail(failed), 'stay')
    assert.equal(seen.chunkLooks, 1)
  }
})

// Monaco's fallback and the hover prefetch catch their own failure: the event fires, no error page does
test('a handled failure (Monaco fallback, prefetch) saves but never looks or reloads', async () => {
  let saves = 0
  const { guard, seen } = make({ save: () => ((saves += 1), { unsaved: false }) })
  const target = new EventTarget()
  watchReleases(target, guard)
  for (const name of ['MonacoEditor', 'ProblemPage']) {
    const event = new Event('vite:preloadError', { cancelable: true })
    event.payload = new TypeError(`Failed to fetch dynamically imported module: ${ORIGIN}/${name}.js`)
    target.dispatchEvent(event)
    assert.equal(event.defaultPrevented, false)
  }
  await new Promise((r) => setTimeout(r, 30))
  assert.deepEqual([saves, seen.looks, seen.reloads, guard.checking()], [2, 0, 0, false])
})

test('an error that was no import does nothing at the boundary', async () => {
  const { guard, seen } = make()
  assert.equal(await guard.chunkFailed(new TypeError('x is not a function')), 'stay')
  assert.equal(seen.looks, 0)
})

test('no reload once the error page is gone', async () => {
  const { seen, fail } = make()
  assert.equal(await fail(undefined, () => false), 'stay')
  assert.equal(seen.reloads, 0)
})

test('newRelease answers without reloading', async () => {
  for (const [options, expected] of [[{}, true], [{ pages: ['old'] }, false], [{ online: false }, false]]) {
    const { guard, seen } = make(options)
    assert.equal(await guard.newRelease(), expected)
    assert.equal(seen.reloads, 0)
  }
})
