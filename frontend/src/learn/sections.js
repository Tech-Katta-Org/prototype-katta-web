// sections: the one place that knows how the prototype API's article `type` maps onto tech.katta.cc's four learn sections
// (FRONTEND.md 3.8). The pages never write a type or a section name themselves, so a later content move changes this file only.

// Order matters: it is the order of the sidebar, the tabs and "the site's order" of the lessons. `colour` is the section's pastel
// (the same one tech.katta.cc gives it), `kind` is the label search shows.
export const SECTIONS = Object.freeze([
  { id: 'concepts', type: 'concept', name: 'Concepts', kind: 'Concept', colour: 'lilac' },
  { id: 'components', type: 'component', name: 'Components', kind: 'Component', colour: 'peach' },
  { id: 'interview-questions', type: 'design', name: 'Interview guides', kind: 'Interview guide', colour: 'mint' },
  { id: 'real-systems', type: 'real-system', name: 'Real systems', kind: 'Real system', colour: 'rose' },
])

// "/learn" alone is Concepts (FRONTEND.md 3.1), so the default lives here rather than in each page
export const DEFAULT_SECTION = SECTIONS[0].id

// built once: the lookups run for every row of the lists and for every route match
const BY_ID = new Map(SECTIONS.map((s) => [s.id, s]))
const BY_TYPE = new Map(SECTIONS.map((s) => [s.type, s]))

export const sectionById = (id) => BY_ID.get(id) || null
export const isSection = (id) => BY_ID.has(id)
// null for a type the API does not define, so the caller decides instead of silently landing in the wrong section
export const sectionForType = (type) => (BY_TYPE.get(type) || {}).id || null

export const sectionPath = (id) => `/learn/${id}`

// Phone swipe on the lists (FRONTEND.md 3.5). A swipe left (finger moves left) goes to the next section, right to the previous one, and the ends do not wrap, so the
// motion always matches the tab row. Pure so the thresholds are tested without a browser.
// Why these numbers: 60 px is more than a thumb's accidental drift but under a quarter of the narrowest phone; the horizontal move must beat the vertical by 1.5 times so
// a slanted vertical scroll never changes section; 800 ms keeps a slow drag (the reader looking, not flicking) from counting.
export const SWIPE = Object.freeze({ minX: 60, ratio: 1.5, maxMs: 800 })
export const swipeTarget = (section, dx, dy, ms) => {
  if (ms > SWIPE.maxMs || Math.abs(dx) < SWIPE.minX || Math.abs(dx) < Math.abs(dy) * SWIPE.ratio) return null
  const i = SECTIONS.findIndex((s) => s.id === section)
  const to = SECTIONS[i + (dx < 0 ? 1 : -1)]
  return i < 0 || !to ? null : to.id
}

// An article's address. An unknown type falls back to the default section so a link is never undefined; the article page
// itself corrects the address once it has loaded the article (section mismatch -> replace).
export const lessonPath = (article) => `${sectionPath(sectionForType(article.type) || DEFAULT_SECTION)}/${encodeURIComponent(article.slug)}`

// Old /articles?type=design links keep working: the type decides the section, anything else goes to the default one.
export const legacyListTarget = (search = '') => {
  const type = new URLSearchParams(search).get('type')
  const section = type ? sectionForType(type) : null
  return section ? sectionPath(section) : '/learn'
}
