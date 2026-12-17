// What's inside: the three cards of the landing, built from the real counts of GET /v1/site (FRONTEND.md 3.3). Pure, so the numbers and the
// wording can be tested without a browser. A missing count shows no card line instead of "0 articles", and a missing site shows no numbers at all.
import { SECTIONS } from '../learn/sections.js'

const DIFFICULTIES = ['easy', 'medium', 'hard']
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1)

/** articles by section, in the sidebar's order, skipping a section with nothing in it (so no "0 real systems" line) */
export const articleLines = (byType = {}) =>
  SECTIONS.filter((s) => byType[s.type] > 0).map((s) => ({ id: s.id, label: s.name, n: byType[s.type], to: `/learn/${s.id}` }))

/** problems by difficulty, easy first, skipping empty ones */
export const problemLines = (byDifficulty = {}) =>
  DIFFICULTIES.filter((d) => byDifficulty[d] > 0).map((d) => ({ id: d, label: cap(d), n: byDifficulty[d], to: `/problems?difficulty=${d}` }))

/** the three cards; counts is the site's `counts` (or null while it loads or when the API is unreachable) */
export const insideCards = (counts) => {
  const articles = counts && counts.articles
  const problems = counts && counts.problems
  return [
    { id: 'learn', kicker: 'Learn', title: articles ? plural(articles.total, 'article', 'articles') : 'Articles', text: 'Concepts, components and interview guides, each with the system drawn out.', lines: articles ? articleLines(articles.byType) : [], to: '/learn', cta: 'Browse the articles' },
    { id: 'solve', kicker: 'Solve', title: problems ? plural(problems.total, 'problem', 'problems') : 'Problems', text: 'Real systems to design, from a first version to one that survives a heavy evening.', lines: problems ? problemLines(problems.byDifficulty) : [], to: '/problems', cta: 'See the problems' },
    { id: 'run', kicker: 'Run and submit', title: 'Run in your browser', text: 'Run the tests on your own machine as you code each part. Submit on the server when you are ready: it runs the judge and tells you what broke.', lines: [], to: '/problems/order-status-updates', cta: 'Try the first problem' },
  ]
}
