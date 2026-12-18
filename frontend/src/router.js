// router: a tiny history-API router (owner's decision: no router library). It knows the pages' paths, keeps the
// current location in React through useSyncExternalStore, and prefixes every URL with the hosting base.
import { createElement, useSyncExternalStore, useCallback } from 'react'
import { withBase, stripBase } from './paths.js'
import { DEFAULT_SECTION, isSection } from './learn/sections.js'

// One list of the app's pages; the first match wins, so a new page is one line here. `keys` names the capture groups, and a
// `check` refuses a match whose params make no sense (an unknown learn section is a 404, not an empty page).
const ROUTES = [
  { name: 'landing', re: /^\/$/, keys: [] },
  { name: 'dashboard', re: /^\/home$/, keys: [] },
  // /learn is Concepts; the section param is always filled so pages never branch on a missing one
  { name: 'learn', re: /^\/learn$/, keys: [], fill: { section: DEFAULT_SECTION } },
  { name: 'learn', re: /^\/learn\/([^/]+)$/, keys: ['section'], check: (p) => isSection(p.section) },
  { name: 'lesson', re: /^\/learn\/([^/]+)\/([^/]+)$/, keys: ['section', 'slug'], check: (p) => isSection(p.section) },
  { name: 'problems', re: /^\/problems$/, keys: [] },
  { name: 'problem', re: /^\/problems\/([^/]+)$/, keys: ['slug'] },
  // the pre-/learn addresses: they only redirect (FRONTEND.md 3.1), so links already shared keep working
  { name: 'legacyArticles', re: /^\/articles$/, keys: [] },
  { name: 'legacyArticle', re: /^\/articles\/([^/]+)$/, keys: ['slug'] },
  { name: 'account', re: /^\/account$/, keys: [] },
  { name: 'profile', re: /^\/profile$/, keys: [] },
]

const NOT_FOUND = Object.freeze({ name: 'notfound', params: Object.freeze({}) })

// path -> { name, params }; anything unknown (or outside the base) is the 404 page, so a bad URL never renders blank
export const matchRoute = (path) => {
  if (path === null) return NOT_FOUND
  // a trailing slash is the same page, but "/" alone stays "/"
  const clean = path.length > 1 ? path.replace(/\/+$/, '') : path
  for (const { name, re, keys, check, fill } of ROUTES) {
    const m = re.exec(clean)
    if (!m) continue
    const params = { ...fill }
    // decodeURIComponent throws on a malformed escape such as %E0; letting that escape would blank the whole app during
    // render, so a path nobody can decode is simply an unknown page
    try {
      keys.forEach((key, i) => {
        params[key] = decodeURIComponent(m[i + 1])
      })
    } catch {
      return NOT_FOUND
    }
    // a failed check means "this shape of address is not a page", so later routes (there are none that would match) are not tried
    if (check && !check(params)) return NOT_FOUND
    return { name, params }
  }
  return NOT_FOUND
}

// the location as a store: React re-renders on change and no component reads window.location itself
const listeners = new Set()
const subscribe = (fn) => {
  listeners.add(fn)
  window.addEventListener('popstate', fn)
  return () => {
    listeners.delete(fn)
    window.removeEventListener('popstate', fn)
  }
}
const snapshot = () => window.location.pathname + window.location.search

export const navigate = (to, { replace = false } = {}) => {
  const url = withBase(to)
  if (url === snapshot()) return
  window.history[replace ? 'replaceState' : 'pushState'](null, '', url)
  listeners.forEach((fn) => fn())
}

// The #hash as a store, for pages whose tab lives in it (the dashboard). replaceState does not fire any event, so setHash
// notifies the same listeners itself; a tab change replaces the entry instead of piling up history for every click.
const hashSnapshot = () => window.location.hash
export const useHash = () => useSyncExternalStore(subscribe, hashSnapshot)
export const setHash = (hash) => {
  const url = withBase(stripBase(window.location.pathname) || '/') + window.location.search + (hash ? `#${hash}` : '')
  window.history.replaceState(null, '', url)
  listeners.forEach((fn) => fn())
}

// { name, params, search } for the current URL
export const useRoute = () => {
  const loc = useSyncExternalStore(subscribe, snapshot)
  const [pathname, search = ''] = loc.split('?')
  return { ...matchRoute(stripBase(pathname)), search: search ? `?${search}` : '' }
}

// a link that changes the page without a reload; modified clicks (new tab) keep the browser's behaviour
export const Link = ({ to, children, onClick: extra, ...rest }) => {
  const onClick = useCallback(
    (e) => {
      if (extra) extra(e)
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      e.preventDefault()
      navigate(to)
    },
    [to, extra],
  )
  return createElement('a', { ...rest, href: withBase(to), onClick }, children)
}
