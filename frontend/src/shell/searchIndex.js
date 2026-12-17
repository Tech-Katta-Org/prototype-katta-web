// searchIndex: what ⌘K searches and how it ranks. Pure: the lists are normalised once when they arrive (not on every
// keystroke), the dialog only calls find(). Uses the canvas search's normaliser so both searches agree on what matches.
import { normalise, queryWords } from '../canvas/search.js'
import { sectionById, sectionForType, lessonPath } from '../learn/sections.js'

export const PROBLEM_KIND = 'Problem'

// One entry per article and per problem. `title` is searched first; `rest` holds the dek, topics and kind, which still
// match but rank lower. Both are normalised here, once.
export const buildSiteIndex = (articles = [], problems = []) => {
  const items = []
  for (const a of articles) {
    const section = sectionById(sectionForType(a.type))
    const kind = section ? section.kind : 'Article'
    items.push({ key: `a:${a.slug}`, kind, title: a.title, sub: a.dek || '', href: lessonPath(a), titleN: normalise(a.title), restN: normalise(`${a.dek || ''} ${kind}`) })
  }
  for (const p of problems) {
    const topics = (p.topics || []).join(' · ')
    items.push({
      key: `p:${p.slug}`,
      kind: PROBLEM_KIND,
      title: p.title,
      sub: topics,
      href: `/problems/${encodeURIComponent(p.slug)}`,
      titleN: normalise(p.title),
      restN: normalise(`${topics} ${p.difficulty || ''} ${PROBLEM_KIND}`),
    })
  }
  return items
}

// Lower is better. A title that starts with the first word beats one that has it at a word start, which beats one that has it
// anywhere, which beats a match only in the dek or topics. Ties keep the list's own (site) order, because the sort is stable.
const rank = (item, words) => {
  if (!words.every((w) => item.titleN.includes(w))) return 3
  if (item.titleN.startsWith(words[0])) return 0
  return item.titleN.includes(` ${words[0]}`) ? 1 : 2
}

// the best `limit` matches; every word has to be somewhere in the title or the rest, and an empty query finds nothing
export const findInSite = (index, query, limit = 8) => {
  const words = queryWords(query)
  if (words.length === 0) return []
  const hits = []
  for (const item of index) {
    if (!words.every((w) => item.titleN.includes(w) || item.restN.includes(w))) continue
    hits.push({ item, score: rank(item, words) })
  }
  hits.sort((a, b) => a.score - b.score)
  return hits.slice(0, limit).map((h) => h.item)
}

// Splits text into { text, hit } parts so the dialog can mark the words that matched without innerHTML (titles come from the
// API, so they are never put into the page as markup).
export const highlightParts = (text, query) => {
  const raw = String(text || '')
  const words = queryWords(query).map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
  if (words.length === 0 || raw === '') return [{ text: raw, hit: false }]
  const re = new RegExp(`(${words.join('|')})`, 'ig')
  // split with one capture group puts every match at an odd index
  return raw.split(re).map((part, i) => ({ text: part, hit: i % 2 === 1 })).filter((part) => part.text !== '')
}
