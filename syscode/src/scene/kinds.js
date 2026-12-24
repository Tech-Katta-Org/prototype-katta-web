// Why pure and apart from three: which model and part colour each kind gets is a table a test can read

// the common parts each have a model of their own; `colour` names the k- and e- tokens of theme.css
const OWN = {
  client: ['laptop', 'laptop'],
  dns: ['globe', 'globe'],
  cdn: ['globe', 'globe'],
  'load-balancer': ['hex', 'lb'],
  server: ['server', 'server'],
  worker: ['worker', 'consumer'],
  cache: ['cache', 'cache'],
  'sql-database': ['discs', 'db'],
  'key-value-store': ['drawers', 'db'],
  queue: ['queue', 'queue'],
  'event-stream': ['logs', 'kafka'],
  'object-storage': ['bucket', 'cache'],
}
// the rest share one model per category and are told apart by their names
const FAMILY = {
  edge: ['gate', 'lb'],
  compute: ['pillar', 'server'],
  data: ['plates', 'db'],
  messaging: ['prism', 'queue'],
  security: ['diamond', 'globe'],
  operations: ['console', 'laptop'],
  ai: ['gem', 'consumer'],
}

export function kindOf(component, category) {
  const [shape, colour] = OWN[component] ?? FAMILY[category] ?? ['pillar', 'laptop']
  return { shape, colour }
}
