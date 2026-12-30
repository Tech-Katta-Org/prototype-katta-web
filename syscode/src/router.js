// Why a small router of our own: a handful of addresses do not justify a library
import { useEffect, useState } from 'react'
import { HOME } from './base.js'
import { CONTESTS } from './contest/flag.js'
import { buildProblem } from './build/problems.js'
import { BUILD } from './flags.js'
import { isArticle } from './learn/articleIndex.js'
import { trackOf } from './learn/tracks.js'

// problem slugs are lower case words joined by hyphens; anything else cannot be a problem
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
// a contest's id, the API's own shape (backend/contest/files.js)
const CONTEST_ID = /^[a-z0-9][a-z0-9-]{0,63}$/
// told to the hook after pushState, which fires no event of its own
const MOVED = 'syscode:moved'

// Why pure: it decides what a deep link shows, so it is tested without a browser
// Why `contests` is handed in: without the build's flag these addresses are not pages, and both cases are tested here
// Why `home` is handed in: the site's own domain has short addresses, and both kinds are tested here
export function parseRoute(pathname, contests = false, home = HOME) {
  // the address without the last slash is the start page too
  if (pathname !== home.slice(0, -1) && !pathname.startsWith(home)) return { page: 'notFound' }
  const [first, second, ...rest] = pathname.slice(home.length).replace(/\/$/, '').split('/')
  // articles are one step deeper, and only those of their own track's list
  if (first === 'learn' && rest.length === 1 && isArticle(second, rest[0])) return { page: 'learn', slug: second, lesson: rest[0] }
  // Why before the workspace: "ranking" could also be a problem's slug
  if (contests && first === 'contest' && rest.length === 1 && rest[0] === 'ranking' && CONTEST_ID.test(second)) return { page: 'contestRanking', slug: second }
  // a contest's workspace is the other address one step deeper
  if (contests && first === 'contest' && rest.length === 1 && CONTEST_ID.test(second) && SLUG.test(rest[0])) return { page: 'contestProblem', id: second, slug: rest[0] }
  if (rest.length) return { page: 'notFound' }
  if (BUILD && first === 'build') {
    if (second === undefined) return { page: 'build' }
    return buildProblem(second) ? { page: 'buildProblem', slug: second } : { page: 'notFound' }
  }
  if (contests && first === 'contest') {
    if (second === undefined) return { page: 'contests' }
    return CONTEST_ID.test(second) ? { page: 'contest', slug: second } : { page: 'notFound' }
  }
  if (first === 'problems' && SLUG.test(second ?? '')) return { page: 'problem', slug: second }
  // only the listed tracks exist, and there is no page at bare /learn
  if (first === 'learn' && trackOf(second)) return { page: 'learn', slug: second }
  if (second !== undefined) return { page: 'notFound' }
  if (first === '') return { page: 'problems' }
  if (first === 'plan' || first === 'profile') return { page: first }
  return { page: 'notFound' }
}

// Why: pages write addresses as '/plan' and never repeat the base
export const href = (path) => HOME + path.slice(1)

// Why: a new tab, a new window or a download must stay the browser's job
export const isPlainClick = (event) => !event.defaultPrevented && event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey

// Why exported: a page that keeps state in the address must hear about moves to itself
export function onMove(listener) {
  addEventListener('popstate', listener)
  addEventListener(MOVED, listener)
  return () => {
    removeEventListener('popstate', listener)
    removeEventListener(MOVED, listener)
  }
}

// Why: a move inside the site, without loading the page again
export function navigate(url) {
  // the same address twice must not need two presses of Back
  const same = url === location.pathname + location.search
  history[same ? 'replaceState' : 'pushState'](null, '', url)
  // a new page starts at the top; Back keeps the browser's own scroll restore
  if (!same) scrollTo(0, 0)
  dispatchEvent(new Event(MOVED))
}

// Why replaceState: typing a search must not add a step to Back, and the app must not treat it as a new page and move focus
export function replaceSearch(url) {
  try {
    history.replaceState(null, '', url)
  } catch {
    // Safari refuses very frequent calls; the screen is still right, only the address lags
  }
}

// Why in the history entry: it survives Back and a reload, so a page that placed its reader once does not pull them there again
export const isPlaced = () => Boolean(history.state?.placed)
export function markPlaced() {
  try {
    history.replaceState({ placed: true }, '')
  } catch {
    // Safari refuses very frequent calls; at worst the next Back scrolls once more
  }
}

// Why the count: it tells the app that a move happened (to place focus), even to the same address
export function useRoute() {
  const [where, setWhere] = useState(() => ({ pathname: location.pathname, search: location.search, moves: 0 }))
  useEffect(() => {
    const moved = () => setWhere((last) => ({ pathname: location.pathname, search: location.search, moves: last.moves + 1 }))
    return onMove(moved)
  }, [])
  // Why here and not in parseRoute: the draft gate is a switch on a page, not another page
  return { ...parseRoute(where.pathname, CONTESTS), draft: new URLSearchParams(where.search).get('draft') === '1', moves: where.moves }
}
