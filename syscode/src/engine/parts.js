// Why this file: what each part of the canvas is to the judge engine, and what a reader may set on it
// `type` is the engine's box type, `name` what the part is called in code until the reader renames it

const whole = (key, label, min, max, value, hint) => ({ key, label, kind: 'whole', min, max, value, hint })
const choice = (key, label, options, value, hint) => ({ key, label, kind: 'choice', options, value, hint })
const YES = [['', 'No'], [true, 'Yes']]

const FUNCTION = [
  whole('timeout', 'Longest run, seconds', 1, 900, 10, 'A web request gets at most 29'),
  choice('memory', 'Memory, MB', [128, 256, 512, 1024].map((n) => [n, n]), 256),
  whole('copies', 'Most copies at once', 1, 900, null, 'Empty: up to 1,000'),
]

export const PARTS = {
  function: { type: 'lambda', name: 'Api', settings: FUNCTION },
  // the same to the judge; only its look and its name differ
  worker: { type: 'lambda', name: 'Worker', settings: FUNCTION },
  server: {
    type: 'server', name: 'App',
    settings: [
      whole('tasks', 'Copies', 1, 40, 2),
      choice('cpu', 'Processor', [[256, '1/4'], [512, '1/2'], [1024, '1'], [2048, '2'], [4096, '4']], 512),
      choice('memory', 'Memory, MB', [512, 1024, 2048, 3072, 4096, 8192].map((n) => [n, n]), 1024),
      whole('threads', 'Requests at once in a process', 1, 64, 16),
    ],
  },
  'key-value-store': {
    type: 'dynamodb', name: 'Table',
    settings: [
      choice('sort', 'Many records under one key', [['', 'No'], ['text', 'Yes, in text order'], ['number', 'Yes, in number order']], '', 'Then save and read take a key and a sort value'),
      whole('split', 'Split a counter into', 2, 100, null, 'Only for add and read_total. One record takes about 1,000 writes a second'),
    ],
  },
  'document-database': { type: 'document_database', name: 'Docs', settings: [whole('replicas', 'Read copies', 0, 2, 1)] },
  'wide-column-database': { type: 'wide_column', name: 'Wide', settings: [whole('split', 'Split a counter into', 2, 100, null)] },
  'sql-database': {
    type: 'sql_database', name: 'Db', file: 'tables',
    settings: [
      choice('engine', 'Kind', [['postgres', 'PostgreSQL'], ['aurora', 'Aurora'], ['dsql', 'Aurora DSQL']], 'postgres'),
      choice('multi_az', 'Standby in a second zone', YES, ''),
      whole('replicas', 'Read copies', 0, 5, 0),
    ],
  },
  'search-engine': { type: 'search', name: 'Search', settings: [choice('nodes', 'Nodes', [[1, '1'], [3, '3, in three zones']], 1)] },
  cache: {
    type: 'cache', name: 'Cache',
    settings: [whole('copies', 'Copies', 1, 6, 1), choice('keeps_data', 'Keeps data when a machine is lost', YES, '')],
  },
  'object-storage': { type: 's3', name: 'Files', settings: [] },
  queue: {
    type: 'sqs', name: 'Queue',
    settings: [
      whole('hide_seconds', 'Hidden while worked on, seconds', 1, 900, 30, 'Longer than the longest run of its function'),
      whole('after_tries', 'Tries before it goes to the second queue', 1, 100, null),
      { key: 'then', label: 'Second queue', kind: 'part', block: 'queue', value: '' },
    ],
  },
  'event-stream': { type: 'stream', name: 'Stream', settings: [whole('shards', 'Shards', 1, 10, 1, 'Each takes 1,000 messages a second'), whole('batch', 'Most messages in one run', 1, 100, 10)] },
  pubsub: { type: 'sns', name: 'Topic', settings: [] },
  notification: { type: 'mail', name: 'Mail', settings: [] },
  scheduler: { type: 'schedule', name: 'Clock', settings: [whole('every_minutes', 'Every, minutes', 1, 1440, 5)] },
  workflow: { type: 'workflow', name: 'Flow', settings: [whole('tries', 'Tries of a step', 1, 10, 1)] },
  'data-pipeline': { type: 'delivery', name: 'Delivery', settings: [whole('every_seconds', 'Writes a file every, seconds', 1, 900, 60)] },
  'load-balancer': { type: 'load_balancer', name: 'Balancer', settings: [choice('algorithm', 'Chooses', [['round_robin', 'the next server'], ['least_outstanding_requests', 'the least busy server']], 'round_robin')] },
  cdn: { type: 'cdn', name: 'Cdn', file: 'rules', settings: [whole('keep_errors_for', 'Keeps an error, seconds', 0, 600, 10)] },
}
// Why by service: two parts of one kind that the engine tells apart
export const BY_SERVICE = {
  'aws.eventbridge': { type: 'event_bus', name: 'Bus', settings: [] },
  'aws.end-user-messaging': { type: 'text_messages', name: 'Sms', settings: [] },
}

// Drawn for the reader's own picture; requests pass them and the judge has nothing to run there
const PASSED = new Set(['client', 'dns', 'waf', 'api-gateway', 'external-service', 'identity', 'secrets', 'monitoring'])

export const isPassed = (catalog, component) => PASSED.has(catalog.blockOf(component))
// null for a part that the engine can not run
export const partOf = (catalog, component) => BY_SERVICE[component] ?? PARTS[catalog.blockOf(component)] ?? null
export const runsCode = (part) => part?.type === 'lambda' || part?.type === 'server'
// Files in the code screen that are not code: the tables of a SQL database, the rules of a CDN
export const fileOf = (part) => (runsCode(part) ? 'code' : (part?.file ?? null))
