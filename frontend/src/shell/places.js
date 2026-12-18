// places: what the sidebar and the phone tab bar list, which of them is lit for a route, and the read / solved counts.
// Pure (no React), so the rules are unit-tested and the components only draw.
import { SECTIONS, sectionPath } from '../learn/sections.js'

// Each place has one pastel, shared by its sidebar dot and (later) its dashboard card, as on tech.katta.cc.
export const PLACES = Object.freeze([
  { id: 'home', path: '/home', name: 'Home', colour: 'sky' },
  ...SECTIONS.map((s) => ({ id: s.id, path: sectionPath(s.id), name: s.name, colour: s.colour, section: true })),
  { id: 'problems', path: '/problems', name: 'Problems', colour: 'sky' },
  { id: 'you', path: '/account', name: 'You', colour: 'mist' },
])

// The place a route lights. The problem page counts as Problems, so the tab bar and header agree wherever the reader came from.
export const activePlace = (route) => {
  switch (route.name) {
    case 'dashboard': return 'home'
    case 'learn':
    case 'lesson': return route.params.section
    case 'problems':
    case 'problem': return 'problems'
    case 'account':
    case 'profile': return 'you'
    default: return null
  }
}

// The header's three links and the phone tab bar's four, by place id, so both read the same names and paths.
export const NAV = Object.freeze([
  { place: 'home', label: 'Home', path: '/home', icon: 'home' },
  { place: 'learn', label: 'Learn', path: '/learn', icon: 'learn' },
  { place: 'problems', label: 'Solve', path: '/problems', icon: 'solve' },
])
export const TAB_NAV = Object.freeze([...NAV, { place: 'you', label: 'You', path: '/account', icon: 'you' }])

// Which header / tab entry is current: Learn covers all four sections.
export const navPlace = (route) => {
  const id = activePlace(route)
  if (id === null) return null
  return SECTIONS.some((s) => s.id === id) ? 'learn' : id
}

// What a route's frame has. The problem page has none of it (it keeps its own top bar, FRONTEND.md 3.2); the landing has a
// footer but no sidebar; the account page and the 404 page are bare.
export const frameFor = (routeName) => ({
  focus: routeName === 'problem',
  sidebar: routeName === 'dashboard' || routeName === 'learn' || routeName === 'lesson' || routeName === 'problems',
  footer: routeName === 'landing' || routeName === 'dashboard' || routeName === 'learn' || routeName === 'lesson' || routeName === 'problems',
})

// { sectionId: { done, total } } in one pass over the list, however many sections there are (no filter per section).
// A progress entry for an article means it is read (progress.jsx treats it so).
export const sectionTallies = (articles, readBySlug) => {
  const out = {}
  for (const s of SECTIONS) out[s.id] = { done: 0, total: 0 }
  const byType = new Map(SECTIONS.map((s) => [s.type, out[s.id]]))
  for (const a of articles || []) {
    const t = byType.get(a.type)
    if (!t) continue
    t.total += 1
    if (readBySlug && readBySlug[a.slug]) t.done += 1
  }
  return out
}

export const problemTally = (problems, byProblem) => {
  let done = 0
  for (const p of problems || []) if (byProblem && byProblem[p.slug] && byProblem[p.slug].status === 'solved') done += 1
  return { done, total: (problems || []).length }
}
