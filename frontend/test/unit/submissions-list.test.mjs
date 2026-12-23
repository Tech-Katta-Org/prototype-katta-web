// The Submissions tab's words and order (judge2/submissionsList.js).
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createServer } from 'vite'

// Why through Vite: the file imports api.js, which reads build settings only Vite fills in
const server = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'silent' })
const { countsOf, failedOf, mergeSubmissions, readLists } = await server.ssrLoadModule('/src/judge2/submissionsList.js')
test.after(() => server.close())

// Why (first-user test): both judges' Submits in one list, newest first, each saying which it was and what failed
test('HLD and LLD Submits are one list, newest first, with counts and failed titles', () => {
  const rows = mergeSubmissions(
    [{ id: 'a', createdAt: '2026-12-01T10:00:00Z', verdict: 'design_accepted', title: 'Design Accepted', passed: true, ran: 3, ok: 3, failed: [] }],
    [
      { id: 'c', createdAt: '2026-12-03T10:00:00Z', verdict: null, status: 'queued' },
      { id: 'b', createdAt: '2026-12-02T10:00:00Z', verdict: 'Wrong Answer', passed: false, ran: 20, ok: 6, failed: ['x', 'y'] },
    ],
  )
  assert.deepEqual(rows.map((r) => [r.kind, r.title]), [['LLD', 'Waiting for the judge'], ['LLD', 'Wrong Answer'], ['HLD', 'Design Accepted']])
  assert.equal(countsOf(rows[0]), '')
  assert.equal(countsOf(rows[1]), ', 6 of 20 tests passed')
  assert.equal(failedOf(rows[1]), 'Failed: x, y and 12 more.')
})

// Why (review): a problem with no code part has no LLD list; asking gave 404 and the tab always said some could not be read
test('the LLD list is asked for only when the problem has a code part', async () => {
  const asked = []
  const list = (kind, fail) => async () => {
    asked.push(kind)
    if (fail) throw new Error('404')
    return { submissions: [{ id: kind, createdAt: '2026-12-01T10:00:00Z', verdict: 'v', failed: [] }] }
  }
  const none = async () => ({ submissions: [] })
  const read = (hasCode, hld = list('hld'), lld = list('lld'), old = none) => readLists('p', { hasCode: async () => hasCode, hld, lld, old })
  const plain = await read(false, list('hld'), list('lld', true))
  assert.deepEqual([asked, plain.error, plain.rows.map((r) => r.kind)], [['hld'], false, ['HLD']])
  assert.deepEqual((await read(true)).rows.map((r) => r.kind).sort(), ['HLD', 'LLD'])
  // nothing read is not the same as no Submit yet
  assert.deepEqual(await read(false, list('hld', true), list('lld'), list('old', true)), { rows: null, error: true })
  assert.equal((await read(true, list('hld'), list('lld', true))).error, true)
})

// Why: the old judge's stored Submits stay readable, and must not read as results of the judge the page has now
test('the old judge\'s Submits are in the list, labelled, and a problem with no judge still shows them', async () => {
  const old = [
    { id: 'o1', createdAt: '2026-11-01T10:00:00Z', status: 'done', verdict: 'Accepted', phase: 'lld', passed: 5, total: 5 },
    { id: 'o2', createdAt: '2026-11-02T10:00:00Z', status: 'done', verdict: 'Design Accepted', phase: 'hld', passed: 0, total: 5 },
    { id: 'o3', createdAt: '2026-11-03T10:00:00Z', status: 'queued', verdict: null, phase: null, passed: null, total: null },
  ]
  const rows = mergeSubmissions([], [], old)
  assert.deepEqual(rows.map((r) => [r.label, r.title, r.passed, countsOf(r)]), [
    ['old judge', 'Never judged', false, ''],
    ['old judge', 'Design checks passed', true, ''],
    ['old LLD judge', 'Accepted', true, ', 5 of 5 tests passed'],
  ])
  const missing = async () => { throw Object.assign(new Error('not found'), { status: 404 }) }
  const read = await readLists('p', { hasCode: async () => false, hld: missing, old: async () => ({ submissions: old }) })
  assert.deepEqual([read.rows.length, read.error], [3, false])
})
