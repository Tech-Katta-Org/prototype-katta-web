// hooks: small shared React helpers and once-per-page-load caches, so no component re-implements loading and error state
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import * as api from './api.js'
import { buildCatalog } from './canvas/catalog.js'

// Runs an async loader when `deps` change and reports { data, error, loading, retry }. A late answer from an older call is ignored,
// so quickly changing a filter or a page never shows the previous result. `retry` runs the loader again (the Retry button of an error),
// because a failed request must be repeatable without reloading the whole page.
export const useAsync = (loader, deps) => {
  const [state, setState] = useState({ data: null, error: null, loading: true })
  const [attempt, setAttempt] = useState(0)
  const retry = useCallback(() => setAttempt((n) => n + 1), [])
  useEffect(() => {
    let current = true
    setState((s) => ({ data: s.data, error: null, loading: true }))
    loader().then(
      (data) => current && setState({ data, error: null, loading: false }),
      (error) => current && setState({ data: null, error, loading: false }),
    )
    return () => {
      current = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, attempt])
  // memoised so a consumer's own useMemo/useEffect does not re-run on every render just because the object is new
  return useMemo(() => ({ ...state, retry }), [state, retry])
}

// A promise remembered for the page's lifetime; a failure is forgotten so the next visit retries instead of replaying the error.
const once = (load) => {
  let promise = null
  return () => {
    if (!promise) {
      promise = load().catch((err) => {
        promise = null
        throw err
      })
    }
    return promise
  }
}

// the component list never changes within a visit, so it is fetched once however many problems are opened (task rule)
export const loadCatalog = once(() => api.getComponents().then(buildCatalog))
// the full problem list feeds the drawer; one request however many problem pages are opened
export const loadProblemList = once(() => api.getProblems().then((r) => r.problems))
// the article list with its group names and problem links (one answer: { articles, groups, problemLinks }); one request however many article pages are opened
export const loadArticleList = once(() => api.getArticles())

// "Problem 01": two digits, as the list shows it
export const problemLabel = (number) => `Problem ${String(number).padStart(2, '0')}`

// Why constants and a function and not inline text: the pages, the save notices and the error boundary must all say the same friendly
// thing, and a reader must never see "TypeError: Failed to fetch" or a stack trace.
export const OFFLINE_TEXT = 'You look to be offline. Check your connection and try again.'
export const SERVER_TEXT = 'The server had a problem. This is not your fault; try again in a moment.'
export const UNREACHABLE_TEXT = 'We could not reach the server. Check your connection and try again.'

// What kind of failure this is, so the UI can choose its words: 'offline' (the browser says so), 'unreachable' (no answer, or a bare
// fetch / chunk-load error), 'server' (5xx), 'notfound' (404), 'other' (a 4xx the API explained). `online` is injectable for tests.
export const errorKind = (err, online = typeof navigator === 'undefined' || navigator.onLine !== false) => {
  const status = err && typeof err.status === 'number' ? err.status : null
  if (status === 404) return 'notfound'
  if (!online && (status === 0 || status === null)) return 'offline'
  if (status === 0) return 'unreachable'
  if (status !== null && status >= 500) return 'server'
  if (status === null && err && (err.name === 'TypeError' || /Failed to fetch|Load failed|dynamically imported module|Importing a module script failed|NetworkError/i.test(err.message || ''))) return 'unreachable'
  return 'other'
}

// a human text for any thrown thing: the API's own text for a 4xx it explained, a friendly line for everything else
export const errorText = (err, online) => {
  const kind = errorKind(err, online)
  if (kind === 'offline') return OFFLINE_TEXT
  if (kind === 'unreachable') return UNREACHABLE_TEXT
  if (kind === 'server') return SERVER_TEXT
  return (err && err.error) || (err && err.message) || 'Something went wrong'
}

// The browser's online flag as React state, so the offline banner appears and goes away by itself. The server snapshot is true so a
// test render never claims the reader is offline.
const subscribeOnline = (fn) => {
  window.addEventListener('online', fn)
  window.addEventListener('offline', fn)
  return () => {
    window.removeEventListener('online', fn)
    window.removeEventListener('offline', fn)
  }
}
export const useOnline = () => useSyncExternalStore(subscribeOnline, () => navigator.onLine !== false, () => true)
