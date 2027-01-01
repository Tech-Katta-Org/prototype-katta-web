// What test users of the site found on the page: a short settings card, old results for a new design, a list that moved under the
// mouse, the wrong file opened, values under comments, a tidy drawing out of view, and words that did not match
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import './alias.mjs'
import './jsx.mjs'

const { fitCard, roomFor, scrollsOn, STACKED } = await import('../src/canvas/room.js')

const read = (path) => readFileSync(new URL(`../src/${path}`, import.meta.url), 'utf8')

// Why a card made by hand: Node has no layout; the numbers are those of a 1440 by 700 window
const card = (inPanel) => {
  const heard = {}
  const el = { style: {}, parentElement: {}, scrollTop: 0, scrollHeight: 900, clientHeight: 300, closest: () => inPanel, getBoundingClientRect: () => ({ top: 132 }), addEventListener: (name, fn) => (heard[name] = fn), removeEventListener: (name) => delete heard[name] }
  const view = { innerWidth: 1440, innerHeight: 700, ResizeObserver: class { constructor(fn) { view.sized = fn } observe() { view.sized() } disconnect() {} }, addEventListener() {}, removeEventListener() {} }
  return { el, view, heard }
}

// Why: the card was 280 px of a 700 px window, and "Kind" took several scrolls
test('the card of a part takes the height down to the foot of the window', () => {
  assert.equal(roomFor(132, 700), 560)
  assert.equal(roomFor(690, 700), 160)
  const { el, view } = card(true)
  fitCard(el, view)
  assert.equal(el.style.maxHeight, '560px')
  // stacked, the page scrolls, so the stylesheet's own limit stays
  view.innerWidth = STACKED
  view.sized()
  assert.equal(el.style.maxHeight, '')
  const lesson = card(null)
  fitCard(lesson.el, lesson.view)
  assert.equal(lesson.el.style.maxHeight, undefined)
  assert.match(read('canvas/canvas.css'), /\.panel\.canvas:has\(\.settings\) \{ overflow: visible \}/)
})

// Why: at the card's end the wheel went on to what is around it, and the drawing moved out of view
test('the wheel over the card scrolls the card alone', () => {
  assert.deepEqual([scrollsOn({ scrollTop: 0, scrollHeight: 900, clientHeight: 300 }, 1), scrollsOn({ scrollTop: 600, scrollHeight: 900, clientHeight: 300 }, 1), scrollsOn({ scrollTop: 0, scrollHeight: 300, clientHeight: 300 }, -1)], [true, false, false])
  const { el, view, heard } = card(true)
  const stop = fitCard(el, view)
  const roll = (deltaY, ctrlKey = false) => {
    let kept = false
    heard.wheel({ deltaY, ctrlKey, preventDefault: () => (kept = true) })
    return kept
  }
  assert.deepEqual([roll(100), roll(-100), roll(-100, true)], [false, true, false])
  el.scrollTop = 600
  assert.equal(roll(100), true)
  stop()
  assert.equal(heard.wheel, undefined)
  assert.match(read('canvas/canvas.css'), /overscroll-behavior: contain/)
})
