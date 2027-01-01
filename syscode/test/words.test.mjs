// Why: what a reader is told in words, and what waits until it is wanted
import './jsx.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { plainName, plainly } from '../dev/solutions.mjs'
import { checkPatterns } from '../dev/statements.mjs'
import { fieldNote } from '../src/problem/statement.js'
import { ownWork, shownKinds } from '../src/profile/kept.js'
import { sparing, whenCalm } from '../src/problems/whenCalm.js'
import './alias.mjs'

// Why imported late: sheet.js takes the judge's words through the alias, which must be registered first
const { noteLines, numberLines } = await import('../src/problem/sheet.js')

// Why awaited here: the file is JSX, which Node reads only once jsx.mjs is in place
const { Sheet } = await import('../src/problem/Sheet.jsx')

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
  assert.equal(fieldNote({ description: 'It starts with http:// or https:// and a host', limits: ['at most 2048 characters', url] }), 'It starts with http:// or https:// and a host. At most 2,048 characters')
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

// Why: a note alone does not say what it describes, and the same sentence twice reads as two facts
test('each note line has a label and no sentence stands twice', () => {
  const data = { entities: [{ name: 'stock_row', note: 'One product.' }, { name: 'order', note: 'One product.' }] }
  const notes = (even, note) => noteLines({ traffic: { note: 'Many reads.' }, data, skew: { even, note } })
  assert.deepEqual(notes(false, 'New ones are read.'), ['At the peak: Many reads.', 'One stock row: One product.'])
  assert.deepEqual(notes(true, 'All alike.').at(-1), 'Popular data: All alike.')
  assert.equal(notes(true, 'Many reads.').length, 2)
})

// Why: a size line must not read "16 K B" or "page daies", and the share of the busiest says which records they are
test('size and share lines read as words, and vague first words give way to titles', () => {
  const endpoints = [{ title: 'Current status', share: '60 %' }, { title: 'Place an order', share: '40 %' }]
  const entity = (name, recordBytes) => ({ name, recordBytes, initialRecords: 1e8, growthPerDay: 3e6 })
  const data = { horizonDays: 1095, entities: [entity('entry', 200), entity('page_day', 16000), entity('photo', 2e6), entity('paste', 4096)] }
  const lines = numberLines({ endpoints, traffic: { peakRps: 10 }, data, skew: { topPercent: '1 %', shareText: '30 %', note: 'New ones.' } })
  assert.equal(lines[0], '10 requests/s at peak: 60 % current status, 40 % place an order')
  assert.equal(lines[1], '100 M entries of about 200 B, +3 M a day, for 3 years')
  assert.match(lines[2], /page days of about 16 KB/)
  assert.match(lines[3], /of about 2 MB/)
  assert.match(lines[4], /of about 4,096 B/)
  assert.ok(lines.includes('The busiest 1 % of records get 30 % of the traffic. New ones.'))
})

// Why: a limit the description already says is noise, and a long number without separators is misread
test('a limit is said once, with thousands separators', () => {
  const note = (description, limit) => fieldNote({ description, limits: [limit] })
  assert.equal(note('', '0 to 1000000'), '0 to 1,000,000')
  assert.equal(note('How many there are now, 0 to 10,000', '0 to 10000'), 'How many there are now, 0 to 10,000')
  assert.equal(note('The size, 1 to 300 seconds', '1 to 300'), 'The size, 1 to 300 seconds')
  assert.equal(note('From 110 to 300', '10 to 30'), 'From 110 to 300. 10 to 30')
  assert.equal(note('', 'pattern ^[0-9]{1000}$'), 'Pattern ^[0-9]{1000}$')
})

// Why: what is refused before the code runs, and which writes may be sent again, are told on the page
test('the fields fold tells of 422 and marks writes that are safe to retry', () => {
  const call = (method, safeToRetry) => ({ key: `${method} /x${safeToRetry}`, method, safeToRetry, title: 'Get it', calledBy: ['App'], share: '1 %', request: [], response: { status: 200, rows: [] }, errors: [] })
  const description = { sheet: { brief: 'b', examples: [], rules: [] }, callers: [], endpoints: [call('GET', true), call('PUT', true), call('POST', false)], traffic: { peakRps: 1 }, data: { entities: [] } }
  const html = renderToStaticMarkup(createElement(Sheet, { description, mode: 'lld' }))
  assert.match(html, /wrong type is refused with <code>422<\/code> before your code runs\./)
  assert.equal(html.split('Safe to retry.').length - 1, 1)
  assert.match(html, /PUT \/xtrue<\/code><\/h3><p>Safe to retry\./)
})

// Why: a drawing's judge hands every request to the code unchecked, and the page promised a 422 for it
test('in HLD the fields fold says that nothing is checked before the code', () => {
  const description = { sheet: { brief: 'b', examples: [], rules: [] }, callers: [], endpoints: [], traffic: { peakRps: 1 }, data: { entities: [] } }
  const html = renderToStaticMarkup(createElement(Sheet, { description, mode: 'hld' }))
  assert.match(html, /Nothing is checked before your code runs/)
  assert.doesNotMatch(html, /refused with <code>422/)
})

// Why: the list of files moved down when a code file opened, and code was pasted over the wrong file
test('a file without words has the same bar over the list as a code file', async () => {
  const before = globalThis.matchMedia
  globalThis.matchMedia = () => ({ matches: false })
  const { CodePanel } = await import('../src/engine/CodePanel.jsx')
  const doc = { v: 2, nodes: [], edges: [] }
  const shown = (kind) => renderToStaticMarkup(createElement(CodePanel, { doc, files: [{ id: 'n1', name: 'Db', label: 'Db', title: 'A', kind, text: '' }], active: 'n1', made: { drawing: { boxes: {}, arrows: {} }, names: new Map() }, problems: [] }))
  for (const kind of ['code', 'tables', 'rules', 'settings']) assert.match(shown(kind), /class="canuse over"[\s\S]*class="split-code"/, kind)
  globalThis.matchMedia = before
})
