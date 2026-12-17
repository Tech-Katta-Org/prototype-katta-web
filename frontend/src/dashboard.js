// dashboard: the rules behind /home (FRONTEND.md 3.4): the progress line, "Up next" and the Everything tabs. Pure, so each rule
// is a unit test and the page only draws what these return.
import { SECTIONS } from './learn/sections.js'

// the Everything tabs: the four sections, then problems; the URL hash names the open one
export const TABS = Object.freeze([...SECTIONS.map((s) => ({ id: s.id, name: s.name })), { id: 'problems', name: 'Problems' }])
export const tabFromHash = (hash) => {
  const id = String(hash || '').replace(/^#/, '')
  return TABS.some((t) => t.id === id) ? id : TABS[0].id
}

// per section { id, name, done, total } plus the problems, and the section with the lowest share read ("Weakest"). Sections with
// nothing in them are skipped, since an empty section has no share. Ties go to the earlier section.
export const progressLine = (learn, readMap, problems, problemMap) => {
  const parts = SECTIONS.map((s) => {
    const items = (learn.sections.get(s.id) || []).flatMap((g) => g.items)
    return { id: s.id, name: s.name, done: items.filter((i) => readMap[i.article.slug]).length, total: items.length }
  })
  const solved = (problems || []).filter((p) => problemMap[p.slug] && problemMap[p.slug].status === 'solved').length
  let weakest = null
  for (const p of parts) if (p.total > 0 && (!weakest || p.done / p.total < weakest.done / weakest.total)) weakest = p
  return { parts, problems: { done: solved, total: (problems || []).length }, weakest }
}

// the next unread articles in the site's order (concepts first, then components, guides, real systems)
export const nextToRead = (learn, readMap, n = 3) => learn.order.filter((i) => !readMap[i.article.slug]).slice(0, n)

// Solve tiles: the problem last worked on first (the newest "attempted" on the server, else any problem started on this
// device), then the next unsolved ones in list order. { problem, continue, at } with `at` an ISO time or null.
export const nextToSolve = (problems, problemMap, started, n = 3) => {
  const list = problems || []
  const unsolved = list.filter((p) => !(problemMap[p.slug] && problemMap[p.slug].status === 'solved'))
  let cont = null
  for (const p of unsolved) {
    const e = problemMap[p.slug]
    if (e && e.status === 'attempted' && e.at && (!cont || Date.parse(e.at) > Date.parse(cont.at))) cont = { problem: p, continue: true, at: e.at }
  }
  if (!cont) {
    const p = unsolved.find((x) => started && started.has(x.slug))
    if (p) cont = { problem: p, continue: true, at: null }
  }
  const rest = unsolved.filter((p) => !cont || p.slug !== cont.problem.slug).map((problem) => ({ problem, continue: false, at: null }))
  return (cont ? [cont, ...rest] : rest).slice(0, n)
}

// a reader with nothing read and nothing started sees "Start here": the first concept, the first guide, the first problem
export const hasAnyProgress = (readMap, problemMap, started) =>
  Object.keys(readMap || {}).length > 0 || Object.keys(problemMap || {}).length > 0 || Boolean(started && started.size > 0)

export const startHere = (learn, problems) => {
  const first = (id) => ((learn.sections.get(id) || [])[0] || { items: [] }).items[0] || null
  return { concept: first('concepts'), guide: first('interview-questions'), problem: (problems || [])[0] || null }
}

// "2 h ago" for the Continue tile; `now` is a parameter so it is testable
export const relativeTime = (iso, now = Date.now()) => {
  const t = Date.parse(iso)
  if (!Number.isFinite(t)) return ''
  const s = Math.max(0, Math.round((now - t) / 1000))
  if (s < 60) return 'just now'
  if (s < 3600) return `${Math.floor(s / 60)} min ago`
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`
  return `${Math.floor(s / 86400)} d ago`
}
