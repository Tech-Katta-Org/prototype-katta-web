// router: a tiny history-API router (owner's decision: no router library). It knows the pages' paths, keeps the
// current location in React through useSyncExternalStore, and prefixes every URL with the hosting base.
import { createElement, useSyncExternalStore, useCallback } from 'react'
import { withBase, stripBase } from './paths.js'

// one list of the app's pages; the first match wins, so a new page is one line here
const ROUTES = [
  ['home', /^\/$/],
  ['problems', /^\/problems$/],
  ['problem', /^\/problems\/([^/]+)$/],
  ['articles', /^\/articles$/],
  ['article', /^\/articles\/([^/]+)$/],
  ['account', /^\/account$/],
]

// path -> { name, params }; anything unknown (or outside the base) is the 404 page, so a bad URL never renders blank
export const matchRoute = (path) => {
  if (path === null) return { name: 'notfound', params: {} }
  // a trailing slash is the same page, but "/" alone stays "/"
  const clean = path.length > 1 ? path.replace(/\/+$/, '') : path
  for (const [name, re] of ROUTES) {
    const m = re.exec(clean)
    if (m) {
      if (m[1] === undefined) return { name, params: {} }
      // decodeURIComponent throws on a malformed escape such as %E0; letting that escape would blank the whole app during
      // render, so a path nobody can decode is simply an unknown page
      try {
        return { name, params: { slug: decodeURIComponent(m[1]) } }
      } catch {
        return { name: 'notfound', params: {} }
      }
    }
  }
  return { name: 'notfound', params: {} }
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
