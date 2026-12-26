// The code screen's rules for a design in C++: its files' names and first texts, what the judge is sent, and the compile before a run
import test from 'node:test'
import assert from 'node:assert/strict'
import { filesFingerprint, LLD_CPP_PATH_REGEX, normaliseFiles } from '../../src/problem/files.js'
import { addOwnFile, ensureFiles, followDrawing, judgeInput, ownNameProblem, planFiles, renameOwnFile, startingTexts, stemFor } from '../../src/judge2/lld/model.js'
import { compileResult, createCompiledCall } from '../../src/judge2/lld/compiled.js'
import { CPP } from '../../src/judge2/lld/kinds.js'
import { displayName, isOwnFile } from '../../src/judge2/lld/paths.js'
import { skipNoApi } from '../helpers.mjs'

const problem = { slug: 'demo', endpoints: [{ title: 'Open a link', method: 'GET', path: '/links/{code}', request: { path_params: { code: { type: 'string' } } }, response: { status: 200 } }] }
const blockOf = (c) => c
const node = (id, component, label) => ({ id, component, label })
const doc = { nodes: [node('n1', 'client'), node('n2', 'server', 'Link server'), node('n3', 'sql-database', 'Links DB'), node('n5', 'cache', 'Hot links')], edges: [] }
const drawing = {
  parts: [{ id: 'n1', kind: 'client', caller: 'phone' }, { id: 'n2', kind: 'server', serves: ['GET /links/{code}'] }, { id: 'n3', kind: 'sql-database' }, { id: 'n5', kind: 'cache' }],
  arrows: [{ from: 'n1', to: 'n2' }, { from: 'n2', to: 'n3' }],
}
const empty = { language: 'cpp', files: {}, notes: {} }
// Why loaded here and not imported: a Python reader's page never has it, and the tests of Python must not either
const withTools = async () => (CPP.tools = await import('../../src/judge2/lld/vendor/lld-cpp-page.js'))

test('a C++ draft is another document: its own paths, and never read as Python', () => {
  const draft = { language: 'cpp', files: { 'lld/n2/a.cpp': 'x', 'lld/own/b.h': 'y', 'lld/n3/c.sql': 'z', 'lld/n2/a.py': 'no' }, notes: {} }
  const kept = normaliseFiles(draft)
  assert.equal(kept.language, 'cpp')
  assert.deepEqual(Object.keys(kept.files), ['lld/n2/a.cpp', 'lld/own/b.h', 'lld/n3/c.sql'])
  // Why: a document from before C++, or with a word nobody knows, is Python
  assert.equal(normaliseFiles({ files: {} }).language, 'python')
  assert.equal(normaliseFiles({ language: 'rust', files: {} }).language, 'python')
  assert.notEqual(filesFingerprint({ language: 'cpp', files: {}, notes: {} }), filesFingerprint({ language: 'python', files: {}, notes: {} }))
})

test('code parts get .cpp files, every other part the same file as in Python, and the judge is told the language', { skip: skipNoApi }, async () => {
  await withTools()
  const files = ensureFiles(empty, doc, blockOf, drawing, problem)
  const paths = Object.keys(files.files)
  assert.deepEqual(paths.map(displayName), ['link_server.cpp', 'links_db.sql', 'hot_links.yaml'].filter((name) => paths.map(displayName).includes(name)))
  assert.ok(paths.includes('lld/n2/link_server.cpp') && paths.includes('lld/n3/links_db.sql'))
  for (const path of paths) assert.match(path, LLD_CPP_PATH_REGEX)
  const text = files.files['lld/n2/link_server.cpp']
  assert.match(text, /#include "katta\.h"/)
  assert.match(text, /links_db/)
  assert.match(text, /^\/\/region Notes/)
  const plan = planFiles(doc, blockOf, files)
  const input = judgeInput(plan, drawing, files)
  assert.equal(input.language, 'cpp')
  assert.equal(input.canvas.parts.find((part) => part.id === 'link_server').file, 'link_server.cpp')
  // Why absent and not 'python': what is sent for Python must stay as it was
  assert.ok(!('language' in judgeInput(planFiles(doc, blockOf, { language: 'python', files: {}, notes: {} }), drawing, { language: 'python', files: {}, notes: {} })))
})

test('an unchanged C++ file follows the drawing, an edited one stays', { skip: skipNoApi }, async () => {
  await withTools()
  const files = ensureFiles(empty, doc, blockOf, drawing, problem)
  const more = { ...drawing, arrows: [...drawing.arrows, { from: 'n2', to: 'n5' }] }
  const path = 'lld/n2/link_server.cpp'
  assert.match(followDrawing(files, doc, blockOf, more, problem).files[path], /hot_links/)
  const edited = { ...files, files: { ...files.files, [path]: `${files.files[path]}\n// mine\n` } }
  assert.equal(followDrawing(edited, doc, blockOf, more, problem).files[path], edited.files[path])
  // what an edited file is offered instead: how to make and call the new part
  const note = startingTexts(planFiles(doc, blockOf, files).parts, more, problem, null, {}, 'cpp').noteOf('n2')
  assert.match(note.parts.hot_links.join('\n'), /Redis hot_links/)
})

test('own files are headers, may be called as a part is, and may not hide the library', () => {
  const plan = { parts: [{ path: 'lld/n2/link_server.cpp', stem: 'link_server', name: 'link_server.cpp' }] }
  const files = addOwnFile(empty, 'booking')
  assert.deepEqual(Object.keys(files.files), ['lld/own/booking.h'])
  assert.ok(isOwnFile('lld/own/booking.h'))
  assert.match(files.files['lld/own/booking.h'], /#pragma once/)
  assert.equal(ownNameProblem('link_server', plan, files), null)
  assert.match(ownNameProblem('katta', plan, files), /library/)
  assert.match(ownNameProblem('booking', plan, files), /already have booking\.h/)
  assert.deepEqual(Object.keys(renameOwnFile(files, 'lld/own/booking.h', 'rides').files), ['lld/own/rides.h'])
})

// Why: a client variable of that name would hide what the starting file calls
test('a part never gets a name that its C++ file already uses', () => {
  assert.notEqual(stemFor('Fail', 'server', new Set(), 'cpp'), 'fail')
  assert.equal(stemFor('Fail', 'server', new Set()), 'fail')
})

// a runner and a compiler that note what they were asked
const setup = (answer) => {
  const asked = []
  let stops = 0
  const runner = { call: async (message, onStep) => (asked.push(message), onStep?.({ done: 1 }), { verdict: 'Accepted' }), stop: () => stops++ }
  return { asked, stops: () => stops, call: createCompiledCall({ runner, compile: answer }) }
}

test('a run is compiled first and gets the programs; main.py needs none', async () => {
  const { asked, call } = setup(async (input) => (assert.deepEqual(input, { canvas: 'c', files: 'f' }), { ok: true, programs: { 'a.cpp': 1 } }))
  const steps = []
  assert.deepEqual(await call.call({ t: 'run', canvas: 'c', files: 'f' }, (at) => steps.push(at)), { verdict: 'Accepted' })
  // Why null between them: "Compiling" must not stay on the page while Python is still loading
  assert.deepEqual(steps, [{ compiling: true }, null, { done: 1 }])
  await call.call({ t: 'main', canvas: 'c' })
  assert.deepEqual(asked, [{ t: 'run', canvas: 'c', files: 'f', programs: { 'a.cpp': 1 } }, { t: 'main', canvas: 'c' }])
})

test('a file that does not compile is a Compile Error and nothing runs', async () => {
  const errors = [{ file: 'a.cpp', line: 3, column: 1, message: 'expected ;' }]
  const { asked, call } = setup(async () => ({ ok: false, errors }))
  const result = await call.call({ t: 'run' })
  assert.deepEqual(result, compileResult(errors))
  assert.equal(result.verdict, 'Compile Error')
  assert.deepEqual([result.errors[0].file, result.errors[0].line, result.errors[0].kind], ['a.cpp', 3, 'cpp'])
  assert.equal((await call.call({ t: 'send' })).ok, false)
  assert.deepEqual(asked, [])
})

test('Stop while compiling ends the wait at once and nothing runs after it; the next run works', async () => {
  let done
  const { asked, stops, call } = setup(() => new Promise((resolve) => (done = resolve)))
  const first = call.call({ t: 'run' })
  call.stop()
  await assert.rejects(first, { kind: 'stopped' })
  done({ ok: true, programs: {} })
  await new Promise((resolve) => setImmediate(resolve))
  assert.deepEqual([asked.length, stops()], [0, 1])
  const next = call.call({ t: 'run' })
  done({ ok: true, programs: {} })
  assert.equal((await next).verdict, 'Accepted')
})
