// Why pure and apart from the page: every number must agree with the list and the plan, so it is tested without a browser
import { dayNumber, shiftDay } from '../dates.js'
import { PATH } from '../plan/plan.js'
import { statusOf } from '../progress.js'

// Why this order: easy to hard, as the arc and the boxes are read
export const LEVELS = ['easy', 'medium', 'hard']

// Why each badge carries its rule: a badge must be checkable by the person looking at it
export const BADGES = [
  { id: 'first', name: 'First solve', rule: 'Solve 1 problem', goal: 1, have: (s) => s.solved.length },
  { id: 'ten', name: 'Ten solved', rule: 'Solve 10 problems', goal: 10, have: (s) => s.solved.length },
  // the longest run, not the current one, so a broken streak takes nothing away; the activity covers one year
  { id: 'streak', name: 'Three days', rule: 'Submit 3 days in a row, in the past year', goal: 3, have: (s) => s.maxStreak },
  { id: 'plan', name: 'Study plan', rule: `Solve all ${PATH.length} study plan problems`, goal: PATH.length, have: (s) => s.planDone },
]

// Why statusOf: it is the list's own meaning of solved and attempted
export function profileStats(problems, progress, activity) {
  const status = new Map(problems.map((p) => [p.slug, statusOf(p.slug, progress)]))
  const solved = problems.filter((p) => status.get(p.slug) === 'solved')
  const topics = new Map()
  for (const p of solved) for (const topic of p.topics) topics.set(topic, (topics.get(topic) ?? 0) + 1)
  const stats = {
    solved,
    attempting: problems.filter((p) => status.get(p.slug) === 'tried').length,
    levels: LEVELS.map((level) => [level, solved.filter((p) => p.difficulty === level).length, problems.filter((p) => p.difficulty === level).length]),
    // most solved first, then by name, so the order does not jump around
    topics: [...topics].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])),
    // newest first, for the Recent tab
    recent: [...solved].sort((a, b) => Date.parse(progress.hldPassed[b.slug]) - Date.parse(progress.hldPassed[a.slug])),
    planDone: solved.filter((p) => PATH.includes(p.number)).length,
    maxStreak: activity?.totals.maxStreak ?? 0,
  }
  stats.badges = BADGES.map((badge) => {
    const left = Math.max(0, badge.goal - badge.have(stats))
    return { ...badge, earned: left === 0, left }
  })
  return stats
}

// Why every day, also the empty ones: the map shows a whole window, and the answer lists only active days
export function yearDays({ from, to, days }) {
  const byDate = new Map(days.map((d) => [d.date, d]))
  return Array.from({ length: dayNumber(to) - dayNumber(from) + 1 }, (_, i) => {
    const date = shiftDay(from, i)
    return byDate.get(date) ?? { date, submissions: 0, accepted: 0 }
  })
}
