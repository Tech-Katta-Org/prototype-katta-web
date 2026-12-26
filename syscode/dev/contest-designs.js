// Why this file: what the four contest pictures show, apart from how they are rendered (contest-art-render.js). Dev only.
// Why made up and generic: a picture that resembled a problem's answer would give it away
// Why (col, row) pairs with an even sum and arrows only between diagonal neighbours: as in src/problems/neutral.js,
// every call is then one straight diagonal, so no arrow crosses another or runs under a part
export const DESIGNS = [
  // Why this mix: traffic red, computing blue, with cache orange and data green
  {
    parts: { phone: ['client', 0, 0], cdn: ['cdn', 1, -1], lb: ['load-balancer', 2, 0], s1: ['server', 3, -1], s2: ['server', 3, 1], cache: ['cache', 4, -2], db: ['sql-database', 4, 0] },
    calls: 'phone>cdn cdn>lb lb>s1 lb>s2 s1>cache s1>db s2>db',
  },
  // Why this mix: mostly the yellow of messages
  {
    parts: { phone: ['client', 0, 0], gate: ['api-gateway', 1, -1], api: ['server', 2, 0], topic: ['pubsub', 3, -1], queue: ['queue', 3, 1], bell: ['notification', 4, -2], worker: ['worker', 4, 0] },
    calls: 'phone>gate gate>api api>topic api>queue topic>bell topic>worker queue>worker',
  },
  // Why this mix: mostly the green of stored data
  {
    parts: { api: ['server', 0, 0], files: ['object-storage', 1, -1], pipe: ['data-pipeline', 2, 0], house: ['data-warehouse', 3, -1], search: ['search-engine', 3, 1], keys: ['key-value-store', 4, -2], columns: ['wide-column-database', 4, 0] },
    calls: 'api>files files>pipe pipe>house pipe>search house>keys house>columns search>columns',
  },
  // Why this mix: the front door, red and white
  {
    parts: { laptop: ['client', 0, 0], dns: ['dns', 1, -1], cdn: ['cdn', 2, 0], lb: ['load-balancer', 3, -1], gate: ['api-gateway', 3, 1], fn: ['function', 4, -2], other: ['external-service', 4, 0] },
    calls: 'laptop>dns dns>cdn cdn>lb cdn>gate lb>fn lb>other gate>other',
  },
]
