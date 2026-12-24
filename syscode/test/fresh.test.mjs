// Why: a release while a page is open must reload it once, and nothing else may ever reload it
import test from 'node:test'
import assert from 'node:assert/strict'
import { TRIED, checkRelease, entryOf, releaseCheck, watchReleases } from '../src/fresh.js'

const page = (entry) => `<script>set()</script><script type="module" crossorigin src="${entry}"></script>`

// Why fakes: each way it can fail is one line
const env = ({ answer = page('/new.js'), ok = true, running = '/old.js', kept = {}, ...over } = {}) => {
  const seen = { reloads: 0, gets: [] }
  return {
    seen,
    kept,
    get: async (url, options) => {
      seen.gets.push([url, options.cache])
      return { ok, text: async () => answer }
    },
    running: () => running,
    storage: () => ({ getItem: (k) => kept[k] ?? null, setItem: (k, v) => (kept[k] = v) }),
    reload: () => seen.reloads++,
    ...over,
  }
}

test('the entry script is read from the page', () => {
  assert.equal(entryOf(page('/p/syscode/assets/index-a.js')), '/p/syscode/assets/index-a.js')
  assert.equal(entryOf('<script src="/x.js" type="module"></script>'), '/x.js')
  assert.equal(entryOf('<p>not a page</p>'), null)
})

test('another entry script reloads once, and the same target never again', async () => {
  const first = env()
  assert.equal(await checkRelease(first), true)
  assert.deepEqual(first.seen, { reloads: 1, gets: [['/p/syscode/', 'no-store']] })
  assert.equal(first.kept[TRIED], '/new.js')
  const again = env({ kept: first.kept })
  assert.equal(await checkRelease(again), false)
  assert.equal(again.seen.reloads, 0)
})

test('the same release, or anything failing, leaves the page as it is', async () => {
  const fail = () => {
    throw new Error('no')
  }
  for (const over of [{ answer: page('/old.js') }, { answer: 'Bad gateway' }, { ok: false }, { running: null }, { get: fail }, { storage: fail }, { storage: () => ({ getItem: () => null, setItem: fail }) }]) {
    const fake = env(over)
    assert.equal(await checkRelease(fake), false)
    assert.equal(fake.seen.reloads, 0)
  }
})

test('several failed files at once make one check, held until the reload', async () => {
  const target = new EventTarget()
  const fake = env()
  watchReleases(target, fake)
  assert.equal(releaseCheck(), null)
  for (let i = 0; i < 3; i++) target.dispatchEvent(new Event('vite:preloadError'))
  assert.equal(await releaseCheck(), true)
  assert.equal(fake.seen.gets.length, 1)
  assert.equal(fake.seen.reloads, 1)
  assert.ok(releaseCheck())
})
