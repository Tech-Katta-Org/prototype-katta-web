// The canvas and the code screen as the judge engine's drawing, and back
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { parse } from 'yaml'
import './alias.mjs'

const { fromDrawing } = await import('../src/engine/fromDrawing.js')
const { firstFile, labelled, pickedFile, readBench, shownFileOf, usableOf, wanted } = await import('../src/engine/files.js')
const { completer } = await import('../src/engine/words.js')
const { madeFor, nameFrom, namesOf, placeOf, renamed, stillTrue, toDrawing } = await import('../src/engine/drawing.js')
const { handler, starterOf } = await import('../src/engine/starter.js')
const { VERSIONS } = await import('../src/engine/versions.js')
const { catalog } = await import('../src/canvas/catalog.js')
const { copyOf } = await import('../src/canvas/copy.js')
const { PROBLEMS } = await import('../src/data/problems.js')

const callers = [{ id: 'app', name: 'App' }]
const folder = new URL('../src/engine/solutions/', import.meta.url)
const solutions = readdirSync(folder).map((name) => [name.replace('.yaml', ''), parse(readFileSync(new URL(name, folder), 'utf8'))])
// the order of the arrows says nothing
const sorted = (arrows = {}) => Object.fromEntries(Object.entries(arrows).map(([from, to]) => [from, to.map((one) => (typeof one === 'string' ? one : JSON.stringify(one))).sort()]))
const same = (a, b) => assert.deepEqual({ ...a, arrows: sorted(a.arrows) }, { ...b, arrows: sorted(b.arrows) })

test('every problem has our design and its version', () => {
  // a further design of a problem is <slug>--<name>.yaml
  assert.deepEqual(solutions.map(([name]) => name).filter((name) => !name.includes('--')).sort(), Object.keys(VERSIONS).sort())
  assert.deepEqual(solutions.map(([name]) => name.split('--')[0]).filter((slug) => !(slug in VERSIONS)), [])
  assert.deepEqual(PROBLEMS.map((p) => p.slug).filter((slug) => !(slug in VERSIONS)), [])
})

test('our design goes to the canvas and comes back to the judge unchanged', () => {
  for (const [slug, design] of solutions) {
    const { doc, ...bench } = fromDrawing(design, callers)
    // as the editor keeps it
    const { made } = readBench({ doc: copyOf(doc), bench, catalog, endpoints: [] })
    assert.deepEqual(made.problems, [], slug)
    same(made.drawing, { boxes: design.boxes, arrows: design.arrows, code: design.code })
  }
})

test('servers behind a balancer and a CDN come back as they were', () => {
  const design = {
    boxes: { Front: { type: 'cdn' }, Door: { type: 'load_balancer' }, App: { type: 'server', tasks: 3 }, Db: { type: 'sql_database', tables: { items: { columns: { id: 'text' }, key: 'id' } } }, Pictures: { type: 's3' } },
    arrows: { Front: [{ to: 'Door', path: '/items/*', keep_for: 5 }, { to: 'Pictures', path: '/pictures/*', keep_for: 60 }, { to: 'Door', path: '/*' }], App: ['Db', 'Pictures'] },
    code: { App: '@router.get("/items/{id}")\ndef item(id):\n    return Db.read(id)\n' },
  }
  const { doc, ...bench } = fromDrawing(design, callers)
  const { made } = readBench({ doc, bench, catalog, endpoints: [] })
  assert.deepEqual(made.problems, [])
  same(made.drawing, design)
})

const node = (id, component, label) => ({ id, component, pos: [0, 0, 0], ...(label && { label }) })
const drawn = (nodes, edges = []) => ({ v: 1, nodes, groups: [], edges: edges.map(([from, to]) => ({ from, to })) })

test('names in code are words, and two parts never share one', () => {
  assert.equal(nameFrom('short links'), 'ShortLinks')
  assert.equal(nameFrom('2nd cache!'), 'ndCache')
  const doc = drawn([node('n1', 'client'), node('n2', 'function'), node('n3', 'function'), node('n4', 'key-value-store', 'short links'), node('n5', 'cache', 'web')])
  assert.deepEqual([...namesOf(doc, catalog).values()], ['Api', 'Api2', 'ShortLinks', 'Web'])
  // naming them again changes nothing
  assert.deepEqual([...namesOf(labelled(doc, catalog), catalog).values()], ['Api', 'Api2', 'ShortLinks', 'Web'])
})

test('a part that only passes requests on is looked through', () => {
  const doc = drawn([node('n1', 'function'), node('n2', 'external-service'), node('n3', 'key-value-store')], [['n1', 'n2'], ['n2', 'n3'], ['n2', 'n1']])
  const { drawing, problems } = toDrawing({ doc, bench: { code: {}, settings: {} }, catalog })
  assert.deepEqual(problems, [])
  assert.deepEqual(drawing.arrows, { Api: ['Table'] })
})

test('a part the judge can not run is named, and the rest still goes', () => {
  const { drawing, problems } = toDrawing({ doc: drawn([node('n1', 'function'), node('n2', 'graph-database')]), bench: { code: {}, settings: {} }, catalog })
  assert.equal(problems[0].id, 'n2')
  assert.match(problems[0].words, /can't run/)
  assert.deepEqual(Object.keys(drawing.boxes), ['Api'])
})

test('a message of the judge finds its part and line', () => {
  const names = new Map([['n1', 'Api'], ['n2', 'Api2']])
  assert.deepEqual(placeOf('Api line 12 (together): takes only writes', names), { id: 'n1', line: 12, words: 'Takes only writes' })
  assert.equal(placeOf('Api2 line 3: x', names).id, 'n2')
  assert.deepEqual(placeOf('no answer', names), { id: null, line: 0, words: 'No answer' })
})

test('a new name reaches the code, but not texts and not other words', () => {
  const code = { n1: 'Orders.read(id)\nMyOrders.read("Orders.x", Orders)\nx = "Orders"\n' }
  assert.equal(renamed(code, new Map([['Orders', 'Sales']])).n1, 'Sales.read(id)\nMyOrders.read("Orders.x", Orders)\nx = "Orders"\n')
  // two parts that change places
  assert.equal(renamed({ a: 'A.read(1)\nB.read(2)' }, new Map([['A', 'B'], ['B', 'A']])).a, 'B.read(1)\nA.read(2)')
})

test('a second function is not offered an address that has its handler', () => {
  const endpoints = [{ key: 'GET /a', title: 'Read a', method: 'GET', path: '/a' }, { key: 'GET /b', title: 'Read b', method: 'GET', path: '/b' }]
  const doc = drawn([node('n1', 'function'), node('n2', 'function')])
  const { files } = readBench({ doc, bench: { code: { n2: handler(endpoints[1]) }, settings: {} }, catalog, endpoints })
  assert.match(files[0].text, /"\/a"/)
  assert.doesNotMatch(files[0].text, /"\/b"/)
  assert.match(starterOf({ node: doc.nodes[0], doc, catalog, endpoints: [], written: [] }), /on_message/)
})

test('code that names a part finds the arrow or the part that is missing', async () => {
  const { wanted } = await import('../src/engine/files.js')
  const doc = drawn([node('n1', 'function'), node('n2', 'key-value-store', 'Orders'), node('n3', 'key-value-store', 'Keys')], [['n1', 'n3']])
  const text = 'STEPS = ["a"]\n# Old.read(1)\nKeys.read(id)\nOrders.read(id)\nOrders.save(id, {})\nUsers.save(id, {})\nSTEPS.index("a")\nx = "Gone.read(1)"\n'
  const { files, made } = readBench({ doc, bench: { code: { n1: text }, settings: {} }, catalog, endpoints: [] })
  assert.deepEqual(
    wanted(files, made.drawing, made.names).map(({ line, fix }) => [line, fix]),
    [[4, { arrow: ['n1', 'n2'] }], [6, { part: 'Users', from: 'n1' }]],
  )
})

test('the bench keeps code and settings, and a new part never opens with an old one\'s', async () => {
  const kept = new Map()
  globalThis.localStorage = { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, String(v)) }
  const { createBench } = await import('../src/backend/benches.js')
  const timers = { setTimeout: () => 0, clearTimeout() {} }
  const bench = createBench('x', timers)
  bench.write('n1', 'a = 1')
  bench.set('n1', 'timeout', 60)
  assert.equal(bench.getState().saved, false)
  bench.flush()
  const again = createBench('x', timers)
  assert.deepEqual([again.getState().code, again.getState().settings], [{ n1: 'a = 1' }, { n1: { timeout: 60 } }])
  again.added('n2', 'n1')
  assert.deepEqual(again.getState().settings.n2, { timeout: 60 })
  again.added('n1')
  assert.deepEqual(Object.keys(again.getState().code), ['n2'])
  delete globalThis.localStorage
})

test('the tables of a SQL database are offered by name, and a missing arrow to it is found', () => {
  const nodes = [node('n1', 'function'), node('n2', 'sql-database')]
  const code = { n1: '@router.get("/items/{id}")\ndef item(id):\n    return Db.items.read(id)\n', n2: 'items: {columns: {id: text}, key: id}\n' }
  const read = (edges) => readBench({ doc: drawn(nodes, edges), bench: { code, settings: {} }, catalog, endpoints: [] })
  const joined = read([['n1', 'n2']])
  assert.deepEqual(usableOf('n1', joined.made.drawing, joined.made.names), [{ name: 'Db.items', type: 'sql_database', table: joined.made.drawing.boxes.Db.tables.items }, { name: 'Db', type: 'sql_database', tables: joined.made.drawing.boxes.Db.tables }])
  // the reader's own SQL is offered on the database itself
  const line = 'rows = Db.'
  const offered = completer(() => usableOf('n1', joined.made.drawing, joined.made.names))({ pos: line.length, state: { doc: { lineAt: () => ({ from: 0, text: line }) } } })
  assert.deepEqual(offered.options.map((one) => one.label), ['items', 'sql', 'sql'])
  assert.match(offered.options[1].apply, /^sql\("SELECT \* FROM items WHERE id = :id", id=id\)$/)
  assert.deepEqual(wanted(joined.files, joined.made.drawing, joined.made.names), [])
  const apart = read([])
  assert.deepEqual(wanted(apart.files, apart.made.drawing, apart.made.names).map((one) => one.fix), [{ arrow: ['n1', 'n2'] }])
})

test('every part the judge runs has a file, and its settings read back as they are', async () => {
  const { readSettings, settingsText } = await import('../src/engine/settingsFile.js')
  const { BY_SERVICE, PARTS, fileOf, partOf } = await import('../src/engine/parts.js')
  // each option, and both ends of each number
  for (const [block, part] of [...Object.entries(PARTS), ...Object.entries(BY_SERVICE)])
    for (const setting of part.settings.filter((one) => one.kind !== 'part'))
      for (const value of setting.kind === 'whole' ? [setting.min, setting.max] : setting.options.map(([one]) => one)) {
        const text = settingsText({ id: 'n1', part, name: 'It', title: block, given: { [setting.key]: value } })
        const read = readSettings({ id: 'n1', part, text })
        assert.deepEqual([read.problems, read.settings[setting.key]], [[], value], `${block} ${setting.key}`)
      }
  for (const [slug, design] of solutions) {
    const { doc, ...bench } = fromDrawing(design, callers)
    const { files } = readBench({ doc, bench, catalog, endpoints: [] })
    assert.deepEqual(files.map((one) => one.id).sort(), doc.nodes.filter((one) => partOf(catalog, one.component)).map((one) => one.id).sort(), slug)
    const plain = files.filter((one) => one.kind === 'settings')
    assert.ok(plain.every((one) => !fileOf(partOf(catalog, doc.nodes.find((n) => n.id === one.id).component))))
    // typed as it stands, the drawing says the same but for defaults written out
    const typed = readBench({ doc, bench: { ...bench, code: { ...bench.code, ...Object.fromEntries(plain.map((one) => [one.id, one.text])) } }, catalog, endpoints: [] })
    assert.deepEqual(typed.made.problems, [], slug)
    for (const { id } of plain) for (const [key, value] of Object.entries(bench.settings[id] ?? {})) assert.deepEqual(typed.settings[id][key], value, `${slug} ${id} ${key}`)
  }
})

// Why: a beginner pasted the function's code into the settings of a store that had the id of a deleted one
test('"Code" opens the function, also after a store was looked at and the drawing was cleared', () => {
  const filesOf = (nodes) => readBench({ doc: drawn(nodes), bench: { code: {}, settings: {} }, catalog, endpoints: [] }).files
  const firstOf = (nodes) => firstFile(filesOf(nodes), drawn(nodes), catalog)?.id
  const before = [node('n1', 'function'), node('n2', 'sql-database')]
  const looked = pickedFile(filesOf(before), 'n2')
  assert.equal(shownFileOf(filesOf(before), { ...looked, first: firstOf(before) }), 'n2')
  // leaving the code screen forgets the look; the new drawing uses n2 again, for a store
  const after = [node('n2', 'key-value-store'), node('n3', 'function')]
  assert.equal(shownFileOf(filesOf(after), { peek: null, active: looked.active, first: firstOf(after) }), 'n3')
  // also when the function was the one picked: its id is now a store's
  const coded = pickedFile(filesOf([node('n1', 'function'), node('n2', 'function')]), 'n2')
  assert.equal(shownFileOf(filesOf(after), { peek: null, active: coded.active, first: firstOf(after) }), 'n3')
  // a code file that was picked is the one to come back to
  const two = [node('n1', 'function'), node('n2', 'function')]
  assert.equal(shownFileOf(filesOf(two), { ...pickedFile(filesOf(two), 'n2'), first: 'n1' }), 'n2')
})

test('Python in a file that holds no code is told where it belongs', () => {
  const code = '\n@router.get("/a")\ndef a():\n    return {}\n'
  const nodes = [node('n1', 'function'), node('n2', 'key-value-store', 'Areas'), node('n3', 'sql-database')]
  for (const [id, file, what] of [['n2', 'Areas.yaml', 'settings'], ['n3', 'Db.yaml', 'tables']]) {
    const { made } = readBench({ doc: drawn(nodes), bench: { code: { [id]: code }, settings: {} }, catalog, endpoints: [] })
    const said = made.problems.filter((one) => one.id === id)
    assert.deepEqual(said, [{ id, line: 2, words: `This is Python, and ${file} holds only the ${what} of ${file.replace('.yaml', '')}. Write your code in Api.py.` }])
  }
  // a setting that is only mistyped keeps its own words
  const { made } = readBench({ doc: drawn(nodes), bench: { code: { n2: 'sort: nobody' }, settings: {} }, catalog, endpoints: [] })
  assert.match(made.problems[0].words, /"sort" can be/)
})

test('a settings file says what is wrong on its line, and names the second queue', () => {
  const nodes = [node('n1', 'cache'), node('n2', 'queue'), node('n3', 'queue', 'Failed')]
  const read = (code) => readBench({ doc: drawn(nodes), bench: { code, settings: {} }, catalog, endpoints: [] })
  const bad = read({ n1: 'copies: 99\nsize: 3\n' })
  assert.deepEqual(bad.made.problems.map(({ id, line }) => [id, line]), [['n1', 1], ['n1', 2]])
  assert.match(bad.made.problems[0].words, /1 to 6/)
  const good = read({ n1: 'copies: 3\nkeeps_data: yes\n', n2: 'after_tries: 4\nthen: Failed # the second\n' })
  assert.deepEqual(good.made.problems, [])
  assert.deepEqual(good.made.drawing.boxes, { Cache: { type: 'cache', copies: 3, keeps_data: true }, Queue: { type: 'sqs', after_tries: 4, then: 'Failed' }, Failed: { type: 'sqs' } })
  assert.equal(renamed({ n2: 'then: Failed # the second\n' }, new Map([['Failed', 'Lost']])).n2, 'then: Lost # the second\n')
  assert.equal(read({ n1: 'copies: [\n' }).made.problems.length, 1)
})

// Why: an agent playing a new reader lost runs to sizes the cloud does not sell, and to words that did not fit the table
test('a server gets only memory that goes with its processor, and it follows a new one', async () => {
  const { followers, optionsOf, PARTS } = await import('../src/engine/parts.js')
  const { settings } = PARTS.server
  const memory = settings.find((one) => one.key === 'memory')
  assert.deepEqual(optionsOf(memory, { cpu: 4096 }).map(([value]) => value), [8192])
  assert.deepEqual(followers(PARTS.server, { cpu: 2048 }), [['memory', 4096]])
  assert.deepEqual(followers(PARTS.server, { cpu: 256, memory: 8192 }), [['memory', 2048]])
  assert.deepEqual(followers(PARTS.server, { cpu: 1024, memory: 4096 }), [])
  assert.deepEqual(followers(undefined, {}), [])
  // a database: only the sizes its kind has, and never a silent jump to the biggest one
  const size = PARTS['sql-database'].settings.find((one) => one.key === 'size')
  const sizes = (engine) => optionsOf(size, { engine }).map(([value]) => value)
  assert.ok(sizes(undefined).includes('db.t4g.small') && !sizes('aurora').includes('db.t4g.small') && sizes('aurora').includes('db.t4g.large'))
  assert.deepEqual(sizes('dsql'), [''])
  assert.deepEqual(followers(PARTS['sql-database'], { engine: 'aurora', size: 'db.t4g.small' }), [['size', '']])
})
// Why: Memory went from 1024 to 2048 MB without a word when Processor was changed
test('a setting that changes another says so', async () => {
  const { followedWords, PARTS } = await import('../src/engine/parts.js')
  assert.equal(followedWords(PARTS.server, { cpu: 512 }, 'cpu', 1024), 'Memory, MB changed from 1024 to 2048, to go with this choice.')
  assert.equal(followedWords(PARTS['sql-database'], { size: 'db.t4g.small' }, 'engine', 'aurora'), 'Size changed from 2 GB, 2 processors, 225 connections to Smallest, to go with this choice.')
  assert.equal(followedWords(PARTS.server, { cpu: 1024, memory: 4096 }, 'cpu', 2048), '')
})

// Why: connections alone did not say which size carries more load; the judge counts the processors (2, or 4 with 32 GB)
test('the size of a database is explained by its processors too', async () => {
  const { PARTS } = await import('../src/engine/parts.js')
  assert.match(PARTS['sql-database'].settings.find((one) => one.key === 'size').hint, /2 up to 16 GB, 4 with 32 GB/)
})

// Why: the judge said the same missing part for a later line, and one mistake read as two
test('a missing part is listed once, also when the judge names another line', async () => {
  const { withFound } = await import('../src/engine/files.js')
  const ours = [{ id: 'a', line: 2, words: 'Your design has no part called Book.' }]
  const theirs = [{ id: 'a', line: 9, words: 'Your design has no part called Book' }, { id: 'a', line: 11, words: 'There is no .read() here' }]
  assert.deepEqual(withFound(ours, theirs), [ours[0], theirs[1]])
})

test('the words beside the code fit the table they are for', async () => {
  const { wordsOf } = await import('../src/engine/words.js')
  const texts = (type, shape) => wordsOf(type, shape).map(([, text]) => text)
  assert.ok(texts('dynamodb', { sort: 'number' }).includes('read(key, sort)'))
  assert.deepEqual(wordsOf('dynamodb', { split: 10 }).map(([word]) => word), ['add', 'read_total'])
  const votes = texts('sql_database', { table: { columns: { poll: 'text', person: 'text', choice: 'text' }, key: ['poll', 'person'] } })
  assert.ok(votes.includes('read(poll, person)') && votes.some((text) => text.startsWith('read_many({"poll": poll}')))
})
test('Tidy up puts every part after the last one that calls it, and leaves zones alone', async () => {
  const { tidied } = await import('../src/canvas/tidy.js')
  const node = (id, component = 'server') => ({ id, component, pos: [0, 0, 0] })
  const nodes = [node('db'), node('app'), node('who', 'client'), node('queue')]
  const edges = [['who', 'app'], ['app', 'db'], ['app', 'queue'], ['queue', 'app'], ['who', 'db']].map(([from, to]) => ({ from, to }))
  const at = Object.fromEntries(tidied({ v: 1, nodes, groups: [], edges }).doc.nodes.map((n) => [n.id, n.pos]))
  assert.ok(at.who[0] < at.app[0] && at.app[0] < at.db[0] && at.db[0] === at.queue[0] && at.db[2] !== at.queue[2])
  const zoned = { v: 1, nodes, groups: [{ id: 'g1' }], edges }
  assert.equal(tidied(zoned).doc, zoned)
})
// Why: before the first arrow all parts got one line, and every longer arrow drawn after it ran over the parts between
test('Tidy up leaves no part under an arrow between two others', async () => {
  const { tidied } = await import('../src/canvas/tidy.js')
  const { NODE_W } = await import('@renovate/canvas/geometry.js')
  const nodes = ['who', 'web', 'app', 'db', 'queue', 'worker'].map((id, i) => ({ id, component: i ? 'server' : 'client', pos: [0, 0, 0] }))
  const edges = [['who', 'web'], ['web', 'app'], ['app', 'db'], ['app', 'queue'], ['queue', 'worker'], ['worker', 'db'], ['who', 'db']].map(([from, to]) => ({ from, to }))
  const pos = (doc) => new Map(doc.nodes.map((n) => [n.id, [n.pos[0], n.pos[2]]]))
  const at = pos(tidied({ v: 1, nodes, groups: [], edges }).doc)
  for (const { from, to } of edges)
    for (const [id, [x, z]] of at) {
      if (id === from || id === to) continue
      const [[ax, az], [bx, bz]] = [at.get(from), at.get(to)]
      const along = Math.min(1, Math.max(0, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2)))
      assert.ok(Math.hypot(ax + along * (bx - ax) - x, az + along * (bz - az) - z) > NODE_W / 2, `${from} to ${to} runs over ${id}`)
    }
  assert.equal(new Set([...at.values()].map(String)).size, nodes.length)
  assert.equal(new Set([...pos(tidied({ v: 1, nodes, groups: [], edges: [] }).doc).values()].map(([, z]) => z)).size, 2)
})
// Why: the judge spoke of "Work", a name nobody had written, as soon as a second function was added
test('a second function says in plain words that nothing starts it yet', () => {
  const endpoints = [{ key: 'GET /x', method: 'GET', path: '/x', title: 'Look', request: [], errors: [], response: { status: 200, rows: [] } }]
  const nodes = [['n1', 'function', 'Api'], ['n2', 'function', 'Other'], ['n3', 'queue', 'Jobs']].map(([id, component, label], i) => ({ id, component, label, pos: [i * 10, 0, 0] }))
  const found = (edges) => {
    const { files, made } = readBench({ doc: { v: 1, nodes, groups: [], edges }, bench: { code: {}, settings: {} }, catalog, endpoints })
    return wanted(files, made.drawing, made.names).map(({ id, words }) => [id, words.split('.')[0]])
  }
  assert.deepEqual(found([]), [['n2', 'Nothing starts Other yet']])
  assert.deepEqual(found([{ from: 'n3', to: 'n2' }]), [])
})

// Before: a reader who drew a function and needed a server had to delete it, and lost all its code
test('a function turned into a server keeps its code, its name and its arrows', async () => {
  const { turnInto } = await import('../src/canvas/actions.js')
  let doc = { v: 2, nodes: [{ id: 'a', component: 'function', label: 'Payouts', pos: [0, 0, 0] }, { id: 'b', component: 'sql-database', pos: [3, 0, 0] }], edges: [{ from: 'a', to: 'b' }] }
  const editor = { commit: (change) => { doc = change(doc).doc }, seal() {} }
  const code = 'def helper():\n    return 1\n'
  const bench = { code: { a: code }, settings: {} }
  turnInto(editor, 'a', 'server')
  const { drawing } = toDrawing({ doc, bench, catalog })
  assert.equal(drawing.boxes.Payouts.type, 'server')
  assert.equal(drawing.code.Payouts, code)
  assert.deepEqual(drawing.arrows.Payouts, ['Db'])
})

// Before: "DSQL has no machines of yours; remove multi_az", a word that stands nowhere on the page
test('what a database without machines has no use for is not sent', () => {
  const doc = { v: 2, nodes: [{ id: 'b', component: 'sql-database', pos: [3, 0, 0] }], edges: [] }
  const made = (engine) => toDrawing({ doc, bench: { code: {}, settings: { b: { engine, multi_az: true, replicas: 1, size: 'db.t4g.large' } } }, catalog }).drawing.boxes.Db
  assert.deepEqual([made('aurora').multi_az, made('aurora').replicas, made('aurora').size], [true, 1, 'db.t4g.large'])
  const { type, engine, multi_az, replicas, size } = made('dsql')
  assert.deepEqual({ type, engine, multi_az, replicas, size }, { type: 'sql_database', engine: 'dsql', multi_az: undefined, replicas: undefined, size: undefined })
})

// every handler that a text has, as "GET /x"
const addressesIn = (text) => [...text.matchAll(/^@router\.(\w+)\("([^"]+)"/gm)].map(([, method, path]) => `${method.toUpperCase()} ${path}`)
const addressOf = (e) => `${e.method} ${e.path}`
// one function for each caller, each with an arrow from its caller's own client, straight or through a part that passes requests on
const perCaller = (callers, between, order = callers) => {
  const clients = callers.map((c, i) => ({ ...node(`c${i}`, 'client'), app: c.id }))
  const own = order.map((c) => node(`f${callers.indexOf(c)}`, between === 'load-balancer' ? 'server' : 'function', `For${callers.indexOf(c)}`))
  const middle = between ? callers.map((_, i) => node(`m${i}`, between)) : []
  const edges = callers.flatMap((_, i) => (between ? [[`c${i}`, `m${i}`], [`m${i}`, `f${i}`]] : [[`c${i}`, `f${i}`]]))
  return drawn([...clients, ...own, ...middle], edges)
}

// Why: with two functions the first opened with every address of the problem, and the second said that nothing starts it
test('every problem with more than one caller gives each function its callers\' addresses, none twice and none lost', async () => {
  const { getProblem } = await import('../src/backend/local.js')
  let seen = 0
  for (const { slug } of PROBLEMS) {
    const { callers, endpoints } = (await getProblem(slug)).description
    // each address says who calls it, or no function could be given it
    for (const e of endpoints) assert.ok(e.calledById?.some((id) => callers.some((c) => c.id === id)), `${slug} ${addressOf(e)}`)
    if (callers.length < 2) continue
    seen++
    for (const between of [null, 'api-gateway', 'load-balancer', 'cdn'])
      for (const order of [callers, [...callers].reverse()]) {
        const doc = perCaller(callers, between, order)
        const { files } = readBench({ doc, bench: { code: {}, settings: {} }, catalog, endpoints })
        const given = new Map(files.filter((file) => file.kind === 'code').map((file) => [file.id, addressesIn(file.text)]))
        assert.deepEqual([...given.values()].flat().sort(), endpoints.map(addressOf).sort(), `${slug} ${between}`)
        for (const e of endpoints) {
          // the first function in the drawing among those that a caller of this address points at
          const first = order.find((c) => e.calledById.includes(c.id))
          assert.ok(given.get(`f${callers.indexOf(first)}`).includes(addressOf(e)), `${slug} ${between} ${addressOf(e)}`)
        }
      }
  }
  assert.ok(seen > 40)
})

const two = {
  callers: [{ id: 'checkout' }, { id: 'merchant' }],
  endpoints: [['POST', 'checkout'], ['GET', 'merchant']].map(([method, by]) => ({ key: `${method} /x`, title: `${method} x`, method, path: '/x', calledById: [by] })),
}
const texts = (doc, code = {}) => Object.fromEntries(readBench({ doc, bench: { code, settings: {} }, catalog, endpoints: two.endpoints }).files.map((file) => [file.id, file]))

test('an address that no arrow gives to a function goes to the first, and moves when its caller\'s arrow is drawn', () => {
  const doc = perCaller(two.callers)
  const alone = texts({ ...doc, edges: [doc.edges[0]] })
  assert.deepEqual([addressesIn(alone.f0.text), addressesIn(alone.f1.text)], [['POST /x', 'GET /x'], []])
  const none = texts({ ...doc, edges: [] })
  assert.deepEqual(addressesIn(none.f0.text), ['POST /x', 'GET /x'])
  const both = texts(doc)
  assert.deepEqual([addressesIn(both.f0.text), addressesIn(both.f1.text)], [['POST /x'], ['GET /x']])
})

test('text that the reader has touched never changes, and its addresses are not given again', () => {
  const mine = `${handler(two.endpoints[0])}\n\n\n${handler(two.endpoints[1])}\n`
  const files = texts(perCaller(two.callers), { f0: mine })
  assert.equal(files.f0.text, mine)
  assert.deepEqual(addressesIn(files.f1.text), [])
  // a touched file that left both out: the other function gets its caller's, and the one no function takes this way
  assert.deepEqual(addressesIn(texts(perCaller(two.callers), { f0: 'x = 1\n' }).f1.text), ['POST /x', 'GET /x'])
})

test('a function that a caller points at is told which file has the address, not to draw a queue', () => {
  const doc = perCaller(two.callers)
  const mine = `${handler(two.endpoints[0])}\n\n\n${handler(two.endpoints[1])}\n`
  const { files, made } = readBench({ doc, bench: { code: { f0: mine }, settings: {} }, catalog, endpoints: two.endpoints })
  const [{ id, words }] = wanted(files, made.drawing, made.names)
  assert.equal(id, 'f1')
  assert.equal(words, 'For1 has no address yet: For0.py already has GET /x. To answer here, move that code to For1.py.')
})

// Why: the list showed "Yes, in text" and no reader could see that there are two orders
test('the two orders of a table differ from the first word, and the hint says what they mean', async () => {
  const { PARTS } = await import('../src/engine/parts.js')
  const sort = PARTS['key-value-store'].settings.find((one) => one.key === 'sort')
  assert.deepEqual(sort.options, [['', 'No'], ['text', 'Text order'], ['number', 'Number order']])
  assert.match(sort.hint, /"10" comes before "9"/)
  const css = readFileSync(new URL('../src/engine/engine.css', import.meta.url), 'utf8')
  assert.match(css, /\.card\.settings \.row:has\(> select\) \{ flex-direction: column/)
  assert.match(css, /\.card\.settings \.row > select \{ width: 100% \}/)
})

// Why: errors of a function stayed on screen after its database's tables were repaired in another file
test('a finding of the judge is dropped when what it was read against changes', () => {
  const made = (tables, api = 'a\nb', other = 'x') => ({ names: new Map([['n1', 'Api'], ['n2', 'Other'], ['n3', 'Db']]), drawing: { boxes: { Db: { type: 'sql_database', tables } }, arrows: { Api: ['Db'] }, code: { Api: api, Other: other } } })
  const before = made({ items: {} })
  const found = [{ id: 'n1', line: 2, words: 'table items has no column day' }, { id: 'n3', line: 0, words: 'key names 1 or 2' }, { id: 'n1', line: 0, words: 'it has no handler yet' }].map((one) => madeFor(one, before))
  const left = (now) => stillTrue(found, now).map((one) => one.words)
  assert.deepEqual(stillTrue(found, before)[0], { id: 'n1', line: 2, words: 'table items has no column day' })
  // the tables file changed: nothing stays, in the function's file or the database's
  assert.deepEqual(left(made({ items: { columns: { day: 'text' } } })), [])
  // typing in another function's file takes nothing away
  assert.equal(left(made({ items: {} }, 'a\nb', 'y')).length, 3)
  // a change in the file itself keeps only what is about an unchanged line, or about a part
  assert.deepEqual(left(made({ items: {} }, 'a2\nb')), ['table items has no column day', 'key names 1 or 2'])
})

// Why: a reader wrote a key of three columns and had to redesign; the limit must be said where tables are explained
test('where tables are explained, a key is said to take one or two columns', () => {
  const page = readFileSync(new URL('../src/engine/HowToCode.jsx', import.meta.url), 'utf8')
  assert.match(page, /key names one or two columns; if you need three, join two values into one column/)
  const file = readFileSync(new URL('../src/engine/starter.js', import.meta.url), 'utf8')
  assert.match(file, /key of one or two columns\.\n# If you need three, join two values into one column\./)
})

// Why: "Amazon Aurora" from the list was a plain PostgreSQL until somebody looked at its card
test('Aurora and DSQL from the list of parts start as what they are called', async () => {
  const { STARTS, partOf } = await import('../src/engine/parts.js')
  const { createBench } = await import('../src/backend/benches.js')
  const bench = createBench('starts', { setTimeout: () => 0, clearTimeout: () => {} })
  bench.set('n1', 'size', 'db.r6g.large')
  for (const [component, engine] of [['aws.aurora', 'aurora'], ['aws.aurora-dsql', 'dsql'], ['aws.rds', undefined]]) {
    assert.equal(partOf(catalog, component).type, 'sql_database')
    bench.added('n1', null, STARTS[component])
    assert.deepEqual(bench.getState().settings.n1, engine && { engine })
    const doc = { v: 2, nodes: [{ id: 'n1', component, label: 'Db', pos: [0, 0, 0] }], edges: [] }
    assert.equal(toDrawing({ doc, bench: bench.getState(), catalog }).drawing.boxes.Db.engine, engine)
  }
  bench.added('n1', null, STARTS['aws.aurora'])
  bench.added('n2', 'n1')
  assert.deepEqual(bench.getState().settings.n2, { engine: 'aurora' })
})

// Why: 150 copies became 40 without a word
test('a number that is too large or too small says what the most and the least are', async () => {
  const { cutWords } = await import('../src/engine/parts.js')
  assert.deepEqual([150, 40, 0, NaN].map((n) => cutWords(n, { min: 1, max: 40 })), ['At most 40 here', '', 'At least 1 here', ''])
})

// Why: a deleted object storage part was offered back as "Add the table"
test('a missing part is added as the kind the code points to, or just as a part', async () => {
  const { wanted } = await import('../src/engine/files.js')
  const doc = drawn([node('n1', 'function')], [])
  const text = 'Files.save(id, {})\nFiles.read(id)\nPages.save(id, {}, forget_after=60)\nUploads.save(id, {})\nUploads.link(id, "upload")\nUsers.save(id, {})\n'
  const { files, made } = readBench({ doc, bench: { code: { n1: text }, settings: {} }, catalog, endpoints: [] })
  assert.deepEqual(wanted(files, made.drawing, made.names).map(({ fix }) => [fix.part, fix.kind]),
    [['Files', 'object-storage'], ['Pages', 'cache'], ['Uploads', 'object-storage'], ['Users', undefined]])
})

// Why: only_if_new works on a cache, and the list beside the code did not say so
test('the words of a cache say what else its save and read take', async () => {
  const { wordsOf } = await import('../src/engine/words.js')
  const said = Object.fromEntries(wordsOf('cache').map(([word, , about]) => [word, about]))
  assert.match(said.save, /only_if_new=True/)
  assert.match(said.read, /remember=60/)
})

// Why: a rule said "checked for not_found, own_code, already_joined in this order" and the comments showed another
test('the comments of a handler list its errors in the order a rule names', async () => {
  const { getProblem } = await import('../src/backend/local.js')
  const listed = async (slug, path) => {
    const { endpoints, rules } = (await getProblem(slug)).description
    const e = endpoints.find((one) => `${one.method} ${one.path}` === path)
    const doc = drawn([node('n1', 'client'), node('n2', 'function')])
    const { files } = readBench({ doc, bench: { code: {}, settings: {} }, catalog, endpoints: [e], rules })
    return [...files[0].text.matchAll(/# fail\(\d+, "(\w+)"\)/g)].map(([, code]) => code)
  }
  assert.deepEqual(await listed('cash-app-invites', 'POST /codes/{code}/joins'), ['not_found', 'own_code', 'already_joined'])
  assert.deepEqual(await listed('x-polls', 'POST /polls/{poll_id}/votes'), ['not_found', 'invalid_option', 'closed', 'already_voted'])
  assert.deepEqual(await listed('amazon-flex-shifts', 'POST /shifts/{shift_id}/drivers'), ['not_found', 'overlaps', 'full'])
  assert.deepEqual(await listed('dropbox-folders', 'PATCH /entries/{entry_id}'), ['not_found', 'into_itself', 'name_taken'])
  // a rule that gives no order moves nothing
  assert.deepEqual(await listed('instagram-stories', 'POST /stories/{story_id}/views'), ['not_found', 'ended'])
  assert.match(readFileSync(new URL('../src/pages/EngineProblem.jsx', import.meta.url), 'utf8'), /readBench\([^\n]*endpoints, rules \}\)/)
})

// Why: the page said integer and `first < 0` failed every first Run, as the address reaches the code as text
test('a number in the address is said to come as text, beside the field', () => {
  const field = (where, name, type) => ({ where, name, type, optional: false, limits: [] })
  const text = handler({ method: 'GET', path: '/items/{nr}', title: 'Read', request: [field('path', 'nr', 'integer'), field('query', 'first', 'integer'), field('body', 'count', 'integer'), field('path', 'id', 'string')], response: { status: 200, rows: [] }, errors: [] })
  assert.match(text, /# nr: whole number; comes as text: whole\(nr\) makes it a number/)
  assert.match(text, /# first: whole number; comes as text: whole\(first\) makes it a\s*\n?\s*(#\s*)?number/)
  assert.match(text, /# count: whole number\n/)
  assert.doesNotMatch(text, /# id:/)
})

// Why: the judge asks again at once, a rule no page stated; and integer columns divide as whole numbers
test('the page says what must show at once and what an integer column is', async () => {
  const page = readFileSync(new URL('../src/engine/HowToCode.jsx', import.meta.url), 'utf8')
  assert.match(page, /must show in the very next request, unless the problem’s text allows a delay/)
  assert.match(page, /integer is a whole number as in PostgreSQL: 7 \/ 2 gives 3/)
  assert.match(page, /It ends at 2,147,483,647; bigint is the same for larger ones/)
  assert.match(page, /A word is a run of letters, digits and _, so 5_6 is one word and e-mail is two/)
  const { starterOf } = await import('../src/engine/starter.js')
  const { wordsOf } = await import('../src/engine/words.js')
  const doc = { v: 2, nodes: [{ id: 'n1', component: 'aws.rds', label: 'Db', pos: [0, 0, 0] }], edges: [] }
  assert.match(starterOf({ node: doc.nodes[0], doc, catalog, endpoints: [], written: [] }), /integer is a whole number: one divided by another drops the rest/)
  const words = wordsOf('sql_database', { name: 'Db.seats', table: { columns: { id: 'text', free: 'integer' }, key: 'id' } })
  assert.ok(words.some(([word, line]) => word === 'add' && line.includes('"free"')))
})

// Why: the advice after a run said "choose a size such as db.r6g.4xlarge", and the part had no such setting, or a size of the other kind
test('the sizes the advice names can be chosen, each for its own kind of machine', async () => {
  const { PARTS, optionsOf, followers } = await import('../src/engine/parts.js')
  const sizes = (block, given) => optionsOf(PARTS[block].settings.find((one) => one.key === 'size'), given).map(([value]) => value)
  // the judge names the first of its sizes that holds the data
  for (const size of ['db.t4g.medium', 'db.r6g.large', 'db.r6g.xlarge', 'db.r6g.2xlarge', 'db.r6g.4xlarge', 'db.r6g.8xlarge', 'db.r6g.12xlarge', 'db.r6g.16xlarge']) assert.ok(sizes('cache', { keeps_data: true }).includes(size), size)
  assert.ok(sizes('cache', { keeps_data: true }).every((size) => !size.startsWith('cache.')))
  assert.ok(sizes('cache', {}).every((size) => !size.startsWith('db.')))
  assert.ok(sizes('sql-database', { engine: 'aurora' }).includes('db.r6g.2xlarge'))
  // a size that no longer fits goes back to the smallest
  assert.deepEqual(followers(PARTS.cache, { keeps_data: true, size: 'cache.r6g.large' }), [['size', '']])
})

// Why: a solver drew a workflow and found no word on what its step is, and took "brings it back later" for a file's work as for ever
test('a step of a workflow and the work of a file start with a text of their own', async () => {
  const { starterOf } = await import('../src/engine/starter.js')
  const node = (id, component) => ({ id, component, label: id, pos: [0, 0, 0] })
  const textOf = (...feeds) => {
    const nodes = [node('n1', 'function'), ...feeds.map((kind, i) => node(`f${i}`, kind))]
    const doc = { v: 2, nodes, edges: feeds.map((_, i) => ({ from: `f${i}`, to: 'n1' })) }
    return starterOf({ node: nodes[0], doc, catalog, endpoints: [], written: [] })
  }
  assert.match(textOf('workflow'), /@on_message\ndef step\(id\):[^]*"Tries of a step"/)
  assert.match(textOf('object-storage'), /@on_file\ndef take_it\(key\):[^]*after 1 and 2 minutes/)
  assert.match(textOf('queue', 'workflow'), /@on_message\ndef work\(id\)/)
})
