// order: how the flat article list becomes the site's lessons: sections, groups, numbers, previous and next. Pure (no React),
// built once per list by buildLearnIndex, so no page re-sorts or re-groups per render or per row (FRONTEND.md 3.5, 3.6, 3.8).
import { SECTIONS, sectionForType } from './sections.js'

// The prototype API's `series` is a "GG.NN" label ("04.01"), so the part before the dot is the group (tech.katta.cc's group).
// Anything else (a future free-form series) is its own group, so nothing is dropped or mis-sorted.
const SERIES_RE = /^(\d+)\.(\d+)$/
export const groupKeyOf = (series) => {
  const m = SERIES_RE.exec(series || '')
  return m ? m[1] : String(series || '')
}
// A numeric key is labelled by the group's position (Part 1, Part 2), the same count as the lesson numbers (01.03), not by the
// API's raw prefix, so the label and the number never disagree.
export const groupLabelOf = (key, position) => (/^\d+$/.test(key) ? `Part ${position}` : key)

// "Caching: how it works" -> ["Caching", "how it works"]: the bold and the muted part of a title (tech.katta.cc's splitTitle)
export const splitTitle = (title = '') => {
  const i = title.indexOf(': ')
  return i > 0 ? [title.slice(0, i), title.slice(i + 2)] : [title, '']
}

const pad2 = (n) => String(n).padStart(2, '0')

// Series order inside a section: numeric-aware, stable for equal labels (the API's own order is the tie-break)
const bySeries = (a, b) => String(a.series).localeCompare(String(b.series), 'en', { numeric: true })

// One pass over the list. Returns:
//   sections: Map sectionId -> [{ key, label, items: [info] }]   (groups in order)
//   bySlug:   Map slug -> info
//   order:    every article's info in site order (concepts, components, guides, real systems; by series within a section)
// where info = { article, section, groupKey, groupLabel, pos, groupCount, no, index, prev, next } (prev / next are infos or null).
export const buildLearnIndex = (articles) => {
  const perSection = new Map(SECTIONS.map((s) => [s.id, []]))
  for (const a of articles || []) {
    const id = sectionForType(a.type)
    if (id) perSection.get(id).push(a)
  }
  const sections = new Map()
  const bySlug = new Map()
  const order = []
  for (const s of SECTIONS) {
    const list = perSection.get(s.id).slice().sort(bySeries)
    const groups = []
    const byKey = new Map()
    for (const a of list) {
      const key = groupKeyOf(a.series)
      if (!byKey.has(key)) {
        const g = { key, label: groupLabelOf(key, groups.length + 1), items: [] }
        byKey.set(key, g)
        groups.push(g)
      }
      byKey.get(key).items.push(a)
    }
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

// Stable ids for the article's h2s (the contents rail links to them): a slug of the heading, numbered when two collide
export const headingIds = (sections) => {
  const seen = new Map()
  return (sections || []).map((s) => {
    const base = String(s.heading || 'section').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'section'
    const n = (seen.get(base) || 0) + 1
    seen.set(base, n)
    return n === 1 ? base : `${base}-${n}`
  })
}

// The problem a design article is the answer to: the one its lab block names, else a problem with the article's own slug.
// Null when there is none, so the "Solve it on the canvas" button only shows where it leads somewhere real.
export const problemForArticle = (article, problemSlugs) => {
  const known = problemSlugs instanceof Set ? problemSlugs : new Set(problemSlugs || [])
  for (const s of article.sections || []) for (const b of s.blocks || []) if (b.t === 'lab' && known.has(b.problem)) return b.problem
  return known.has(article.slug) ? article.slug : null
}
