// search: the components sidebar's filter, and the one text normaliser the site's ⌘K search shares. Pure, so it is unit-tested.

// One way to compare text for both searches: lower-case and accent-free, so "café" is found by "cafe" and the two searches never
// disagree about what matches.
export const normalise = (text) => String(text ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

// the words of a query, normalised; every word has to match (a narrowing search, not a widening one)
export const queryWords = (query) => normalise(query).split(/\s+/).filter(Boolean)

// The text each component is searched in, built once per catalog (not per keystroke): title, aliases, ids, provider and
// category names, lower-cased. A generic block counts as "generic" so that word finds the blocks.
export const buildSearchIndex = (catalog) =>
  catalog.components
    .filter((c) => !c.retired) // retired parts stay loadable on old canvases but are never offered for new ones
    .map((c) => ({
      component: c,
      haystack: normalise([
        c.title,
        ...(c.aliases || []),
        c.id,
        c.block || '',
        c.provider || 'generic',
        c.provider ? catalog.providerTitle.get(c.provider) || '' : 'generic',
        c.category,
        catalog.categoryTitle.get(c.category) || '',
      ].join(' ')),
    }))

// `providers` is the set of chosen chips ('generic' or a provider id); empty means every provider.
// Every word of the query must appear somewhere (so "aws cache" narrows rather than widens). Results are grouped by
// category in the file's category order and keep the file's order inside a group, which keeps services next to their block.
export const searchComponents = (index, catalog, { query = '', providers = new Set() } = {}) => {
  const words = queryWords(query)
  const chosen = providers instanceof Set ? providers : new Set(providers)
  const hits = index.filter(({ component: c, haystack }) => {
    if (chosen.size > 0 && !chosen.has(c.provider || 'generic')) return false
    return words.every((w) => haystack.includes(w))
  })
  const groups = []
  for (const cat of catalog.categories) {
    const items = hits.filter((h) => h.component.category === cat.id).map((h) => h.component)
    if (items.length > 0) groups.push({ category: cat, items })
  }
  return groups
}
