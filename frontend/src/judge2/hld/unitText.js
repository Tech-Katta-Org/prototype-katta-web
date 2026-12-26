// unitText: what one unit of a part can do, in words, for the part card ("One node: about 5,000 reads a second (estimate)"). The numbers are the judge's
// (entry.js unitRates); this file only words them. Pure, so the sentences are unit-tested.

// Why a table per block: a "unit" is what the card's size setting counts (an instance, a node, a partition), or the whole service where there is nothing to add.
// A block not listed says "One of these".
const UNIT = Object.freeze({
  server: 'One instance', worker: 'One instance', 'realtime-gateway': 'One instance', function: 'One copy', cdn: 'One copy',
  'load-balancer': 'One node', cache: 'One node', 'sql-database': 'One node', 'document-database': 'One node', 'wide-column-database': 'One node', 'search-engine': 'One node',
  'key-value-store': 'One partition', 'event-stream': 'One partition',
  queue: 'The whole queue', pubsub: 'The whole topic', 'api-gateway': 'The whole account', 'object-storage': 'One bucket', dns: 'One zone',
  'graph-database': 'One node', 'time-series-database': 'One node', 'vector-database': 'One index', 'file-storage': 'One file system', 'coordination-service': 'The whole cluster',
  identity: 'The whole account', secrets: 'The whole account', monitoring: 'The whole account', 'ml-model': 'One deployment', 'data-warehouse': 'One warehouse', 'data-pipeline': 'One copy',
})

// Why a table: the judge's limit names are not words ("reads_per_second"); each says what is counted
const COUNTED = Object.freeze({
  reads_per_second: 'reads', writes_per_second: 'writes', requests_per_second: 'requests', queries_per_second: 'queries', search_queries_per_second: 'text searches', ops_per_second: 'operations',
  messages_per_second: 'messages', publish_messages_per_second: 'published messages', read_records_per_second: 'records read', write_records_per_second: 'records written',
  points_per_second: 'points written', vectors_written_per_second: 'vectors written',
  sign_ups_per_second: 'sign-ups', sign_ins_per_second: 'sign-ins', user_reads_per_second: 'user reads', metric_calls_per_second: 'metric requests', log_calls_per_second: 'log requests',
  loads_per_second: 'batch loads', records_per_second: 'records',
  // bytes, not calls: large answers fill the network before the processor
  network_gbps: 'Gbit of network traffic', throughput_mb_s: 'MB of traffic',
})

const phrase = (rate) => `about ${rate.value.toLocaleString('en-US')} ${COUNTED[rate.name] || rate.name.replace(/_per_second$/, '').replace(/_/g, ' ')} a second${rate.estimate ? ' (estimate)' : ''}`

// The card's line for a block, or '' when the judge has no rate for it. Why the second sentence: a limit of scope "shard" is the primary's alone, so copies of
// the data (replicas) never raise it and a reader must add shards instead.
export const unitLine = (block, rates) => {
  if (!rates || !rates.length) return ''
  // Why apart: a size is not a rate, and it is held by each shard
  const stored = rates.find((r) => r.name === 'max_storage_tib')
  const speeds = rates.filter((r) => r !== stored)
  const own = speeds.filter((r) => r.scope !== 'shard')
  const primary = speeds.filter((r) => r.scope === 'shard')
  const lines = []
  if (own.length) lines.push(`${UNIT[block] || 'One of these'}: ${own.map(phrase).join(', ')}.`)
  if (primary.length) lines.push(`Only the primary writes (one per shard): ${primary.map(phrase).join(', ')}.`)
  if (stored) lines.push(`One shard holds at most ${stored.value.toLocaleString('en-US')} TiB of data.`)
  return lines.join(' ')
}
