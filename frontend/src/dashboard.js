// dashboard: the rules behind /home (FRONTEND.md 3.4): the study-path tallies, "Continue", today's problem and "Up next". Pure, so each rule
// is a unit test and the page only draws what these return.
import { SECTIONS } from './learn/sections.js'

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

const DAY_MS = 24 * 60 * 60 * 1000

// "Today's problem": a pick that depends on the calendar date only, so every reader sees the same one all day and it changes at midnight (the reader's own midnight: the
// date is the local Y-M-D). Why a multiplicative hash and not day % count: consecutive days would walk the list in number order; the hash scrambles the order but stays deterministic.
// `now` is a parameter so it is testable.
export const dailyProblem = (problems, now = new Date()) => {
  const list = problems || []
  if (!list.length) return null
  const day = Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / DAY_MS)
  // Math.imul keeps the product a 32-bit integer in every engine; 2654435761 is Knuth's multiplicative constant
  const h = Math.imul(day, 2654435761) >>> 0
  return list[h % list.length]
}

// The "Continue where you left off" card: the reader's latest unfinished work, as { kind: 'problem' | 'article' | 'start', ... }, or null once everything is done.
//  - problem: the one nextToSolve puts first as a continuation (newest "attempted", else work saved on this device);
//  - article: the article after the one read last (by the server's read time), so the reader keeps going down the same path;
//  - start: nothing read and nothing started, so the first concept (a new reader's "Start here").
// When both a problem and an article qualify, the newer server time wins; a problem held only on this device has no time and wins over an article, since unsent work is the likelier "where I was".
export const continueItem = (learn, readMap, problems, problemMap, started) => {
  const solve = nextToSolve(problems, problemMap, started, 1)[0]
  const problem = solve && solve.continue ? { kind: 'problem', problem: solve.problem, at: solve.at } : null
  let last = null
  for (const [slug, e] of Object.entries(readMap || {})) {
    const info = learn.bySlug && learn.bySlug.get(slug)
    if (info && e && e.at && (!last || Date.parse(e.at) > Date.parse(last.at))) last = { info, at: e.at }
  }
  const next = last ? learn.order.slice(last.info.index + 1).find((i) => !readMap[i.article.slug]) || learn.order.find((i) => !readMap[i.article.slug]) : null
  const article = next ? { kind: 'article', info: next, at: last.at } : null
  if (problem && (!article || !problem.at || Date.parse(problem.at) >= Date.parse(article.at))) return problem
  if (article) return article
  if (problem) return problem
  if (!hasAnyProgress(readMap, problemMap, started)) {
    const first = startHere(learn, problems)
    if (first.concept) return { kind: 'start', info: first.concept }
    if (first.problem) return { kind: 'problem', problem: first.problem, at: null, fresh: true }
  }
  return null
}

// What the reader has passed lately, newest first: the old judge's recent Accepted (profile stats) and the new judges' passes (progress `hldPassed` and
// `lldPassed`, { slug: time }), each marked with what was passed. Why one list: the reader asks what they passed, not which judge they pressed. A problem that
// is Solved is one row at the time it was solved, which also says "HLD done". A passed slug the list of problems no longer holds is left out, since it has no
// page to link to.
export const recentPasses = (oldRecent, hldPassed, problems, n, lldPassed = {}) => {
  const bySlug = new Map((problems || []).map((p) => [p.slug, p]))
  const rows = (oldRecent || []).map((r) => ({ key: `old-${r.id}`, at: r.at, problem: r.problem, old: true }))
  for (const [slug, at] of Object.entries(hldPassed || {})) {
    if (bySlug.has(slug) && !lldPassed[slug]) rows.push({ key: `hld-${slug}`, at, problem: bySlug.get(slug), old: false })
  }
  for (const [slug, at] of Object.entries(lldPassed)) {
    if (bySlug.has(slug)) rows.push({ key: `lld-${slug}`, at, problem: bySlug.get(slug), old: false, solved: true, hld: Boolean(hldPassed?.[slug]) })
  }
  return rows.sort((a, b) => Date.parse(b.at) - Date.parse(a.at)).slice(0, n)
}
