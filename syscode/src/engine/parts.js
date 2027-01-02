// Why this file: what each part of the canvas is to the judge engine, and what a reader may set on it
// `type` is the engine's box type, `name` what the part is called in code until the reader renames it

const whole = (key, label, min, max, value, hint) => ({ key, label, kind: 'whole', min, max, value, hint })
const choice = (key, label, options, value, hint) => ({ key, label, kind: 'choice', options, value, hint })
const YES = [['', 'No'], [true, 'Yes']]

// the least and most memory AWS gives a server with so much processor
const MEMORY = { 256: [512, 2048], 512: [1024, 4096], 1024: [2048, 8192], 2048: [4096, 16384], 4096: [8192, 30720] }

// a database takes a fixed number of connections, by its memory, and the advice after a run asks for processors; Aurora starts at 4 GB, and DSQL has no machines
const SIZES = [
  ['', 'Smallest'],
  ['db.t4g.small', '2 GB, 2 processors, 225 connections'],
  ['db.t4g.medium', '4 GB, 2 processors, 450 connections'],
  ['db.t4g.large', '8 GB, 2 processors, 901 connections'],
  ['db.r6g.large', '16 GB, 2 processors, 1,802 connections'],
  ['db.r6g.xlarge', '32 GB, 4 processors, 3,604 connections'],
  // the advice after a run names these when the full peak needs more processors, so they can be chosen
  ['db.r6g.2xlarge', '64 GB, 8 processors, 5,000 connections'],
  ['db.r6g.4xlarge', '128 GB, 16 processors, 5,000 connections'],
  ['db.r6g.8xlarge', '256 GB, 32 processors, 5,000 connections'],
  ['db.r6g.12xlarge', '384 GB, 48 processors, 5,000 connections'],
  ['db.r6g.16xlarge', '512 GB, 64 processors, 5,000 connections'],
]
// the judge has two lists: a cache's machines, and those of one that keeps its data. Every size its advice can name is here
const CACHE_GB = [['t4g.medium', 3], ['r6g.large', 13], ['r6g.xlarge', 26], ['r6g.2xlarge', 53], ['r6g.4xlarge', 106], ['r6g.8xlarge', 210], ['r6g.12xlarge', 318], ['r6g.16xlarge', 419]]
const CACHE_SIZES = [['', 'Smallest'], ...['cache', 'db'].flatMap((kind) => CACHE_GB.map(([size, gb]) => [`${kind}.${size}`, `${gb} GB`]))]
const fitsCache = (size, { keeps_data: keeps }) => !size || size.startsWith(keeps ? 'db.' : 'cache.')
const hasMachines = ({ engine }) => engine !== 'dsql'
const fitsKind = (size, { engine }) => !size || (engine === 'aurora' ? !['db.t4g.small', 'db.t4g.medium'].includes(size) : hasMachines({ engine }))

const FUNCTION = [
  whole('timeout', 'Longest run, seconds', 1, 900, 10, 'A web request gets at most 29'),
  choice('memory', 'Memory, MB', [128, 256, 512, 1024].map((n) => [n, n]), 256),
  whole('copies', 'Most copies at once', 1, 900, null, 'Empty: as many as are needed, up to 1,000 for all functions together. A number keeps that many for this one'),
]

// Why said in words: what a lost zone does differs by kind of database and by its settings, and the card showed none of it.
// Each line is what the judge does in its test that loses a zone
const sqlZone = ({ engine = 'postgres', multi_az: standby, replicas = 0 }) => {
  if (engine === 'dsql') return 'The database goes on: AWS runs it in several zones.'
  const aurora = engine === 'aurora'
  if (standby) return `The standby in a second zone takes over after about ${aurora ? '30' : '90'} seconds. Saved data is kept.`
  if (aurora && replicas > 0) return 'A read copy takes over after about 30 seconds. Saved data is kept.'
  const away = `If its zone is the one that fails, the database is away for about ${aurora ? '10' : '5'} minutes. Saved data is kept. Choose a standby to avoid this.`
  return replicas > 0 ? `${away} A read copy goes on answering reads without newest=True, but does not take over.` : away
}
const documentZone = ({ replicas = 1 }) =>
  replicas > 0 ? 'If the zone of its main machine fails, a read copy in another zone takes over after about 30 seconds.' : 'With no read copy it is one machine: if its zone fails, it is away for about 10 minutes.'
const searchZone = ({ nodes = 1 }) => (nodes > 1 ? 'The search goes on: its nodes are in three zones.' : 'One node: if its zone fails, the search is away until a new one is up. Choose 3 nodes to avoid this.')
// a cache that keeps its data has two copies unless told otherwise
const cacheZone = ({ keeps_data: keeps, copies = keeps ? 2 : 1 }) => {
  if (copies > 1) return 'If the zone of its main machine fails, another copy takes over after about 10 seconds.'
  return `One copy: if its zone fails, the cache is away until a new machine is up${keeps ? '.' : ', and it comes back empty.'}`
}

export const PARTS = {
  function: { type: 'lambda', name: 'Api', settings: FUNCTION },
  // the same to the judge; only its look and its name differ
  worker: { type: 'lambda', name: 'Worker', settings: FUNCTION },
  server: {
    type: 'server', name: 'App',
    settings: [
      whole('tasks', 'Copies', 1, 40, 2),
      choice('cpu', 'Processor', [[256, '1/4'], [512, '1/2'], [1024, '1'], [2048, '2'], [4096, '4']], 512, 'For each copy. AWS offers other sizes of memory for each'),
      { ...choice('memory', 'Memory, MB', [512, 1024, 2048, 3072, 4096, 8192].map((n) => [n, n]), 1024), fits: (value, { cpu = 512 }) => value >= MEMORY[cpu][0] && value <= MEMORY[cpu][1] },
      whole('processes', 'Processes in a copy', 1, 8, 2, 'Each uses one processor at a time. All servers of a design together have at most 64 here'),
      whole('threads', 'Requests at once in a process', 1, 64, 16),
      whole('connections', 'Database connections of a process', 1, 64, 5, 'A request waits when all are taken'),
    ],
  },
  'key-value-store': {
    type: 'dynamodb', name: 'Table',
    zone: () => 'The table goes on: AWS keeps it in several zones. There is nothing to set.',
    settings: [
      choice('sort', 'Many records under one key', [['', 'No'], ['text', 'Text order'], ['number', 'Number order']], '', 'With an order, save and read take a key and a sort value. In text order "10" comes before "9"; in number order 9 comes before 10. Messages call this setting sort: "sort: text" is Text order, "sort: number" Number order'),
      whole('split', 'Split a counter into', 2, 100, null, 'Only for add and read_total. One record takes about 1,000 writes a second'),
    ],
  },
  'document-database': { type: 'document_database', name: 'Docs', zone: documentZone, settings: [whole('replicas', 'Read copies', 0, 2, 1)] },
  'wide-column-database': { type: 'wide_column', name: 'Wide', zone: () => 'The table goes on: AWS keeps it in several zones. A request at that moment can fail once.', settings: [whole('split', 'Split a counter into', 2, 100, null)] },
  'sql-database': {
    type: 'sql_database', name: 'Db', file: 'tables', zone: sqlZone,
    settings: [
      choice('engine', 'Kind', [['postgres', 'PostgreSQL'], ['aurora', 'Aurora'], ['dsql', 'Aurora DSQL']], 'postgres', 'PostgreSQL: one machine, the cheapest. Aurora: its copies share the data, so with a standby one takes over in about 30 seconds. DSQL: no machines, paid by use; nobody waits for a lock: of two writes of one row at once, one fails and is tried again'),
      { ...choice('size', 'Size', SIZES, '', 'Smallest: 112 connections, with Aurora 450. Each copy of a function keeps one; a server shares a few. Processors set how much work it does at once: 2 up to 16 GB, 4 with 32 GB, then twice as many with twice the memory'), fits: fitsKind, only: hasMachines },
      { ...choice('multi_az', 'Standby in a second zone', YES, '', 'Takes over when the first is lost: after about 90 seconds, with Aurora 30. Twice the price'), only: hasMachines },
      { ...whole('replicas', 'Read copies', 0, 5, 0, 'Only reads without newest=True go there'), only: hasMachines },
    ],
  },
  'search-engine': { type: 'search', name: 'Search', zone: searchZone, settings: [
    choice('instance', 'Size of a node', [['t3.small.search', '2 processors, 2 GB'], ['m7g.medium.search', '1 processor, 4 GB'], ['r7g.large.search', '2 processors, 16 GB'], ['r6g.xlarge.search', '4 processors, 32 GB'], ['r6g.2xlarge.search', '8 processors, 64 GB']], 't3.small.search', 'The first is for small loads only: it slows down when it stays busy'),
    choice('nodes', 'Nodes', [[1, '1'], [3, '3, in three zones'], [6, '6, in three zones'], [9, '9, in three zones']], 1, 'More nodes answer more searches and writes at once'),
  ] },
  cache: {
    type: 'cache', name: 'Cache', zone: cacheZone,
    settings: [
      whole('copies', 'Copies', 1, 6, null, 'Empty: 1, or 2 when it keeps its data'),
      choice('keeps_data', 'Keeps data when a machine is lost', YES, ''),
      { ...choice('size', 'Memory of a machine', CACHE_SIZES, '', 'Smallest: 0.5 GB, or 1.4 GB when it keeps its data. Everything in a cache must fit in its memory'), fits: fitsCache },
    ],
  },
  'object-storage': { type: 's3', name: 'Files', settings: [] },
  queue: {
    type: 'sqs', name: 'Queue',
    settings: [
      whole('hide_seconds', 'Hidden while worked on, seconds', 1, 900, 30, 'Longer than the longest run of its function'),
      whole('after_tries', 'Tries before it goes to the second queue', 1, 100, null),
      { key: 'then', label: 'Second queue', kind: 'part', block: 'queue', value: '', hint: 'Keeps the messages that always fail, so that you can look at them. Draw one more queue first, then choose it here' },
    ],
  },
  'event-stream': { type: 'stream', name: 'Stream', settings: [whole('shards', 'Shards', 1, 500, 1, 'Each takes 1,000 messages a second and hands over one batch after the other: as many runs go on at once as there are shards'), whole('batch', 'Most messages in one run', 1, 100, 10)] },
  pubsub: { type: 'sns', name: 'Topic', settings: [] },
  notification: { type: 'mail', name: 'Mail', settings: [] },
  scheduler: { type: 'schedule', name: 'Clock', settings: [whole('every_minutes', 'Every, minutes', 1, 1440, 5)] },
  workflow: { type: 'workflow', name: 'Flow', settings: [whole('tries', 'Tries of a step', 1, 10, 1)] },
  'data-pipeline': { type: 'delivery', name: 'Delivery', settings: [whole('every_seconds', 'Writes a file every, seconds', 1, 900, 60)] },
  'load-balancer': { type: 'load_balancer', name: 'Balancer', settings: [choice('algorithm', 'Chooses', [['round_robin', 'the next server'], ['least_outstanding_requests', 'the least busy server']], 'round_robin')] },
  cdn: { type: 'cdn', name: 'Cdn', file: 'rules', settings: [whole('keep_errors_for', 'Keeps an error, seconds', 0, 600, 10, 'Also a "not found" (404), and on paths that keep nothing else. With 0 the next request asks your code again')] },
}
// Why by service: two parts of one kind that the engine tells apart
export const BY_SERVICE = {
  'aws.eventbridge': { type: 'event_bus', name: 'Bus', settings: [] },
  'aws.end-user-messaging': { type: 'text_messages', name: 'Sms', settings: [] },
}

// Why: who picks "Amazon Aurora" from the list means that kind, not the first of the list on the card
export const STARTS = { 'aws.aurora': { engine: 'aurora' }, 'aws.aurora-dsql': { engine: 'dsql' } }

// Drawn for the reader's own picture; requests pass them and the judge has nothing to run there
const PASSED = new Set(['client', 'dns', 'waf', 'api-gateway', 'external-service', 'identity', 'secrets', 'monitoring'])

// Why asked: some settings mean nothing beside another, as the size of a database without machines. The judge refuses them, so they are neither shown nor sent
export const counts = (setting, given = {}) => !setting.only || setting.only(given)
// The values a setting may take beside the others, so that nobody can pick a pair the judge refuses
export const optionsOf = (setting, given) => (setting.fits ? setting.options.filter(([value]) => setting.fits(value, given)) : setting.options)
// What else must change when one setting does: [[key, value]], such as the memory of a server with a new processor
export const followers = (part, given) =>
  (part?.settings ?? []).filter((one) => one.fits && !one.fits(given[one.key] ?? one.value, given)).map((one) => {
    const values = optionsOf(one, given).map(([value]) => value)
    const now = given[one.key] ?? one.value
    // numbers: the next smaller; words have no order, so the first
    return [one.key, (typeof now === 'number' ? values.findLast((value) => value <= now) : null) ?? values[0]]
  })

// Why said: Memory went from 1024 to 2048 MB without a word when Processor was changed
export const followedWords = (part, given, key, value) =>
  followers(part, { ...given, [key]: value })
    .map(([other, to]) => {
      const setting = part.settings.find((one) => one.key === other)
      const said = (chosen) => setting.options.find(([option]) => option === chosen)?.[1] ?? chosen
      return `${setting.label} changed from ${said(given[other] ?? setting.value)} to ${said(to)}, to go with this choice.`
    })
    .join(' ')

// What is said when a typed number is outside the range and was changed
export const cutWords = (typed, { min, max }) => (typed > max ? `At most ${max.toLocaleString('en-US')} here` : typed < min ? `At least ${min.toLocaleString('en-US')} here` : '')

// the number a half-typed field stands for, kept inside its range as leaving the field keeps it; undefined when empty
export const draftOf = (typed, { min, max }) => (typed === '' ? undefined : Math.max(min, Math.min(max, Number(typed))))

// Why: the name changes only when the field is left, so that files are not renamed letter by letter; three readers thought it had failed
export const renameWords = (typed, name, next) => (typed !== null && next && next !== name ? 'Press Enter to rename' : '')

// Why: 8 copies of half a processor are 4, which only the review after Submit told. Counted as the judge counts: a process runs on one
// processor at a time, so of each copy's processors and processes the smaller number works
export const processorWords = (part, { tasks, cpu, processes }) => {
  if (part?.type !== 'server') return ''
  const [copies, each, run] = [tasks ?? 2, (cpu ?? 512) / 1024, processes ?? 2]
  const many = (count, word) => `${count} ${word}${count === 1 ? '' : /s$/.test(word) ? 'es' : 's'}`
  const idle = run < each ? `, of which ${many(run, 'process')} can use ${run}` : ''
  const words = `${copies} ${copies === 1 ? 'copy' : 'copies'} with ${many(each, 'processor')} each${idle}: ${copies * Math.min(each, run)} together.`
  return run > each && run > 1 ? `${words} The ${run} processes of a copy share ${each > 1 ? 'them' : 'it'}.` : words
}

// Why: advice named "db.r6g.4xlarge", and the Size list of the card shows only "128 GB, 16 processors, 5,000 connections"
// Why two lists: a cache that keeps its data has machines of the same names with less memory for data
const namesOf = (part, key) => PARTS[part].settings.find((one) => one.key === key).options.filter(([value]) => value)
const STORE_SIZES = new Map([...namesOf('cache', 'size'), ...namesOf('search-engine', 'instance'), ...namesOf('sql-database', 'size')])
const KEPT_SIZES = new Map([['db.t4g.small', 'Smallest'], ...namesOf('cache', 'size')])

// Why: the judge's advice says "set CPU 2048, Memory 4096", while the settings say "Processor" and "2"
export const settingWords = (text) => {
  const sizes = new Map(PARTS.server.settings.find((one) => one.key === 'cpu').options)
  const stores = /all of it in memory/.test(text) ? KEPT_SIZES : STORE_SIZES
  return String(text)
    .replace(/\b[a-z]\w*\.\w+\.[a-z]+\b|\b(?:db|cache)\.\w+\.\w+\b/g, (said) => (stores.has(said) ? `“${stores.get(said)}”` : said))
    .replace(/\bCPU (\d+)\b/g, (said, n) => (sizes.has(Number(n)) ? `Processor ${sizes.get(Number(n))}` : said))
    .replace(/\bbigger CPU\b/g, 'bigger Processor')
    // the name of the setting on the card of a CDN
    .replace(/\bkeep_errors_for\b/g, `“${PARTS.cdn.settings.find((one) => one.key === 'keep_errors_for').label}”`)
    .replace(/\bMemory (\d{3,})\b(?! ?MB)/g, 'Memory $1 MB')
}

export const isPassed = (catalog, component) => PASSED.has(catalog.blockOf(component))
// null for a part that the engine can not run
export const partOf = (catalog, component) => BY_SERVICE[component] ?? PARTS[catalog.blockOf(component)] ?? null
export const runsCode = (part) => part?.type === 'lambda' || part?.type === 'server'
// Files in the code screen that are not code: the tables of a SQL database, the rules of a CDN
export const fileOf = (part) => (runsCode(part) ? 'code' : (part?.file ?? null))
