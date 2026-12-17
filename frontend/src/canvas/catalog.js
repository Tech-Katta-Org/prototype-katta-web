// catalog: turns the /v1/components answer into the lookups the canvas needs. Pure (no React, no fetch), so doc.js,
// search.js and the tests all share one definition of "what settings does this component have".

// The kind of file a part has, from the role of its block (JUDGE.md 3), or null for a part with no file. Mirrors the API's
// fileKindOf (judge/core/parts.js): the browser cannot load that file, and a test pins the table, so a drift is caught.
//   compute -> service, store -> schema, cache -> cache, queue and fanout -> topic (not the data pipeline), scheduler -> schedule
export const fileKindOf = (spec) => {
  if (!spec) return null
  switch (spec.role) {
    case 'compute':
      return 'service'
    case 'store':
      return 'schema'
    case 'cache':
      return 'cache'
    case 'queue':
      return 'topic'
    case 'fanout':
      // a pipeline moves data between stores and declares no message type, so it has no file
      return spec.id === 'data-pipeline' ? null : 'topic'
    case 'source':
      return spec.id === 'scheduler' ? 'schedule' : null
    default:
      return null
  }
}

// A service has no settings of its own: it uses its block's (README "Adding a component"), so every component id
// resolves to the props of the generic block it is or fills.
export const buildCatalog = (data) => {
  const byId = new Map(data.components.map((c) => [c.id, c]))
  const providerTitle = new Map(data.providers.map((p) => [p.id, p.title]))
  const categoryTitle = new Map(data.categories.map((c) => [c.id, c.title]))

  // the block spec of a component: itself when generic, else the block it fills
  const specOf = (c) => (c.provider === null ? c : byId.get(c.block))

  const propsOf = new Map()
  for (const c of data.components) {
    const spec = specOf(c)
    propsOf.set(c.id, spec && Array.isArray(spec.props) ? spec.props : [])
  }

  // the generic block a component is or fills: its role and id decide the file kind, the way they decide its settings
  const fileKinds = new Map()
  const roles = new Map()
  const blocks = new Map()
  for (const c of data.components) {
    const spec = specOf(c)
    fileKinds.set(c.id, fileKindOf(spec))
    roles.set(c.id, spec ? spec.role || null : null)
    blocks.set(c.id, spec ? spec.id : null)
  }

  return {
    // null for a part without a file or an unknown component, so a stale canvas never crashes the card
    fileKind: (id) => fileKinds.get(id) || null,
    roleOf: (id) => roles.get(id) || null,
    blockOf: (id) => blocks.get(id) || null,
    categories: data.categories,
    providers: data.providers,
    components: data.components,
    byId,
    providerTitle,
    categoryTitle,
    // [] for an unknown component, so a stale canvas never crashes the settings panel
    propsOf: (id) => propsOf.get(id) || [],
    // the readable name of a block, for "fills Cache" on a service row
    blockTitle: (blockId) => (byId.get(blockId) ? byId.get(blockId).title : blockId),
  }
}
