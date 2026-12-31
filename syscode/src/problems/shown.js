// Why this file: the problems' own numbers have gaps (69 problems, numbered up to 84). The study plan and the API know them by these, so they
// stay, and a reader is shown the place in the list instead
import { PROBLEMS } from '../data/problems.js'

const PLACE = new Map(PROBLEMS.map((p, i) => [p.slug, i + 1]))

// Why the fallback: a problem that is newer than this build still needs a number
export const shownNumber = (problem) => PLACE.get(problem.slug) ?? problem.number
