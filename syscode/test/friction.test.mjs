// What a first-time visitor tripped over: the bar under a full panel, the list of words, a press with an error, the words, zones and numbers
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import './alias.mjs'

const { PROBLEMS } = await import('../src/data/problems.js')
const { shownNumber } = await import('../src/problems/shown.js')
const { applyFilters, DEFAULTS } = await import('../src/problems/filters.js')
const { stopped } = await import('../src/engine/stopped.js')
const { PLAIN_WORDS, completer, wordsOf } = await import('../src/engine/words.js')
const { PARTS } = await import('../src/engine/parts.js')
const { readBench, wanted } = await import('../src/engine/files.js')
const { catalog } = await import('../src/canvas/catalog.js')

const read = (path) => readFileSync(new URL(`../src/${path}`, import.meta.url), 'utf8')

// Why: a full-screen result covered the bar, and a click on "Problem list" did nothing
test('a panel that fills the screen leaves the top bar free', () => {
  const css = read('problem/problem.css')
  const bar = Number(/\.ptop \{[^}]*height: (\d+)px/.exec(css)[1])
  assert.ok(Number(/\.panel\.max \{[^}]*inset: (\d+)px/.exec(css)[1]) >= bar)
})

// Why: the open list pushed the editor down, so the next click missed it
test('the list of words lies over the editor instead of pushing it down', () => {
  assert.match(read('engine/CodePanel.jsx'), /className="canuse over" onKeyDown=\{closeOnEscape\}/)
  assert.match(read('engine/engine.css'), /\.canuse\.over > \.canlist \{ position: absolute/)
  // "select all" after a press beside the lines stays in the code
  assert.match(read('code/Editor.jsx'), /closest\('\.cm-gutters'\)[^\n]*\n\s*event\.preventDefault\(\)\n\s*view\.current\.focus\(\)/)
})

// Why: with an error the buttons looked dead
test('a press with an error says where it is and that nothing was sent', () => {
  const files = [{ id: 't', kind: 'settings' }, { id: 'f', kind: 'code' }]
  const names = new Map([['t', 'Table'], ['f', 'Api']])
  const found = stopped([{ id: 't', line: 1, words: 'Bad setting' }, { id: 'f', line: 3, words: 'Python can\'t read this line.' }], files, names)
  assert.deepEqual([found.at.id, found.at.line], ['f', 3])
  assert.equal(found.words, 'Your code has an error (Api, line 3): Python can\'t read this line. Nothing was sent.')
  assert.match(stopped([{ id: 't', line: 1, words: 'Bad' }], files, names).words, /^A file of your design has an error \(Table, line 1\)/)
  assert.match(stopped([{ id: null, line: 0, words: 'No handler' }], files, names).words, /^Your design has something to put right: No handler\. Nothing was sent\.$/)
  const page = read('pages/EngineProblem.jsx')
  // nothing is sent before the errors are looked at, and the buttons stay pressable with one
  assert.ok(page.indexOf('if (wrong.length)') < page.indexOf('run.submit('))
  assert.doesNotMatch(page, /why = [^\n]*problems\.length/)
  assert.match(read('problem/ProblemBar.jsx'), /role="alert">\{notice\.words\}/)
})

// Why: things that work were in no list, so a reader could not know of them
test('the words list and "How to code" name what works', () => {
  const listed = PLAIN_WORDS.map(([, text, about]) => `${text} ${about}`).join('\n')
  for (const word of ['str(', 'int(', 'len(', 'sorted(', 'range(', 'isinstance(', 'now()', '503', 'message_id', '@on_message', 'try:']) assert.ok(listed.includes(word), word)
  assert.match(PLAIN_WORDS.find(([word]) => word === 'now')[2], /whole number.*since 1970/)
  assert.equal(new Set(PLAIN_WORDS.map(([word]) => word)).size, PLAIN_WORDS.length)
  const reads = [wordsOf('dynamodb'), wordsOf('dynamodb', { sort: 'number' }), wordsOf('sql_database', { table: { columns: { id: 'text' }, key: 'id' } })]
  for (const words of reads) for (const name of ['read', 'read_many']) assert.match(words.find(([word]) => word === name)[2], /newest=True/)
  // the judge refuses newest on these two
  for (const type of ['cache', 'search']) assert.ok(!wordsOf(type).some(([, , about]) => about.includes('newest=True')), type)
  const how = read('engine/HowToCode.jsx')
  for (const word of ['str(', 'newest=True)', 'now()', '503']) assert.ok(how.includes(word), word)
  const options = completer(() => [])({ pos: 2, explicit: true, state: { doc: { lineAt: () => ({ from: 0, text: 'st' }), toString: () => 'st' } } }).options
  assert.equal(options.filter((one) => one.label === 'str').length, 1)
})

// Why: no setting of a table said what a lost zone does to it
test('every database says what a lost zone does, by its settings', () => {
  const zone = (part, given = {}) => PARTS[part].zone(given)
  for (const part of ['key-value-store', 'wide-column-database']) assert.match(zone(part), /goes on/)
  assert.match(zone('document-database'), /takes over/)
  assert.match(zone('document-database', { replicas: 0 }), /10 minutes/)
  assert.match(zone('sql-database'), /5 minutes/)
  assert.match(zone('sql-database', { multi_az: true }), /90 seconds/)
  assert.match(zone('sql-database', { replicas: 1 }), /5 minutes.*does not take over/)
  assert.match(zone('sql-database', { engine: 'aurora' }), /10 minutes/)
  assert.match(zone('sql-database', { engine: 'aurora', replicas: 1 }), /30 seconds/)
  assert.match(zone('sql-database', { engine: 'dsql' }), /goes on/)
  assert.match(zone('search-engine'), /away/)
  assert.match(zone('search-engine', { nodes: 3 }), /goes on/)
  assert.match(zone('cache'), /comes back empty/)
  assert.match(zone('cache', { keeps_data: true }), /another copy takes over/)
  assert.match(read('engine/EngineCard.jsx'), /own\.zone\(given\)/)
})

// Why: 69 problems were numbered up to 84
test('problems are shown numbered without gaps, in the same order', () => {
  assert.deepEqual(PROBLEMS.map(shownNumber), PROBLEMS.map((_, i) => i + 1))
  const last = PROBLEMS.at(-1)
  const found = applyFilters(PROBLEMS, { ...DEFAULTS, q: `${PROBLEMS.length}. ${last.title}` }, { progress: {}, later: new Set(), companies: {} })
  assert.deepEqual(found.map((p) => p.slug), [last.slug])
  // a problem newer than this build keeps its own number
  assert.equal(shownNumber({ slug: 'not-here', number: 99 }), 99)
  // no page writes a problem's own number
  for (const path of ['problems/Row.jsx', 'problem/Drawer.jsx', 'problem/Description.jsx', 'problem/Verdict.jsx', 'pages/EngineProblem.jsx', 'pages/Problem.jsx', 'pages/Profile.jsx', 'pages/Plan.jsx']) {
    assert.doesNotMatch(read(path), /\{(?:[\w.]+\.)?number\}|Continue with \{next\}/, path)
  }
})

// Why: the open list hid the code, so a word could not be looked up with the code in sight
test('the list of words stands beside the code where there is room, and can be searched and closed', () => {
  const css = read('engine/engine.css')
  // beside: a column of its own on the right, and the code makes room for just that width, so nothing is covered
  assert.match(css, /@container codebench \(min-width: 760px\)/)
  const column = /--beside: 1;[^}]*right: 0;[^}]*width: (\d+)px/.exec(css)[1]
  assert.match(css, new RegExp(`\\.canuse\\.over\\[open\\] ~ \\.split-code \\{ margin-right: ${column}px`))
  const panel = read('engine/CodePanel.jsx')
  assert.match(panel, /type="search"[^>]*aria-label="Find a word"/)
  assert.match(panel, /No word has that\./)
  // over the code: a press outside and Escape close it, and the editor gets the keyboard back
  for (const part of [/addEventListener\('mousedown', press\)/, /addEventListener\('keydown', key\)/, /new Event\('takefocus'\)/]) assert.match(panel, part)
  assert.match(read('code/Editor.jsx'), /addEventListener\('takefocus', take\)/)
})

// Why: a design with a balancer, a server and a table opened the code screen on Balancer.yaml
test('the code screen opens on a file with code, and opens a part with only settings by itself for a line only', async () => {
  const { opensFile } = await import('../src/engine/stopped.js')
  const nodes = [['l', 'load-balancer'], ['s', 'server'], ['t', 'key-value-store']].map(([id, component]) => ({ id, component, pos: [0, 0, 0] }))
  const { files } = readBench({ doc: { v: 1, nodes, groups: [], edges: [] }, bench: { code: {}, settings: {} }, catalog, endpoints: [] })
  // what shows before the reader picks a file
  assert.equal(files[0].label, 'App.py')
  assert.equal(opensFile({ id: 'l', line: 0 }, files), false)
  assert.equal(opensFile({ id: 's', line: 0 }, files), true)
  // a line in a settings file is where the mistake is, so it is shown
  assert.equal(opensFile({ id: 'l', line: 2 }, files), true)
  assert.equal(opensFile({ id: 'gone', line: 2 }, files), false)
  const page = read('pages/EngineProblem.jsx')
  assert.match(page, /if \(opensFile\(\{ id, line \}, files\)\) return open\(id, line\)/)
  // ids are used again in a design that is copied in, so the file picked before is forgotten
  assert.match(page, /bench\.replace\(next\)\n(.*\/\/.*\n)? *setActive\(null\)/)
})

// Why: problems say p99 and the test asks for 95 of 100, which three readers took for a mistake
test('"How to code" says why the speed test asks for 95 of 100 where a problem says p99', () => {
  const how = read('engine/HowToCode.jsx')
  assert.match(how, /p99: 200 ms.*99 of 100.*real goal.*95 of 100 of the busiest second/)
})

// Why: a reader with object storage or a stream was told only of a queue, a topic or a clock
test('a function that nothing starts is told every part that can start it', () => {
  const nodes = [['n1', 'function', 'Api'], ['n2', 'function', 'Other']].map(([id, component, label]) => ({ id, component, label, pos: [0, 0, 0] }))
  const { files, made } = readBench({ doc: { v: 1, nodes, groups: [], edges: [] }, bench: { code: {}, settings: {} }, catalog, endpoints: [] })
  assert.match(wanted(files, made.drawing, made.names)[0].words, /Draw an arrow to it from a queue, a topic, a stream, object storage, an event bus, a workflow or a clock,/)
})

// Why: three readers thought the rename had failed, one took 8 copies for 8 processors, `take` did not say what success gives
test('the card and the words say what readers had to guess', async () => {
  const { nameFrom } = await import('../src/engine/drawing.js')
  const { renameWords, processorWords } = await import('../src/engine/parts.js')
  assert.equal(renameWords('orders', 'Table', nameFrom('orders')), 'Press Enter to rename')
  for (const typed of [null, 'Table', '']) assert.equal(renameWords(typed, 'Table', nameFrom(typed)), '')
  assert.match(read('engine/EngineCard.jsx'), /renameWords\(typed, name, nameFrom\(typed\)\)/)
  // The line keeps its room, or leaving the field moves the buttons before the click lands
  assert.match(read('engine/EngineCard.jsx'), /<p className="muted small" role="status">\{waits \|\| '\\u00a0'\}<\/p>/)

  const server = PARTS.server
  assert.equal(processorWords(server, { tasks: 8 }), '8 copies with 0.5 processors each: 4 together. The 2 processes of a copy share it.')
  assert.equal(processorWords(server, { cpu: 1024, processes: 1 }), '2 copies with 1 processor each: 2 together.')
  assert.equal(processorWords(server, { tasks: 1, cpu: 4096 }), '1 copy with 4 processors each, of which 2 processes can use 2: 2 together.')
  assert.equal(processorWords(PARTS.function, {}), '')
  assert.match(read('engine/EngineCard.jsx'), /processorWords\(own, given\)/)

  const take = wordsOf('dynamodb').find(([word]) => word === 'take')
  assert.match(take[2], /gives True \(also when 0 is left\), else False/)
  assert.match(read('engine/HowToCode.jsx'), /order_by=id/)
})
