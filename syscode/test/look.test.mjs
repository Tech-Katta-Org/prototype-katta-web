import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'
import { fakeStorage, useStorage } from './fake-storage.mjs'

globalThis.document = { documentElement: { dataset: {} } }

const { toggleLook } = await import('../src/look.js')

// Why: the button must work both ways, and the pick must outlive the visit unless storage is blocked
test('the button flips the look and keeps the pick', () => {
  const { dataset } = document.documentElement
  const storage = fakeStorage()
  useStorage(() => storage)
  dataset.look = 'dark'
  assert.equal(toggleLook(), 'light')
  assert.equal(dataset.look, 'light')
  assert.equal(storage.data.get('syscode.v1.look'), 'light')
  useStorage(() => { throw new Error('blocked') })
  assert.equal(toggleLook(), 'dark')
  assert.equal(dataset.look, 'dark')
})

// Why: this script decides the first look, and it must not depend on the system setting or break without storage
test('a first visit is dark, and only a picked light changes that', () => {
  const script = readFileSync(new URL('../index.html', import.meta.url), 'utf8').match(/<script>([\s\S]*?)<\/script>/)[1]
  for (const [stored, expected] of [[null, 'dark'], ['light', 'light'], ['dark', 'dark'], ['junk', 'dark'], ['blocked', 'dark']]) {
    const context = {
      document: { documentElement: { dataset: {} } },
      localStorage: { getItem: (key) => { if (stored === 'blocked') throw new Error(); return key === 'syscode.v1.look' ? stored : null } },
    }
    vm.runInNewContext(script, context)
    assert.equal(context.document.documentElement.dataset.look, expected, stored)
  }
})
