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

// An article's address. An unknown type falls back to the default section so a link is never undefined; the article page
// itself corrects the address once it has loaded the article (section mismatch -> replace).
export const lessonPath = (article) => `${sectionPath(sectionForType(article.type) || DEFAULT_SECTION)}/${encodeURIComponent(article.slug)}`

// Old /articles?type=design links keep working: the type decides the section, anything else goes to the default one.
export const legacyListTarget = (search = '') => {
  const type = new URLSearchParams(search).get('type')
  const section = type ? sectionForType(type) : null
  return section ? sectionPath(section) : '/learn'
}
