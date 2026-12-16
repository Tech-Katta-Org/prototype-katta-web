// catalog: turns the /v1/components answer into the lookups the canvas needs. Pure (no React, no fetch), so doc.js,
// search.js and the tests all share one definition of "what settings does this component have".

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

  return {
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
