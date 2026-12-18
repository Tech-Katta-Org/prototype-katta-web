// sections: the one place that knows tech.katta.cc's four learn sections. The API's articles carry their `section` (the same ids,
// since the articles are tech.katta.cc's own, FRONTEND.md 3.8); the old prototype `type` survives only to forward old /articles?type=
// links. The pages never write a section name themselves, so a later content move changes this file only.

// Order matters: it is the order of the sidebar, the tabs and "the site's order" of the lessons. `colour` is the section's pastel
// (the same one tech.katta.cc gives it), `kind` is the label search shows, `legacyType` the old prototype type that old links used.
export const SECTIONS = Object.freeze([
  { id: 'concepts', legacyType: 'concept', name: 'Concepts', kind: 'Concept', colour: 'lilac' },
  { id: 'components', legacyType: 'component', name: 'Components', kind: 'Component', colour: 'peach' },
  { id: 'interview-questions', legacyType: 'design', name: 'Interview guides', kind: 'Interview guide', colour: 'mint' },
  { id: 'real-systems', legacyType: 'real-system', name: 'Real systems', kind: 'Real system', colour: 'rose' },
])

// "/learn" alone is Concepts (FRONTEND.md 3.1), so the default lives here rather than in each page
export const DEFAULT_SECTION = SECTIONS[0].id

// built once: the lookups run for every row of the lists and for every route match
const BY_ID = new Map(SECTIONS.map((s) => [s.id, s]))
const BY_LEGACY_TYPE = new Map(SECTIONS.map((s) => [s.legacyType, s]))

export const sectionById = (id) => BY_ID.get(id) || null
export const isSection = (id) => BY_ID.has(id)
// the section an article belongs to, or null for one the site has no page for, so the caller decides instead of silently landing in the wrong section
export const sectionOf = (article) => (article && BY_ID.has(article.section) ? article.section : null)
// null for an old prototype type (concept, component, design, real-system) the site does not know
export const sectionForType = (type) => (BY_LEGACY_TYPE.get(type) || {}).id || null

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

// An article's address. An unknown section falls back to the default one so a link is never undefined; the article page
// itself corrects the address once it has loaded the article (section mismatch -> replace).
export const lessonPath = (article) => `${sectionPath(sectionOf(article) || DEFAULT_SECTION)}/${encodeURIComponent(article.slug)}`

// Old /articles?type=design links keep working: the type decides the section, anything else goes to the default one.
export const legacyListTarget = (search = '') => {
  const type = new URLSearchParams(search).get('type')
  const section = type ? sectionForType(type) : null
  return section ? sectionPath(section) : '/learn'
}

// The groups each section's lessons are listed in, in order: [id, label]. These are tech.katta.cc's own (site3d/scripts/articles.js
// SECTIONS), which presents the API's data a little differently from how the files store it: the API files every component under one
// group, "tools", so COMPONENT_GROUP sets the group by what each component is, and an Interview guide's answers are listed as one group.
// WHY here and not in the API: the article files stay verbatim from tech.katta.cc, and how lessons are grouped is presentation.
export const GROUPS = Object.freeze({
  concepts: [['core', 'Core'], ['patterns', 'Patterns'], ['specialised', 'Specialised data']],
  components: [['data', 'Data stores and search'], ['streams', 'Streams and workflows'], ['edge', 'Gateways and coordination']],
  'interview-questions': [['start', 'Start here'], ['answers', 'Answers to the problems']],
  'real-systems': [['case-studies', 'Case studies']],
})
export const COMPONENT_GROUP = Object.freeze({
  redis: 'data', elasticsearch: 'data', cassandra: 'data', dynamodb: 'data', postgresql: 'data',
  'kafka-in-practice': 'streams', flink: 'streams', temporal: 'streams', 'api-gateways': 'edge', zookeeper: 'edge',
})

// The group an article is listed in. An unknown group is returned as is, so the index can show it under "More" instead of dropping it.
export const displayGroup = (article) => {
  if (article.section === 'components') return COMPONENT_GROUP[article.slug] || article.group
  if (article.section === 'interview-questions') return article.group === 'start' ? 'start' : 'answers'
  return article.group
}
