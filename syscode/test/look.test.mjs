import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'
import { fakeStorage, useStorage } from './fake-storage.mjs'

const systemListeners = new Set()
let systemDark = false
// Why: the module needs a system setting that the test can flip
globalThis.matchMedia = () => ({
  get matches() { return systemDark },
  addEventListener: (_, listener) => systemListeners.add(listener),
  removeEventListener: (_, listener) => systemListeners.delete(listener),
})
globalThis.document = { documentElement: { dataset: {} } }

// Why: each case needs a visit with no earlier pick in memory
const freshLook = (name) => import(`../src/look.js?${name}`)
// Why: what the browser does when the system setting changes
const flipSystem = (dark) => { systemDark = dark; for (const listener of systemListeners) listener() }

// Why: the system setting rules only until the visitor picks
test('follows the system until a choice is made, then keeps the choice', async () => {
  const storage = fakeStorage({ 'syscode.v1.look': 'purple' })
  useStorage(() => storage)
  systemDark = false
  const look = await freshLook('follow')
  assert.equal(look.currentLook(), 'light')
  const seen = []
  const stop = look.followSystem((value) => seen.push(value))
  flipSystem(true)
  assert.deepEqual(seen, ['dark'])
  assert.equal(look.toggleLook(), 'light')
  assert.equal(storage.data.get('syscode.v1.look'), 'light')
  flipSystem(true)
  assert.deepEqual(seen, ['dark'])
  stop()
  assert.equal(systemListeners.size, 0)
})

// Why: with storage blocked the button must still work for this visit
test('a choice holds when storage refuses it', async () => {
  useStorage(() => { throw new Error('blocked') })
  systemDark = false
  document.documentElement.dataset.look = 'light'
  const look = await freshLook('blocked')
  assert.equal(look.toggleLook(), 'dark')
  assert.equal(look.currentLook(), 'dark')
})

// Why: the inline script repeats the rule before the first paint, and the two must not drift apart
test('index.html picks the same look before first paint', () => {
  const script = readFileSync(new URL('../index.html', import.meta.url), 'utf8').match(/<script>([\s\S]*?)<\/script>/)[1]
  for (const [stored, dark, expected] of [[null, false, 'light'], [null, true, 'dark'], ['light', true, 'light'], ['dark', false, 'dark'], ['junk', true, 'dark'], ['blocked', true, 'dark']]) {
    const context = {
      document: { documentElement: { dataset: {} } },
      matchMedia: () => ({ matches: dark }),
      localStorage: { getItem: (key) => { if (stored === 'blocked') throw new Error(); return key === 'syscode.v1.look' ? stored : null } },
    }
    vm.runInNewContext(script, context)
    assert.equal(context.document.documentElement.dataset.look, expected, `${stored} ${dark}`)
  }
})
