// Settings, the timer, My notes and the canvas keyboard mode (FRONTEND.md 8, 12 question 7): all pure rules over injected storage, so they run under plain Node.
import test from 'node:test'
import assert from 'node:assert/strict'
import { DEFAULTS, FONT_SIZES, QUALITIES, SETTINGS_KEY, normaliseSettings, qualityLevel, readSettings, writeSettings } from '../../src/settings.js'
import { elapsedOf, formatElapsed, idleTimer, isRunning, pause, reset, start } from '../../src/problem/timer.js'
import { NOTE_LIMIT, clampNote, hasNote, noteKey, readNote, writeNote } from '../../src/problem/notes.js'
import { BIG_STEP, CANVAS_KEYS, movedPos, partName, textAlternative } from '../../src/problem/canvasKeys.js'
import { SHORTCUTS } from '../../src/problem/shortcuts.js'

// an in-memory storage with the three calls the rules use; `broken` makes every call throw like a blocked browser
const mem = (broken = false) => {
  const o = {}
  const guard = (fn) => (...a) => { if (broken) throw new Error('blocked'); return fn(...a) }
  return { getItem: guard((k) => (k in o ? o[k] : null)), setItem: guard((k, v) => { o[k] = String(v) }), removeItem: guard((k) => { delete o[k] }), o }
}

// Intent: a first visit and a damaged value both mean the defaults, and one bad field costs only itself
test('settings default, and a bad field falls back alone', () => {
  assert.deepEqual(readSettings(mem()), DEFAULTS)
  assert.deepEqual(normaliseSettings({ fontSize: 99, keys: 'emacs', timer: 'yes', quality: 'ultra' }), DEFAULTS)
  assert.deepEqual(normaliseSettings({ fontSize: 16, keys: 'vim', timer: true, quality: 'light', code: true, wire: false }), { fontSize: 16, keys: 'vim', timer: true, quality: 'light', code: true, wire: false })
  assert.equal(normaliseSettings({ fontSize: 16, keys: 'nope' }).fontSize, 16)
  const s = mem()
  s.setItem(SETTINGS_KEY, '{not json')
  assert.deepEqual(readSettings(s), DEFAULTS)
  s.setItem(SETTINGS_KEY, '[1]')
  assert.deepEqual(readSettings(s), DEFAULTS)
})

test('settings round-trip through storage and survive blocked storage', () => {
  const s = mem()
  assert.equal(writeSettings(s, { ...DEFAULTS, keys: 'vim', timer: true }), true)
  assert.deepEqual(readSettings(s), { ...DEFAULTS, keys: 'vim', timer: true })
  const blocked = mem(true)
  assert.equal(writeSettings(blocked, DEFAULTS), false)
  assert.deepEqual(readSettings(blocked), DEFAULTS)
})

// Intent: auto lets the watchdog choose; the four named levels are tech.katta.cc's 0-3 (world.js), and the timer is off by default
test('3D quality maps to the engine levels and the defaults are as specified', () => {
  assert.equal(qualityLevel('auto'), null)
  assert.deepEqual(['full', 'light', 'lighter', 'lowest'].map(qualityLevel), [0, 1, 2, 3])
  assert.equal(qualityLevel('bogus'), null)
  assert.equal(DEFAULTS.timer, false)
  assert.equal(DEFAULTS.quality, 'auto')
  assert.ok(FONT_SIZES.includes(DEFAULTS.fontSize))
  assert.equal(QUALITIES[0], 'auto')
})

// Intent: start, pause, reset; a double start does not restart; pause keeps the time; elapsed never goes backwards
test('the timer starts, pauses and resets without losing time', () => {
  let t = idleTimer()
  assert.equal(isRunning(t), false)
  t = start(t, 1000)
  assert.equal(start(t, 5000), t, 'starting twice changes nothing')
  assert.equal(elapsedOf(t, 4000), 3000)
  t = pause(t, 4000)
  assert.equal(isRunning(t), false)
  assert.equal(elapsedOf(t, 99999), 3000)
  t = start(t, 10000)
  assert.equal(elapsedOf(t, 12000), 5000)
  assert.equal(elapsedOf(t, 500), 3000, 'a clock that went back adds nothing')
  assert.deepEqual(reset(), idleTimer())
  assert.equal(pause(idleTimer(), 5).startedAt, null, 'pausing a stopped timer stays stopped')
})

test('elapsed time is formatted as m:ss and h:mm:ss', () => {
  assert.equal(formatElapsed(0), '0:00')
  assert.equal(formatElapsed(7400), '0:07')
  assert.equal(formatElapsed(725000), '12:05')
  assert.equal(formatElapsed(3729000), '1:02:09')
  assert.equal(formatElapsed(-5), '0:00')
})

// Intent: a note is per problem, local, trimmed to the limit, removed when emptied, and storage failures never throw
test('a note is stored per problem and removed when emptied', () => {
  const s = mem()
  assert.equal(readNote(s, 'a'), '')
  assert.equal(writeNote(s, 'a', 'try a cache'), true)
  assert.equal(s.o[noteKey('a')], 'try a cache')
  assert.equal(readNote(s, 'b'), '')
  assert.equal(hasNote(s, 'a'), true)
  writeNote(s, 'a', '   ')
  assert.equal(noteKey('a') in s.o, false)
  assert.equal(hasNote(s, 'a'), false)
  assert.equal(clampNote('x'.repeat(NOTE_LIMIT + 5)).length, NOTE_LIMIT)
  assert.equal(writeNote(mem(true), 'a', 'x'), false)
  assert.equal(readNote(mem(true), 'a'), '')
})

// Intent: arrows move on the floor plane, Shift moves further, other keys do nothing, and the keys listed in Settings are the ones that work
test('arrow keys move a part on the plane and everything else is left alone', () => {
  const node = { id: 'n', pos: [4, 0, 6] }
  assert.deepEqual(movedPos(node, 'ArrowRight'), [5, 6])
  assert.deepEqual(movedPos(node, 'ArrowLeft'), [3, 6])
  assert.deepEqual(movedPos(node, 'ArrowUp'), [4, 5])
  assert.deepEqual(movedPos(node, 'ArrowDown', true), [4, 6 + BIG_STEP])
  assert.equal(movedPos(node, 'Enter'), null)
  assert.equal(movedPos(null, 'ArrowUp'), null)
  assert.ok(CANVAS_KEYS.every((k) => k.label && k.keys))
  assert.equal(new Set([...SHORTCUTS, ...CANVAS_KEYS].map((k) => k.label)).size, SHORTCUTS.length + CANVAS_KEYS.length, 'labels are unique (they key the list)')
})

test('the drawing has a text alternative of parts and arrows', () => {
  const titleOf = (id) => ({ svc: 'Service', db: 'Database' })[id]
  const alt = textAlternative({ nodes: [{ id: 'a', component: 'svc', label: 'Orders' }, { id: 'b', component: 'db' }], edges: [{ from: 'a', to: 'b', label: 'writes' }] }, titleOf)
  assert.deepEqual(alt.parts.map((p) => p.name), ['Orders', 'Database'])
  assert.deepEqual(alt.arrows.map((a) => a.text), ['Orders calls Database (writes)'])
  assert.equal(partName({ id: 'z', component: 'nope' }, () => undefined), 'z')
})

// Intent (K3): the design-only page is the default, and only a real true turns "Code each part" on, so a stored value from before the setting existed keeps the tags off
test('Code each part is off unless stored as true', () => {
  assert.equal(DEFAULTS.code, false)
  assert.equal(normaliseSettings({ fontSize: 13 }).code, false)
  assert.equal(normaliseSettings({ code: 'yes' }).code, false)
  assert.equal(normaliseSettings({ code: true }).code, true)
})

// Intent (D2, D3): "Connect new parts for me" is on by default and for a stored value from before the setting existed; only a stored false turns it off
test('Connect new parts for me is on unless stored as false', () => {
  assert.equal(DEFAULTS.wire, true)
  assert.equal(normaliseSettings({ fontSize: 13 }).wire, true)
  assert.equal(normaliseSettings({ wire: 'no' }).wire, true)
  assert.equal(normaliseSettings({ wire: false }).wire, false)
})
