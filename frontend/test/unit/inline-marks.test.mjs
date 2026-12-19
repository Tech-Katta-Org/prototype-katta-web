// inlineMarks: the content's **bold**, *em* and `code` become pieces React draws as elements, a lone star stays a star, and every problem file's marks are
// read (no ** left showing). Why the problem files: the brief, requirements and hints are where raw asterisks showed, so the test reads them all.
import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'
import { inlineMarks } from '../../src/inlineMarks.js'
import { API_DIR, skipNoApi } from '../helpers.mjs'

// Intent: each mark becomes its piece and the text around it stays as written
test('bold, em and code become pieces', () => {
  assert.deepEqual(inlineMarks('Each **send** is `queued` at *once*.'), ['Each ', { t: 'b', c: ['send'] }, ' is ', { t: 'code', c: 'queued' }, ' at ', { t: 'em', c: ['once'] }, '.'])
  assert.deepEqual(inlineMarks('**the `seat_id` key**'), [{ t: 'b', c: ['the ', { t: 'code', c: 'seat_id' }, ' key'] }])
})

// Intent: arithmetic and code-like stars are not marks, and a mark is never read inside code
test('a lone star or an unclosed mark stays as text', () => {
  assert.deepEqual(inlineMarks('2 * 3 * 4'), ['2 * 3 * 4'])
  assert.deepEqual(inlineMarks('COUNT(*) rows'), ['COUNT(*) rows'])
  assert.deepEqual(inlineMarks('**not closed'), ['**not closed'])
  assert.deepEqual(inlineMarks('`a **b** c`'), [{ t: 'code', c: 'a **b** c' }])
  assert.deepEqual(inlineMarks('plain'), ['plain'])
  assert.deepEqual(inlineMarks(null), [null])
})

// Intent: tags in the text stay text: the pieces hold strings only, which React escapes (no HTML is ever injected)
test('markup in the text is kept as text', () => {
  assert.deepEqual(inlineMarks('**<img src=x onerror=alert(1)>**'), [{ t: 'b', c: ['<img src=x onerror=alert(1)>'] }])
})

// The strings of a problem's sections the page draws through Blocks (every string field of every block)
const strings = (v, out = []) => {
  if (typeof v === 'string') out.push(v)
  else if (v && typeof v === 'object') for (const x of Object.values(v)) strings(x, out)
  return out
}

// Intent: no problem's text still shows a ** after reading, and the bold the owner wrote is found (notification-sender has a dozen)
test('every problem file\'s bold is read, with no ** left over (needs API_DIR)', { skip: skipNoApi }, () => {
  const dir = path.join(API_DIR, 'content/problems')
  assert.ok(existsSync(dir))
  let bold = 0
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.json'))) {
    const { sections } = JSON.parse(readFileSync(path.join(dir, f), 'utf8'))
    for (const s of strings(sections)) {
      const flat = (ps) => ps.flatMap((p) => (typeof p === 'string' ? [p] : p && p.t !== 'code' ? (p.t === 'b' && bold++, flat(p.c)) : []))
      for (const left of flat(inlineMarks(s))) assert.ok(!left.includes('**'), `${f}: ${left}`)
    }
  }
  assert.ok(bold >= 50, `found ${bold} bold marks`)
})
