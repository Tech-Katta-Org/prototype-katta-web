// Why a small router of our own: five addresses do not justify a library
import { useEffect, useState } from 'react'
import { BASE } from './base.js'

// problem slugs are lower case words joined by hyphens; anything else cannot be a problem
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
// told to the hook after pushState, which fires no event of its own
const MOVED = 'syscode:moved'

// Why pure: it decides what a deep link shows, so it is tested without a browser
export function parseRoute(pathname) {
  // the address without the last slash is the start page too
  if (pathname !== BASE.slice(0, -1) && !pathname.startsWith(BASE)) return { page: 'notFound' }
  const [first, second, ...rest] = pathname.slice(BASE.length).replace(/\/$/, '').split('/')
  if (rest.length) return { page: 'notFound' }
  if (first === 'problems' && SLUG.test(second ?? '')) return { page: 'problem', slug: second }
  if (second !== undefined) return { page: 'notFound' }
  // '/' is the landing page or the list, decided by useHome from what the visitor has done
  if (first === '') return { page: 'home' }
  if (first === 'problems' || first === 'about' || first === 'plan' || first === 'profile') return { page: first }
  return { page: 'notFound' }
}

// Why: pages write addresses as '/plan' and never repeat the base
export const href = (path) => BASE + path.slice(1)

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
  // the place left is kept with its history entry, so a page that loads late (the landing page) can return to it on Back
  if (!same) history.replaceState({ y: scrollY }, '')
  history[same ? 'replaceState' : 'pushState'](null, '', url)
  // a new page starts at the top; Back keeps the browser's own scroll restore
  if (!same) scrollTo(0, 0)
  dispatchEvent(new Event(MOVED))
}

// Why: a redirect must add no step to Back, yet the app must still draw the new page
export function redirect(url) {
  history.replaceState(null, '', url)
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

// Why the count: it tells the app that a move happened (to place focus), even to the same address
export function useRoute() {
  const [where, setWhere] = useState(() => ({ pathname: location.pathname, moves: 0 }))
  useEffect(() => {
    const moved = () => setWhere((last) => ({ pathname: location.pathname, moves: last.moves + 1 }))
    return onMove(moved)
  }, [])
  return { ...parseRoute(where.pathname), moves: where.moves }
}
