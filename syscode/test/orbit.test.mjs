import test from 'node:test'
import assert from 'node:assert/strict'
import { attachOrbit } from '../src/scene/orbit.js'

// Why a stand-in: only the listeners matter here, and they need no page
function setup() {
  const on = {}
  const camera = { az: 0, el: 50, dist: 10 }
  const host = { addEventListener: (name, fn) => (on[name] = fn), removeEventListener() {}, setPointerCapture() {} }
  attachOrbit(host, { getCamera: () => ({ ...camera }), setCamera: (next) => Object.assign(camera, next) })
  const send = (name, x, more) => on[name]({ pointerId: 1, clientX: x, clientY: 0, button: 0, buttons: 1, ...more })
  return { camera, send }
}

test('a drag with the main button turns the drawing', () => {
  const { camera, send } = setup()
  send('pointerdown', 0)
  send('pointermove', 10)
  assert.notEqual(camera.az, 0)
})

// Why: the browser's menu can swallow the release, and the drawing then followed the mouse with no button held
test('a right click, a Ctrl click or a lost release never leaves it turning', () => {
  for (const press of [{ button: 2, buttons: 2 }, { ctrlKey: true }]) {
    const { camera, send } = setup()
    send('pointerdown', 0, press)
    send('pointermove', 10, press)
    assert.equal(camera.az, 0)
  }
  const { camera, send } = setup()
  send('pointerdown', 0)
  send('pointermove', 10, { buttons: 0 })
  send('pointermove', 20)
  assert.equal(camera.az, 0)
})
