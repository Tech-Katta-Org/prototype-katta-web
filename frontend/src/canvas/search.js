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

// How well a part's title answers a query: 0 for the title being the query, 1 for the title starting with it, 2 for anything else that matched. Why: searching "Cache"
// listed the CDN rows first, because their aliases mention caching and their category comes first; a reader who typed a part's name wants that part on top.
export const titleRank = (title, query) => {
  const t = normalise(title)
  const q = normalise(query).trim().replace(/\s+/g, ' ')
  if (!q) return 2
  if (t === q) return 0
  return t.startsWith(q) ? 1 : 2
}

// The group of the best title matches, shown above the categories while a query is typed
export const BEST_MATCHES = Object.freeze({ id: 'best', title: 'Best matches' })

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
  // with a query, the parts whose title is the query or starts with it come first, exact before prefix, in a group of their own; the rest follow by category as before
  // (a part is listed once). With no query the list is exactly the categories, as it always was.
  const best = words.length
    ? hits.map((h) => ({ c: h.component, r: titleRank(h.component.title, query) })).filter((x) => x.r < 2).sort((a, b) => a.r - b.r).map((x) => x.c)
    : []
  const inBest = new Set(best.map((c) => c.id))
  const groups = best.length ? [{ category: BEST_MATCHES, items: best }] : []
  for (const cat of catalog.categories) {
    const items = hits.filter((h) => h.component.category === cat.id && !inBest.has(h.component.id)).map((h) => h.component)
    if (items.length > 0) groups.push({ category: cat, items })
  }
  return groups
}
