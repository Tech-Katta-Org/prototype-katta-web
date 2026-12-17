import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'
import { normalisePref, resolveTheme, nextPref, readPref, writePref, THEME_KEY } from '../../src/theme.js'

// why: dark must be the default for every kind of "never chosen", and "system" must follow the device
test('theme resolution: dark by default, system follows the device', () => {
  assert.equal(resolveTheme(undefined, false), 'dark')
  assert.equal(resolveTheme(null, false), 'dark')
  assert.equal(resolveTheme('garbage', false), 'dark')
  assert.equal(resolveTheme('dark', false), 'dark')
  assert.equal(resolveTheme('light', true), 'light')
  assert.equal(resolveTheme('system', true), 'dark')
  assert.equal(resolveTheme('system', false), 'light')
  assert.equal(normalisePref('light'), 'light')
  assert.equal(normalisePref(''), 'dark')
})

// why: one press of the header button must always change what is on screen, also from "system"
test('the header button flips what is shown', () => {
  assert.equal(nextPref('dark', true), 'light')
  assert.equal(nextPref('light', false), 'dark')
  assert.equal(nextPref('system', true), 'light')
  assert.equal(nextPref('system', false), 'dark')
  assert.equal(nextPref(undefined, false), 'light')
})

// why: blocked storage (private modes) throws; the page must still work and the caller must learn the write failed
test('storage failures fall back to dark and report the failed write', () => {
  const broken = { getItem() { throw new Error('blocked') }, setItem() { throw new Error('blocked') } }
  assert.equal(readPref(broken), 'dark')
  assert.equal(writePref(broken, 'light'), false)
  const store = new Map()
  const ok = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) }
  assert.equal(writePref(ok, 'light'), true)
  assert.equal(store.get(THEME_KEY), 'light')
  assert.equal(readPref(ok), 'light')
  assert.equal(writePref(ok, 'bogus'), true)
  assert.equal(store.get(THEME_KEY), 'dark')
})

// why: the inline script in index.html cannot import theme.js (it runs before any bundle), so it repeats the rule; this runs
// the real script against every stored value and device setting and demands the same answer as resolveTheme
test('the no-flash script in index.html agrees with resolveTheme for every input', () => {
  const html = readFileSync(fileURLToPath(new URL('../../index.html', import.meta.url)), 'utf8')
  const script = /<script id="boot-theme">([\s\S]*?)<\/script>/.exec(html)[1]
  for (const stored of [null, 'dark', 'light', 'system', 'garbage', '']) {
    for (const systemDark of [true, false]) {
      let attr = null
      const sandbox = {
        localStorage: { getItem: () => stored },
        matchMedia: () => ({ matches: systemDark }),
        document: { documentElement: { setAttribute: (name, value) => { attr = [name, value] } } },
      }
      vm.runInNewContext(script, sandbox)
      assert.deepEqual(attr, ['data-theme', resolveTheme(stored, systemDark)], `stored=${stored} systemDark=${systemDark}`)
    }
  }
  // and when storage throws
  let attr = null
  vm.runInNewContext(script, {
    localStorage: { getItem() { throw new Error('blocked') } },
    matchMedia: () => ({ matches: false }),
    document: { documentElement: { setAttribute: (n, v) => { attr = v } } },
  })
  assert.equal(attr, 'dark')
})
