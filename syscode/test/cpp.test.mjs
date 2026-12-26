// Why this file: a design in C++ beside the Python one: which language opens, where each draft is kept, and what the reader is told when the
// compiler does not answer. No draft may ever be written over by the other language's
import './alias.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { fakeApi } from './fake-api.mjs'
import { fakeStorage, useStorage } from './fake-storage.mjs'

const { chooseLanguage, chosenLanguage, copiedIn } = await import('../src/backend/languages.js')
const { createGaps } = await import('../src/backend/gaps.js')
const { createHttp } = await import('../src/backend/http.js')
const { createLldCompile } = await import('../src/backend/lld-compile.js')
const local = await import('../src/backend/local.js')
const { createRemote } = await import('../src/backend/remote.js')
const { uploadWork } = await import('../src/backend/upload.js')
const { openBench } = await import('../src/code/bench.js')

const fresh = () => {
  const storage = fakeStorage()
  useStorage(() => storage)
  return storage
}
const slug = 'amazon-stock'
const DRAWING = { v: 1, nodes: [{ id: 'n2', component: 'app-server', pos: [0, 0, 0] }], groups: [], edges: [] }
const PY = { language: 'python', files: { 'lld/n2/a.py': 'py', 'lld/n3/db.sql': 'table' }, notes: {} }
const CPP = { language: 'cpp', files: { 'lld/n2/a.cpp': 'cpp' }, notes: {} }

test('each language has a draft of its own in this browser, and a backup carries both', async () => {
  fresh()
  await local.saveFiles(slug, PY, 0)
  await local.saveFiles(slug, CPP, 0)
  assert.deepEqual((await local.getFiles(slug)).doc, PY)
  assert.deepEqual((await local.getFiles(slug, 'cpp')).doc, CPP)
  // Why by version: the C++ draft in another tab must not be overwritten either
  await assert.rejects(local.saveFiles(slug, CPP, 0), { status: 409 })
  // one problem, two pieces of work to move to an account
  assert.deepEqual((await local.listWork()).filter((item) => item.kind === 'code').map((item) => item.doc.language).sort(), ['cpp', 'python'])
  const backup = await local.exportProgress()
  fresh()
  await local.importProgress(typeof backup === 'string' ? backup : JSON.stringify(backup))
  assert.deepEqual([(await local.getFiles(slug)).doc, (await local.getFiles(slug, 'cpp')).doc], [PY, CPP])
})

// what openBench needs, with the reader's drafts
const bench = ({ python = null, cpp = null, languages = ['python', 'cpp'], ready = true, wanted }) => {
  const asked = []
  return openBench({
    slug,
    wanted,
    compiler: languages && { languages: async () => (asked.push('languages'), languages) },
    backend: { getFiles: async (_, language = 'python') => (asked.push(language), { doc: language === 'cpp' ? cpp : python, version: 0 }) },
    load: async () => ({ cpp: ready }),
    tools: async () => (asked.push('tools'), import('../src/code/cpp.js')),
  }).then((found) => ({ ...found, asked }))
}

test('a problem opens in the language last chosen for it, and Python asks for nothing of C++', async () => {
  fresh()
  const plain = await bench({ python: PY })
  assert.deepEqual([plain.language, plain.asked, plain.cpp], ['python', ['python'], undefined])
  chooseLanguage('news-feed', 'cpp')
  // Why Python here: the choice was made on another problem, and this one has Python code
  assert.equal((await bench({ python: PY })).language, 'python')
  assert.equal((await bench({})).language, 'cpp')
  chooseLanguage(slug, 'cpp')
  assert.equal((await bench({ python: PY })).language, 'cpp')
  assert.equal((await bench({ wanted: 'python' })).language, 'python')
  assert.deepEqual(chosenLanguage(slug), { own: 'cpp', last: 'cpp' })
})

test('C++ stays closed where it is not offered', async () => {
  fresh()
  chooseLanguage(slug, 'cpp')
  // no API or a contest; the server's switch is off; the problem has no proven C++ solution
  for (const state of [{ languages: null }, { languages: ['python'] }, { ready: false }]) assert.equal((await bench(state)).language, 'python')
})

test('the first C++ draft takes the tables and settings of the Python one, and never its code', async () => {
  fresh()
  const first = await bench({ python: PY, wanted: 'cpp' })
  assert.deepEqual(first.workspace.doc, { language: 'cpp', files: { 'lld/n3/db.sql': 'table' }, notes: {} })
  assert.deepEqual((await bench({ python: PY, cpp: CPP, wanted: 'cpp' })).workspace.doc, CPP)
})

const input = { canvas: { parts: [{ id: 'a', kind: 'server', file: 'a.cpp' }, { id: 'db', kind: 'sql-database', file: 'db.sql' }], arrows: [] }, files: { 'a.cpp': 'x', 'b.h': 'y', 'db.sql': 'z' } }

test('a compile sends only the C++, once for one version of it', async () => {
  const sent = []
  const compiler = createLldCompile({ request: async (method, path, { body } = {}) => (sent.push({ method, path, body }), { ok: true, programs: {} }) })
  await compiler.compile(slug, input)
  await compiler.compile(slug, input)
  assert.deepEqual(sent, [{ method: 'POST', path: `/v1/problems/${slug}/lld/compile`, body: { language: 'cpp', files: { 'a.cpp': 'x', 'b.h': 'y' }, parts: ['a.cpp'] } }])
  // a table is not compiled, so changing one asks for nothing
  await compiler.compile(slug, { ...input, files: { ...input.files, 'db.sql': 'other' } })
  assert.equal(sent.length, 1)
  await compiler.compile(slug, { ...input, files: { ...input.files, 'a.cpp': 'other' } })
  assert.equal(sent.length, 2)
})

test('a compiler that does not answer is said in words, and the next press asks again', async () => {
  let error = { status: 503 }
  let asks = 0
  const compiler = createLldCompile({ request: async () => (asks++, Promise.reject(Object.assign(new Error('x'), error))) })
  const says = async () => compiler.compile(slug, input).then(assert.fail, (e) => (assert.equal(e.kind, 'compiler'), e.message))
  assert.equal(await says(), 'C++ cannot be compiled right now. Python works.')
  error = { status: 429, retryAfter: 30 }
  assert.match(await says(), /Too many compiles.*30 seconds.*Python works/)
  error = { status: 0 }
  assert.match(await says(), /Check your connection/)
  assert.equal(asks, 3)
  // Why never a failure: a page without this answer still has Python
  assert.deepEqual(await compiler.languages(), ['python'])
  assert.equal(asks, 4)
  await compiler.languages()
  assert.equal(asks, 5)
})

test('an account keeps both drafts, each with its own version, and a move to it adds both', async (t) => {
  fresh()
  const origin = 'http://localhost:5199'
  const api = await fakeApi({ origin, judge: async () => ({}), compile: async () => [200, { ok: true, programs: {} }] })
  t.after(() => api.close())
  const cookie = api.signIn('ann')
  const request = createHttp({ base: api.url, fetch: (url, init) => fetch(url, { ...init, headers: { ...init?.headers, cookie, origin } }) })
  assert.deepEqual(await createLldCompile({ request }).languages(), ['python', 'cpp'])
  const remote = createRemote({ request, user: { id: 'ann' } })
  await remote.saveFiles(slug, PY, 0)
  await remote.saveFiles(slug, CPP, 0)
  const [python, cpp] = [await remote.getFiles(slug), await remote.getFiles(slug, 'cpp')]
  assert.deepEqual([python.doc, python.version, cpp.doc, cpp.version], [PY, 1, CPP, 1])
  // Why the newer copy of the same language: the page shows it beside the reader's own
  await assert.rejects(remote.saveFiles(slug, CPP, 0), (error) => (assert.deepEqual(error.body.doc, CPP), error.status === 409))
  const moved = await uploadWork({ remote, items: [{ kind: 'drawing', slug: 'news-feed', doc: DRAWING }, { kind: 'code', slug: 'news-feed', doc: CPP, canvas: DRAWING }, { kind: 'code', slug: 'news-feed', doc: PY, canvas: DRAWING }] })
  assert.equal(moved.failed.length, 0, JSON.stringify(moved))
  assert.deepEqual([(await remote.getFiles('news-feed')).doc, (await remote.getFiles('news-feed', 'cpp')).doc], [PY, CPP])
})

test('what an account has not confirmed is kept apart for each language', () => {
  fresh()
  const gaps = createGaps('ann')
  gaps.keepFiles(slug, PY, 1)
  gaps.keepFiles(slug, CPP, 2)
  gaps.dropFiles(slug)
  assert.equal(gaps.unsavedFiles(slug), null)
  assert.deepEqual(gaps.unsavedFiles(slug, 'cpp').doc, CPP)
})

test('the C++ solution fits the copied drawing, and its texts name its files', async () => {
  fresh()
  const { solutionFiles } = await import('../src/code/copySolution.js')
  await import('../src/code/cpp.js')
  const { SOLUTION_CODE } = await import('../src/data/solution-code-cpp.js')
  // Why a floor and not every problem: a new one may come in Python first, and none of these may fall out
  assert.ok(Object.keys(SOLUTION_CODE).length >= 69)
  for (const one of Object.keys(SOLUTION_CODE)) {
    const shown = await local.getSolutionCode(one, 'cpp')
    const [solution, { description }, data] = [await local.getSolution(one), await local.getProblem(one), (await import(`../src/data/lld/${one}.js`)).default]
    assert.equal(data.cpp, true, one)
    const wanted = solutionFiles(solution.doc, shown.files, data, description.endpoints, 'cpp')
    assert.ok(Object.keys(wanted.files).some((path) => path.endsWith('.cpp')), one)
    assert.ok(!Object.keys(wanted.files).some((path) => path.endsWith('.py')), one)
    assert.doesNotMatch(JSON.stringify([shown.summary, shown.how, shown.why, shown.tradeoffs]), /`[\w-]+\.py`/, one)
  }
})

// Why: the owner copied in Python, chose C++, and read "Copied into your code" above an empty C++ file; its Undo would have written Python there
test('a copy counts for its own language only', () => {
  const undo = () => {}
  const copies = { python: { note: 'Copied into your code.', undo } }
  assert.equal(copiedIn(copies, 'python').undo, undo)
  assert.deepEqual(copiedIn(copies, 'cpp'), { note: 'Copied into your Python code only. Copy again for C++.' })
  // after its Undo nothing of it is left to name
  assert.equal(copiedIn({ python: { note: 'Yours is back.' } }, 'cpp'), null)
  assert.equal(copiedIn({}, 'python'), null)
})
