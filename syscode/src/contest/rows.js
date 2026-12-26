// Why one file of pure functions: the table, the ranking card, the drawer and the podium shape the API's rows in one way, tested without a browser
import { rankingRows } from './words.js'

// Why the own row first and only once: the reader finds it without looking, and it must not show twice on its own page
export function pinnedRows(data) {
  const { rows, extra } = rankingRows(data)
  const own = extra ?? rows.find((row) => row.mine) ?? null
  return own ? [own, ...rows.filter((row) => !row.mine)] : rows
}

// Why `extra` apart: a short list shows the top, and the reader's place below it when they are not in it
export function topRows(data, count) {
  const { rows, extra } = rankingRows(data)
  const top = rows.slice(0, count)
  return { top, extra: extra ?? rows.slice(count).find((row) => row.mine) ?? null }
}

// Why ranked rows only: readers with no points have no place to stand on. Why second, first, third: the winner stands in the middle
export function podiumOf(rows) {
  const ranked = rows.filter((row) => row.rank !== null)
  const [first, second, third] = ranked
  return { steps: [second, first, third].filter(Boolean), rest: ranked.slice(3, 8) }
}

// Why from the name: a tile must have the same colour on every visit, and there are no avatars
export const TILES = 6
export const tileOf = (name) => [...name].reduce((sum, c) => (sum * 31 + c.charCodeAt(0)) % 997, 0) % TILES

// Why one segment per half: the drawer shows at a glance what is left. `own` is null when this run's state is not known
export const segments = (problems, run) => problems.flatMap((p) => ['hld', 'lld'].map((half) => ({ key: `${p.slug}.${half}`, filled: p.own[run]?.[half].state === 'solved' })))

// Why at most two cards, running first: the two things a reader can act on; the rest are rows
export function featured(contests) {
  const open = [...contests.filter((c) => c.state === 'running'), ...contests.filter((c) => c.state === 'before')]
  return { cards: open.slice(0, 2), later: open.slice(2) }
}

// Why the live run first: it is the one that counts in the ranking
export const myRun = (runs, id) => runs.find((r) => r.id === id && r.kind === 'live') ?? runs.find((r) => r.id === id) ?? null
