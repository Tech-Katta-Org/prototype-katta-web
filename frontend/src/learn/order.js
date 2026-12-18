// order: how the flat article list becomes the site's lessons: sections, groups, numbers, previous and next. Pure (no React),
// built once per list by buildLearnIndex, so no page re-sorts or re-groups per render or per row (FRONTEND.md 3.5, 3.6, 3.8).
import { GROUPS, SECTIONS, displayGroup, sectionOf } from './sections.js'
import { SECOND } from './titles.js'

// "Caching: how it works" -> ["Caching", "How it works"]: the bold and the muted part of a title (tech.katta.cc's splitTitle, which also
// capitalises the second part). A title with no colon takes its second line from titles.js when the slug has one, else it has none.
export const splitTitle = (title = '', slug = '') => {
  const i = title.indexOf(': ')
  if (i > 0) {
    const rest = title.slice(i + 2)
    return [title.slice(0, i), rest.charAt(0).toUpperCase() + rest.slice(1)]
  }
  return [title, SECOND[slug] || '']
}

const pad2 = (n) => String(n).padStart(2, '0')

// One pass over the list (already in the reading order of the API's index.json, so no sort is needed). Returns:
//   sections: Map sectionId -> [{ key, label, items: [info] }]   (groups in the section's own order, GROUPS)
//   bySlug:   Map slug -> info
//   order:    every article's info in site order (concepts, components, guides, real systems; by group within a section)
// where info = { article, section, groupKey, groupLabel, pos, groupCount, no, index, prev, next } (prev / next are infos or null).
// A group the site does not know comes last under "More", so nothing is dropped.
export const buildLearnIndex = (articles) => {
  const perSection = new Map(SECTIONS.map((s) => [s.id, []]))
  for (const a of articles || []) {
    const id = sectionOf(a)
    if (id) perSection.get(id).push(a)
  }
  const sections = new Map()
  const bySlug = new Map()
  const order = []
  for (const s of SECTIONS) {
    const known = GROUPS[s.id] || []
    const byKey = new Map(known.map(([key, label]) => [key, { key, label, items: [] }]))
    const more = { key: 'more', label: 'More', items: [] }
    for (const a of perSection.get(s.id)) (byKey.get(displayGroup(a)) || more).items.push(a)
    const groups = [...byKey.values(), more].filter((g) => g.items.length > 0)
    // build the infos now that group and item positions are known
    const withInfo = groups.map((g, gi) => ({
      key: g.key,
      label: g.label,
      items: g.items.map((article, ii) => ({
        article, section: s.id, groupKey: g.key, groupLabel: g.label, pos: ii + 1, groupCount: g.items.length, no: `${pad2(gi + 1)}.${pad2(ii + 1)}`, index: -1, prev: null, next: null,
      })),
    }))
    for (const g of withInfo) for (const info of g.items) { info.index = order.length; order.push(info); bySlug.set(info.article.slug, info) }
    sections.set(s.id, withInfo)
  }
  // previous / next across the whole site order, so the lesson bar walks from the last concept into the first component
  order.forEach((info, i) => { info.prev = order[i - 1] || null; info.next = order[i + 1] || null })
  return { sections, bySlug, order }
}

// "New" tag: updated within the last 14 days (FRONTEND.md 3.5). `now` is a parameter so the rule is testable without a clock.
const DAY = 86400000
export const isNew = (updated, now = Date.now()) => {
  const t = Date.parse(updated)
  return Number.isFinite(t) && now - t >= 0 && now - t <= 14 * DAY
}

// Stable ids for the article's h2s (the contents rail links to them): a slug of the heading, numbered when two collide.
// Takes the heading texts (strings), in order, and returns one id each.
export const headingIds = (headings) => {
  const seen = new Map()
  return (headings || []).map((h) => {
    const base = String(h || 'section').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'section'
    const n = (seen.get(base) || 0) + 1
    seen.set(base, n)
    return n === 1 ? base : `${base}-${n}`
  })
}

// What a "try it" card or an article names ("problems/menu-search", "problems/challenge/read-heavy") as this site's problem slug.
// `links` is the API's problem-links.json; a target it maps to null (a challenge this site has no equivalent of) or does not list gives null,
// and so does a mapping to a problem the list does not hold, so a card never links to a page that is not there.
export const labProblem = (to, links, problemSlugs) => {
  const known = problemSlugs instanceof Set ? problemSlugs : new Set(problemSlugs || [])
  const key = String(to || '').replace(/^problems\//, '')
  const slug = links && Object.hasOwn(links, key) ? links[key] : null
  return slug && known.has(slug) ? slug : null
}

// every "lab" block of a body, folds included, so the page finds the card that names its problem wherever it sits
export const labBlocks = (body, out = []) => {
  for (const b of body || []) {
    if (b && b.t === 'lab') out.push(b)
    if (b && b.t === 'more') labBlocks(b.body, out)
  }
  return out
}

// The problem a guide is the answer to: the one its lab card names, else the one mapped to the article's own slug, else a problem with
// the article's own slug. Null when there is none, so the "Solve it on the canvas" button only shows where it leads somewhere real.
export const problemForArticle = (article, links, problemSlugs) => {
  const known = problemSlugs instanceof Set ? problemSlugs : new Set(problemSlugs || [])
  for (const b of labBlocks(article.body)) {
    const slug = labProblem(b.to, links, known)
    if (slug) return slug
  }
  return labProblem(article.slug, links, known) || (known.has(article.slug) ? article.slug : null)
}
