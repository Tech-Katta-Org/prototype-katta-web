// Why: what a reader is told in words, and what waits until it is wanted
import './jsx.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { plainName, plainly } from '../dev/solutions.mjs'
import { checkPatterns } from '../dev/statements.mjs'
import { fieldNote } from '../src/problem/statement.js'
import { ownWork, shownKinds } from '../src/profile/kept.js'
import { sparing, whenCalm } from '../src/problems/whenCalm.js'

test('a part is called by words', () => {
  const said = ['lb', 'cdn', 'booking_server', 'fan_map', 'bookings_db', 'apikey_db', 'api_a', 'score_server_b', 'push'].map(plainName)
  assert.deepEqual(said, ['Load balancer', 'CDN', 'Booking server', 'Fan map', 'Bookings database', 'API key database', 'API A', 'Score server B', 'Push service'])
})

test('ids and class names in a text become names, field names stay code', () => {
  const ids = new Set(['lb', 'order_server'])
  const files = { 'order_server.py': 'from orders import OrderService, Cache\n' }
  assert.equal(plainly('`lb` sends `seat_id`.', ids, files), 'The load balancer sends `seat_id`.')
  assert.equal(plainly('It fails. `OrderService` reads, and `Cache` keeps it.', ids, files), 'It fails. The order server reads, and the order server keeps it.')
  assert.equal(plainly('A read (`OrderService.status`) looks.', ids, files), 'A read at the order server looks.')
  // an article only where the sentence has none, and none before a lettered name
  assert.equal(plainly('A post goes to `lb`, then the `lb` ends.', ids, files), 'A post goes to the load balancer, then the load balancer ends.')
  assert.equal(plainly('Then `api_a` or `api_b` reads.', new Set(['api_a', 'api_b']), files), 'Then API A or API B reads.')
  assert.throws(() => plainly('`NewStore` keeps it.', ids, files), /no one part for the class NewStore/)
})

test('limits are sentences, and a pattern without words stops the build', () => {
  const url = 'pattern ^https?://[^/\\s]+'
  assert.equal(fieldNote({ description: 'The code', limits: ['4 to 16 characters', 'pattern ^[A-Za-z0-9]+$'] }), 'The code. 4 to 16 characters, letters and digits only')
  assert.equal(fieldNote({ description: '', limits: [url] }), 'Starts with http:// or https:// and a host')
  assert.equal(fieldNote({ description: 'It starts with http:// or https:// and a host', limits: ['at most 2048 characters', url] }), 'It starts with http:// or https:// and a host. At most 2048 characters')
  const description = (limit) => ({ endpoints: [{ request: [{ limits: [limit] }], response: { rows: [] } }] })
  checkPatterns('x', description(url))
  assert.throws(() => checkPatterns('x', description('pattern ^z$')), /x: no words for the pattern \^z\$/)
})

test('code is named only when it can be written, and still counted for who has it', () => {
  assert.equal(ownWork(false), 'your drawings and notes')
  assert.equal(ownWork(true), 'your drawings, code and notes')
  const kinds = [['notes'], ['code']]
  const pending = (now, file) => ({ current: { code: now }, file: { code: file } })
  assert.equal(shownKinds(kinds, pending(0, 0), false).length, 1)
  assert.equal(shownKinds(kinds, pending(0, 2), false).length, 2)
  assert.equal(shownKinds(kinds, pending(0, 0), true).length, 2)
})

test('3D waits for load, idle, a pause and the banner on screen, and not at all on a saving line', () => {
  assert.ok(sparing({ saveData: true }) && sparing({ effectiveType: '2g' }) && sparing({ effectiveType: 'slow-2g' }))
  assert.ok(!sparing(undefined) && !sparing({ effectiveType: '4g' }))
  const steps = []
  let loaded, idle, late, show
  let ran = 0
  const env = {
    document: { readyState: 'loading' },
    addEventListener: (_, f) => (loaded = f),
    removeEventListener() {},
    requestIdleCallback: (f) => ((idle = f), 1),
    cancelIdleCallback() {},
    setTimeout: (f, ms) => ((late = f), steps.push(ms), 2),
    clearTimeout() {},
    IntersectionObserver: class {
      constructor(f) {
        show = (isIntersecting) => f([{ isIntersecting }])
      }
      observe() {}
      disconnect() {}
    },
  }
  whenCalm({}, () => ran++, env)
  loaded()
  idle()
  assert.deepEqual(steps, [1000])
  late()
  show(false)
  assert.equal(ran, 0)
  show(true)
  assert.equal(ran, 1)
})
