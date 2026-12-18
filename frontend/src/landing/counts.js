// counts: the wording of the landing's "what's inside" cards from the real counts of GET /v1/site, as pure functions a test can check.
import { SECTIONS } from '../learn/sections.js'

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1)

// "2 Concepts · 1 Interview guide": the article counts by learn section (the API's counts.articles.bySection), named as the sidebar names them. Pure, so a test can check the wording.
export const articleLine = (bySection) =>
  SECTIONS.filter((s) => bySection && bySection[s.id]).map((s) => `${bySection[s.id]} ${bySection[s.id] === 1 ? s.kind : s.name}`.toLowerCase()).map(cap).join(' · ')

// "1 Easy · 2 Medium": the problem counts by difficulty, in difficulty order.
export const problemLine = (byDifficulty) => ['easy', 'medium', 'hard'].filter((d) => byDifficulty && byDifficulty[d]).map((d) => `${byDifficulty[d]} ${cap(d)}`).join(' · ')
