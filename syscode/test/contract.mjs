// Why a function: the same checks run on every backend implementation, so remote.js cannot drift from local.js
import test from 'node:test'
import assert from 'node:assert/strict'
import { BackendError } from '../src/backend/error.js'

// Why: every time in the seam is an ISO string
const isTime = (at) => typeof at === 'string' && new Date(at).toISOString() === at

// Why two drawings: the gate tells the one that passed from any other
const ONE = { parts: [{ id: 'n1', kind: 'client', caller: 'app' }], arrows: [] }
const TWO = { parts: [...ONE.parts, { id: 'n2', kind: 'server' }], arrows: [{ from: 'n1', to: 'n2' }] }
const CODE = { language: 'python', files: { 'lld/n2/api_server.py': 'x = 1\n' }, notes: { n2: 'serves' } }

// `setup` gives the implementation a fresh start with nothing solved or marked. `hooks` do what the seam cannot on every side:
// `passLld(slug)` records an accepted LLD Submit, `damage(slug, doc)` puts a broken copy of the code where it is stored
export function contract(name, api, setup, { passLld, damage }) {
  test(`${name}: problems are listed by number with exactly the public fields`, async () => {
    setup()
    const list = await api.listProblems()
    assert.ok(list.length > 0)
    for (const p of list) assert.deepEqual(Object.keys(p).sort(), ['acceptance', 'difficulty', 'number', 'slug', 'title', 'topics'])
    assert.deepEqual(list.map((p) => p.number), list.map((p) => p.number).sort((a, b) => a - b))
  })

  test(`${name}: a new visitor has no user, progress, activity or marks`, async () => {
    setup()
    const user = await api.getUser()
    assert.ok(user === null || typeof user === 'object')
    const progress = await api.getProgress()
    assert.deepEqual(Object.keys(progress).sort(), ['hldPassed', 'lldPassed', 'problems'])
    assert.deepEqual(progress.lldPassed, {})
    assert.deepEqual(await api.listLldSubmissions('paste-bin'), [])
    for (const { status, at } of Object.values(progress.problems)) assert.ok(['attempted', 'solved'].includes(status) && isTime(at))
    const activity = await api.getActivity({ tz: 'Asia/Kolkata' })
    assert.match(activity.from, /^\d{4}-\d\d-\d\d$/)
    assert.match(activity.to, /^\d{4}-\d\d-\d\d$/)
    assert.deepEqual(activity.days, [])
    assert.deepEqual(activity.totals, { submissions: 0, activeDays: 0, maxStreak: 0, currentStreak: 0 })
    assert.deepEqual(await api.getMarks(), [])
  })

  test(`${name}: marks are set and cleared by slug, once each`, async () => {
    setup()
    await api.setMark('paste-bin', true)
    await api.setMark('paste-bin', true)
    assert.deepEqual(await api.getMarks(), ['paste-bin'])
    await api.setMark('paste-bin', false)
    assert.deepEqual(await api.getMarks(), [])
  })

  test(`${name}: a bad time zone or year is a 400 BackendError`, async () => {
    setup()
    for (const query of [{ tz: 'Nowhere/Town' }, { tz: 'UTC', year: '1999' }]) {
      await assert.rejects(api.getActivity(query), (error) => error instanceof BackendError && error.status === 400 && typeof error.error === 'string')
    }
  })

  test(`${name}: a problem comes with its description; an unknown slug is a 404`, async () => {
    setup()
    const problem = await api.getProblem('paste-bin')
    assert.deepEqual(Object.keys(problem).sort(), ['description', 'difficulty', 'number', 'related', 'slug', 'title', 'topics'])
    assert.ok(problem.description.endpoints.length > 0 && problem.description.story.length > 0)
    for (const slug of ['nope', 'toString', '__proto__']) await assert.rejects(api.getProblem(slug), (error) => error instanceof BackendError && error.status === 404)
  })

  test(`${name}: a note is empty until saved, then comes back; no submissions yet`, async () => {
    setup()
    assert.equal(await api.getNote('paste-bin'), '')
    await api.saveNote('paste-bin', 'use a key-value store')
    assert.equal(await api.getNote('paste-bin'), 'use a key-value store')
    assert.deepEqual(await api.listSubmissions('paste-bin'), [])
  })

  test(`${name}: a drawing starts empty, saves by version, and an old version is a 409 with the newer one`, async () => {
    setup()
    assert.deepEqual(await api.getWorkspace('paste-bin'), { doc: null, version: 0, updatedAt: null })
    const doc = { v: 1, nodes: [{ id: 'n1', component: 'client', pos: [0, 0, 0] }], groups: [], edges: [] }
    const saved = await api.saveCanvas('paste-bin', doc, 0)
    assert.equal(saved.version, 1)
    assert.ok(isTime(saved.updatedAt))
    assert.deepEqual(await api.getWorkspace('paste-bin'), saved)
    await assert.rejects(api.saveCanvas('paste-bin', doc, 0), (error) => error instanceof BackendError && error.status === 409 && error.body.version === 1 && Array.isArray(error.body.doc.nodes))
    assert.equal((await api.saveCanvas('paste-bin', doc, 1)).version, 2)
  })

  test(`${name}: a Submit answers like the API, is listed, and counts for progress and activity`, async () => {
    setup()
    const design = { parts: [{ id: 'n1', kind: 'client', caller: 'app' }], arrows: [] }
    const answer = await api.submitHld('paste-bin', design)
    assert.deepEqual(Object.keys(answer).sort(), ['hldDone', 'result', 'submission'])
    assert.deepEqual(Object.keys(answer.submission).sort(), ['createdAt', 'drawingHash', 'id', 'passed', 'testsVersion', 'verdict'])
    assert.ok(isTime(answer.submission.createdAt) && typeof answer.result.verdictTitle === 'string' && Array.isArray(answer.result.tests))
    assert.equal(answer.hldDone, answer.submission.passed)
    const [row] = await api.listSubmissions('paste-bin')
    assert.deepEqual(Object.keys(row).sort(), ['createdAt', 'failed', 'id', 'ok', 'passed', 'ran', 'title', 'verdict'])
    assert.equal(row.id, answer.submission.id)
    const progress = await api.getProgress()
    assert.equal(progress.problems['paste-bin'].status, answer.submission.passed ? 'solved' : 'attempted')
    assert.equal((await api.getActivity({ tz: 'UTC' })).totals.submissions, 1)
  })

  // Why: the profile lists every note and submission with one call
  test(`${name}: all notes and submissions come in one answer, by slug`, async () => {
    setup()
    assert.deepEqual(await api.listRecords(), { notes: {}, submissions: [] })
    await api.saveNote('paste-bin', 'n')
    await api.submitHld('paste-bin', { parts: [{ id: 'n1', kind: 'client', caller: 'app' }], arrows: [] })
    const { notes, submissions } = await api.listRecords()
    assert.deepEqual([notes, submissions.length, submissions[0].slug], [{ 'paste-bin': 'n' }, 1, 'paste-bin'])
  })

  // Why: code is a reader's work, so it must come back as sent and never be replaced without a choice
  test(`${name}: code starts empty, saves by version, and an old version is a 409 with the newer copy`, async () => {
    setup()
    assert.deepEqual(await api.getFiles('paste-bin'), { doc: null, version: 0, updatedAt: null })
    const saved = await api.saveFiles('paste-bin', CODE, 0)
    assert.deepEqual([Object.keys(saved).sort(), saved.version, isTime(saved.updatedAt)], [['updatedAt', 'version'], 1, true])
    assert.deepEqual(await api.getFiles('paste-bin'), { doc: CODE, ...saved })
    await assert.rejects(api.saveFiles('paste-bin', { ...CODE, files: {} }, 0), (error) => error instanceof BackendError && error.status === 409 && error.body.version === 1 && error.body.doc.files['lld/n2/api_server.py'] === 'x = 1\n' && isTime(error.body.updatedAt))
    assert.equal((await api.saveFiles('paste-bin', CODE, 1)).version, 2)
    // code and drawing are saved apart
    assert.equal((await api.getWorkspace('paste-bin')).version, 0)
  })

  // Why: a damaged copy must open as less code, never as a broken page
  test(`${name}: a damaged copy of the code opens as what is still good`, async () => {
    setup()
    await damage('paste-bin', { files: { 'lld/n2/a.py': 'ok', '../x.py': 'no', 'lld/n2/b.py': 7 }, notes: [] })
    const { doc, version } = await api.getFiles('paste-bin')
    assert.deepEqual([doc, version], [{ language: 'python', files: { 'lld/n2/a.py': 'ok' }, notes: {} }, 1])
  })

  // Why all cases: a wrong answer here locks a reader out, or lets an undrawn design be submitted
  test(`${name}: the LLD gate opens only for a drawing that passed Submit for HLD`, async () => {
    setup()
    assert.deepEqual(await api.askLldGate('paste-bin', ONE), { open: false, reason: 'no_record' })
    await api.submitHld('paste-bin', ONE)
    assert.deepEqual(await api.askLldGate('paste-bin', ONE), { open: true })
    assert.deepEqual(await api.askLldGate('paste-bin', TWO), { open: false, reason: 'design_changed' })
    await api.submitHld('paste-bin', TWO)
    for (const drawing of [ONE, TWO]) assert.deepEqual(await api.askLldGate('paste-bin', drawing), { open: true })
    assert.equal((await api.askLldGate('url-shortener', ONE)).reason, 'no_record')
  })

  // Why: LLD is a second mark, and it must not move or make the tick readers already have
  test(`${name}: an LLD pass is listed apart and leaves hldPassed as it was`, async () => {
    setup()
    await api.submitHld('paste-bin', ONE)
    const before = await api.getProgress()
    await passLld('paste-bin')
    const after = await api.getProgress()
    assert.ok(isTime(after.lldPassed['paste-bin']))
    assert.deepEqual([after.hldPassed, after.problems], [before.hldPassed, before.problems])
    const [row] = await api.listLldSubmissions('paste-bin')
    assert.deepEqual(Object.keys(row).sort(), ['createdAt', 'failed', 'id', 'ok', 'passed', 'ran', 'title', 'verdict'])
    assert.deepEqual([row.verdict, row.title, row.passed, row.ran, row.ok], ['Accepted', 'Accepted', true, 1, 1])
    assert.equal((await api.listSubmissions('paste-bin')).length, 1)
  })
}
