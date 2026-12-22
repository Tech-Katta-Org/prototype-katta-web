// The Submissions tab's words and order (judge2/submissionsList.js).
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createServer } from 'vite'

// Why through Vite: the file imports api.js, which reads build settings only Vite fills in
const server = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'silent' })
const { countsOf, failedOf, mergeSubmissions } = await server.ssrLoadModule('/src/judge2/submissionsList.js')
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
