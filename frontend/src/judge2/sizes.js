// sizes: two tables about the parts of a drawing that the HLD screens and the code screen both read. Its own module because neither screen imports the other's.

// The parts that run the reader's handlers, so they are the ones with a Serves list
export const CODE_BLOCKS = Object.freeze(['server', 'function'])

// Why this table: the canvas names a part's settings by what the part does ("instances"), the judge names the sizes it counts ("copies", "nodes", "shards",
// "replicas"). Each row says which setting of which block is which size, and only sizes the kind really reads are listed, because the judge warns about a size
// that has no effect. The component list carries every setting named here (since api #146 also a load balancer's `nodes`, and a CDN's and a function's `copies`), so a
// part always has its size, from the reader's setting or the setting's default; a setting a catalog does not have (an older list) gives no size and the judge reads 1.
export const SIZE_PROPS = Object.freeze({
  server: { instances: 'copies' },
  'data-pipeline': { instances: 'copies' },
  worker: { instances: 'copies' },
  function: { copies: 'copies' },
  cdn: { copies: 'copies' },
  'load-balancer': { nodes: 'nodes' },
  'realtime-gateway': { instances: 'nodes' },
  'sql-database': { shards: 'shards', replicas: 'replicas' },
  'document-database': { shards: 'shards', replicas: 'replicas' },
  'key-value-store': { partitions: 'shards' },
  'wide-column-database': { nodes: 'shards' },
  'event-stream': { partitions: 'shards' },
  'search-engine': { nodes: 'shards', replicas: 'replicas' },
  cache: { nodes: 'nodes' },
  'graph-database': { replicas: 'replicas' },
  'time-series-database': { nodes: 'nodes' },
  'vector-database': { nodes: 'nodes' },
  // the members of the cluster, 3 or 5
  'coordination-service': { nodes: 'nodes' },
})
