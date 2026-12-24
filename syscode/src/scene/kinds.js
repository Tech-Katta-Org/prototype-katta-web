// Why pure and apart from three: which shape and colour each part gets is a table a test can read

// Why one table: a part's shape and what it does are decided in one place. The second name is a k- token of theme.css, and says behaviour:
// traffic, computing, cache, messages, stored data, the client side (white), security, operations, AI
const PARTS = {
  client: ['laptop', 'client'],
  dns: ['signpost', 'traffic'],
  cdn: ['globe', 'traffic'],
  waf: ['gate', 'security'],
  'load-balancer': ['balancer', 'traffic'],
  'api-gateway': ['gate', 'traffic'],
  // Why white: it is outside the system, like the client
  'external-service': ['gate', 'client'],
  server: ['server', 'compute'],
  function: ['pillar', 'compute'],
  worker: ['worker', 'compute'],
  scheduler: ['pillar', 'compute'],
  workflow: ['pillar', 'compute'],
  'sql-database': ['platters', 'durable'],
  'key-value-store': ['cabinet', 'durable'],
  'document-database': ['plates', 'durable'],
  'wide-column-database': ['plates', 'durable'],
  'graph-database': ['plates', 'durable'],
  'time-series-database': ['plates', 'durable'],
  'search-engine': ['plates', 'durable'],
  'vector-database': ['plates', 'durable'],
  'coordination-service': ['plates', 'operations'],
  cache: ['cache', 'fast'],
  'object-storage': ['crate', 'durable'],
  'file-storage': ['plates', 'durable'],
  'data-warehouse': ['plates', 'durable'],
  'data-pipeline': ['plates', 'durable'],
  queue: ['channel', 'message'],
  'event-stream': ['tracks', 'message'],
  pubsub: ['prism', 'message'],
  notification: ['prism', 'message'],
  'realtime-gateway': ['prism', 'message'],
  identity: ['diamond', 'security'],
  secrets: ['diamond', 'security'],
  monitoring: ['console', 'operations'],
  'ml-model': ['gem', 'ai'],
}
// Why: a part added to the content later still gets its family's look before this table knows it
const FAMILY = {
  edge: ['gate', 'traffic'],
  compute: ['pillar', 'compute'],
  data: ['plates', 'durable'],
  messaging: ['prism', 'message'],
  security: ['diamond', 'security'],
  operations: ['console', 'operations'],
  ai: ['gem', 'ai'],
}

export function kindOf(component, category) {
  // Why the last pair: a drawing from elsewhere may name a part and no category, and must still be drawn
  const [shape, colour] = PARTS[component] ?? FAMILY[category] ?? FAMILY.compute
  return { shape, colour }
}
