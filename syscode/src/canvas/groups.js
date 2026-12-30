// Why this file: 188 parts need headings, and they are grouped by what a part does in a design, not by the file they came from
import { CLOUDS } from '../flags.js'
import { catalog } from './catalog.js'

// the headings, in the order a request meets them
export const GROUPS = ['Callers', 'Traffic', 'Compute', 'Cache', 'Data', 'Messaging', 'Security', 'Operations', 'AI']

// Why keyed by block: a service stands in the group of the plain part it fills, so one table places all of them
export const GROUP_OF = {
  client: 'Callers',
  'external-service': 'Callers',
  dns: 'Traffic',
  cdn: 'Traffic',
  'load-balancer': 'Traffic',
  'api-gateway': 'Traffic',
  server: 'Compute',
  function: 'Compute',
  worker: 'Compute',
  scheduler: 'Compute',
  workflow: 'Compute',
  cache: 'Cache',
  'sql-database': 'Data',
  'key-value-store': 'Data',
  'document-database': 'Data',
  'wide-column-database': 'Data',
  'graph-database': 'Data',
  'time-series-database': 'Data',
  'search-engine': 'Data',
  'vector-database': 'Data',
  'object-storage': 'Data',
  'file-storage': 'Data',
  'data-warehouse': 'Data',
  'data-pipeline': 'Data',
  queue: 'Messaging',
  'event-stream': 'Messaging',
  pubsub: 'Messaging',
  notification: 'Messaging',
  'realtime-gateway': 'Messaging',
  waf: 'Security',
  identity: 'Security',
  secrets: 'Security',
  monitoring: 'Operations',
  'coordination-service': 'Operations',
  'ml-model': 'AI',
}

// what the side bar can show; the first is the fallback
export const CHOICES = [
  ['plain', 'Plain'],
  ['aws', 'AWS'],
  ['azure', 'Azure'],
  ['gcp', 'Google Cloud'],
].filter(([id]) => id === 'plain' || CLOUDS.includes(id))

// the parts most designs are made of, shown first among the plain ones
const COMMON = ['client', 'cdn', 'load-balancer', 'server', 'cache', 'sql-database', 'key-value-store', 'queue', 'event-stream', 'worker']

// empty groups are left out
const grouped = (parts) => GROUPS.map((title) => ({ title, parts: parts.filter((p) => GROUP_OF[catalog.blockOf(p.id)] === title) })).filter((g) => g.parts.length)

function build(choice) {
  const plain = catalog.components.filter((c) => !c.provider)
  if (choice === 'plain') return [{ title: 'Common', parts: COMMON.map((id) => catalog.byId.get(id)) }, ...grouped(plain.filter((c) => !COMMON.includes(c.id)))]
  // a cloud has no client of its own, and a drawing needs callers
  return grouped([catalog.byId.get('client'), ...catalog.components.filter((c) => c.provider === choice)])
}

// made once: the lists never change while the page is open
const SECTIONS = new Map(CHOICES.map(([choice]) => [choice, build(choice)]))
export const sectionsOf = (choice) => SECTIONS.get(choice)
