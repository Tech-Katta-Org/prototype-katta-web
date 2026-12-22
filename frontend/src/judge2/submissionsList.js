// submissionsList: reading the two judges' lists of past Submits and putting them in one, and the words of a row. SubmissionsTab.jsx draws it.
import { useEffect, useState } from 'react'
import * as api from '../api.js'
import { loadLldData } from './lld/data.js'

// "12 Dec, 14:05"; empty when the server gave no usable date
export const when = (iso) => {
  const d = iso ? new Date(iso) : null
  return d && !Number.isNaN(d.getTime()) ? d.toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : ''
}

export const countsOf = (row) => (row.ran > 0 ? `, ${row.ok} of ${row.ran} tests passed` : '')

// The failed titles; the server names at most ten, the counts say how many more there were
export const failedOf = (row) => {
  const more = row.ran - row.ok - row.failed.length
  return `Failed: ${row.failed.join(', ')}${more > 0 ? ` and ${more} more` : ''}.`
}

// One newest-first list from the two answers. Why `title` here: HLD rows carry the judge's words, an LLD verdict is already words, and a Submit still
// waiting has none
export const mergeSubmissions = (hld, lld) => [
  ...hld.map((r) => ({ ...r, kind: 'HLD', title: r.title || r.verdict })),
  ...lld.map((r) => ({ ...r, kind: 'LLD', title: r.verdict || 'Waiting for the judge' })),
].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))

// Both lists of one problem as { rows, error }; rows is null when nothing could be read. Why the code part is asked about first: a problem without one has
// no LLD list and its route answers 404, which showed as "Some could not be read"
export const readLists = async (slug, { hasCode = (s) => loadLldData(s).then(Boolean), hld = api.getHldSubmissions, lld = api.getLldSubmissions } = {}) => {
  const answers = await Promise.allSettled([hld(slug), hasCode(slug).then((has) => (has ? lld(slug) : null))])
  // undefined: could not be read; null: not asked
  const [h, l] = answers.map((a) => (a.status === 'fulfilled' ? a.value && (a.value.submissions || []) : undefined))
  return { rows: h || l ? mergeSubmissions(h || [], l || []) : null, error: h === undefined || l === undefined }
}

// Both lists, read together when `on` turns true or `stamp` (the page's newest Submit) changes. One list failing still shows the other. Why the key: the
// rows of another problem or reader must never show while the new ones are on their way
export const useSubmissions = ({ slug, on, userId, stamp }) => {
  const [state, setState] = useState({ key: '', rows: null, error: false })
  const key = `${userId}/${slug}`
  useEffect(() => {
    if (!on) return undefined
    let current = true
    readLists(slug).then((read) => {
      if (current) setState({ key, ...read })
    })
    return () => {
      current = false
    }
  }, [slug, on, key, stamp])
  return state.key === key ? state : { rows: null, error: false }
}
