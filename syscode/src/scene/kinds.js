// Why pure and apart from three: which shape and colour each part gets is a table a test can read

// Why one table: a part's shape and what it does are decided in one place. The second name is a k- token of theme.css, and says behaviour:
// traffic, computing, cache, messages, stored data, the client side (white), security, operations, AI
const PARTS = {
  client: ['laptop', 'client'],
  dns: ['signpost', 'traffic'],
  cdn: ['globe', 'traffic'],
  waf: ['wall', 'security'],
  'load-balancer': ['balancer', 'traffic'],
  'api-gateway': ['gatehouse', 'traffic'],
  // Why white: it is outside the system, like the client
  'external-service': ['island', 'client'],
  server: ['server', 'compute'],
  function: ['braces', 'compute'],
  worker: ['worker', 'compute'],
  scheduler: ['clock', 'compute'],
  workflow: ['steps', 'compute'],
  'sql-database': ['platters', 'durable'],
  'key-value-store': ['cabinet', 'durable'],
  'document-database': ['sheets', 'durable'],
  'wide-column-database': ['columns', 'durable'],
  'graph-database': ['graph', 'durable'],
  'time-series-database': ['recorder', 'durable'],
  'search-engine': ['magnifier', 'durable'],
  'vector-database': ['vectors', 'durable'],
  'coordination-service': ['quorum', 'operations'],
  cache: ['cache', 'fast'],
  'object-storage': ['crate', 'durable'],
  'file-storage': ['folders', 'durable'],
  'data-warehouse': ['warehouse', 'durable'],
  'data-pipeline': ['pipeline', 'durable'],
  queue: ['channel', 'message'],
  'event-stream': ['tracks', 'message'],
  pubsub: ['beacon', 'message'],
  notification: ['bell', 'message'],
  'realtime-gateway': ['patchbay', 'message'],
  identity: ['badge', 'security'],
  secrets: ['safe', 'security'],
  monitoring: ['monitor', 'operations'],
  'ml-model': ['chip', 'ai'],
}
// Why: an id the table does not know still gets its category's colour, on the neutral shape, so it passes for no real part
const FAMILY = {
  edge: ['housing', 'traffic'],
  compute: ['housing', 'compute'],
  data: ['housing', 'durable'],
  messaging: ['housing', 'message'],
  security: ['housing', 'security'],
  operations: ['housing', 'operations'],
  ai: ['housing', 'ai'],
}

export function kindOf(component, category) {
  // Why the last pair: a drawing from elsewhere may name a part and no category, and must still be drawn
  const [shape, colour] = PARTS[component] ?? FAMILY[category] ?? FAMILY.compute
  return { shape, colour }
}
