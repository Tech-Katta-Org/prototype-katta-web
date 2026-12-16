// hooks: small shared React helpers and once-per-page-load caches, so no component re-implements loading and error state
import { useEffect, useState } from 'react'
import * as api from './api.js'
import { buildCatalog } from './canvas/catalog.js'

// Runs an async loader when `deps` change and reports { data, error, loading }. A late answer from an older call is ignored,
// so quickly changing a filter or a page never shows the previous result.
export const useAsync = (loader, deps) => {
  const [state, setState] = useState({ data: null, error: null, loading: true })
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
  }, deps)
  return state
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
// article titles for the related links; one request however many article pages are opened
export const loadArticleList = once(() => api.getArticles().then((r) => r.articles))

// "Problem 01": two digits, as the list shows it
export const problemLabel = (number) => `Problem ${String(number).padStart(2, '0')}`

// a human text for any thrown thing, preferring the API's own error text
export const errorText = (err) => (err && err.error) || (err && err.message) || 'Something went wrong'
