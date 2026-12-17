// search: the ⌘K / Ctrl+K dialog over the two lists the site already loads (FRONTEND.md 3.2). No server search: the lists are
// small, so the browser filters them. The provider owns "is it open" and the keyboard shortcut; the dialog is mounted only
// while open, so a page that never searches pays nothing for it.
import { createContext, useCallback, useContext, useEffect, useId, useMemo, useRef, useState } from 'react'
import { navigate } from '../router.js'
import { useContent } from '../content.jsx'
import { buildSiteIndex, findInSite, highlightParts } from './searchIndex.js'

const SearchContext = createContext({ openSearch: () => {} })
export const useSearch = () => useContext(SearchContext)

// Marks the words that matched, built from parts (never as HTML: titles come from the API)
const Marked = ({ text, query }) =>
  highlightParts(text, query).map((part, i) => (part.hit ? <mark key={i}>{part.text}</mark> : <span key={i}>{part.text}</span>))

// Keeps Tab inside the dialog (it has a search box and a close button), so focus never wanders to the page behind it
const trapTab = (e, root) => {
  if (e.key !== 'Tab' || !root) return
  const items = [...root.querySelectorAll('input, button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])')]
  if (items.length === 0) return
  const first = items[0]
  const last = items[items.length - 1]
  if (e.shiftKey && document.activeElement === first) {
    e.preventDefault()
    last.focus()
  } else if (!e.shiftKey && document.activeElement === last) {
    e.preventDefault()
    first.focus()
  }
}

const SearchDialog = ({ onClose }) => {
  const { articles, problems } = useContent()
  const [query, setQuery] = useState('')
  const [at, setAt] = useState(0)
  const dialogRef = useRef(null)
  const inputRef = useRef(null)
  const listId = useId()

  // normalised once per list change, not per keystroke
  const index = useMemo(() => buildSiteIndex(articles.data || [], problems.data || []), [articles.data, problems.data])
  const results = useMemo(() => findInSite(index, query, 8), [index, query])
  const ready = articles.data || problems.data
  const failed = !ready && (articles.error || problems.error)

  // The page behind keeps its focus; it comes back on close, so a keyboard reader continues where they were
  useEffect(() => {
    const previous = document.activeElement
    inputRef.current && inputRef.current.focus()
    return () => {
      if (previous && previous.focus) previous.focus({ preventScroll: true })
    }
  }, [])

  // the highlighted row follows the typing: a new query starts at its best match
  useEffect(() => setAt(0), [query])
  useEffect(() => {
    const el = document.getElementById(`${listId}-${at}`)
    if (el && el.scrollIntoView) el.scrollIntoView({ block: 'nearest' })
  }, [at, listId, results])

  const open = (item) => {
    onClose()
    navigate(item.href)
  }
  const onKeyDown = (e) => {
    // Enter or arrows while an input method (Japanese, Chinese...) is composing belong to the method, not to the results
    if (e.nativeEvent.isComposing) return
    if (e.key === 'Escape') {
      e.preventDefault()
      onClose()
    } else if (e.key === 'ArrowDown') {
      e.preventDefault()
      setAt((i) => Math.min(results.length - 1, i + 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setAt((i) => Math.max(0, i - 1))
    } else if (e.key === 'Enter' && results[at]) {
      e.preventDefault()
      open(results[at])
    } else {
      trapTab(e, dialogRef.current)
    }
  }

  let hint = ''
  if (query.trim() === '') hint = ready ? `Search ${(articles.data || []).length} articles and ${(problems.data || []).length} problems` : failed ? 'Search could not load the lists. Try again in a moment.' : 'Loading…'
  else if (results.length === 0) hint = 'Nothing matches. Try a part, a system or a word from a problem.'

  return (
    <div className="finder-back" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="finder" role="dialog" aria-modal="true" aria-label="Search" ref={dialogRef} onKeyDown={onKeyDown}>
        <div className="finder-top">
          <input
            ref={inputRef}
            type="text"
            role="combobox"
            aria-expanded={results.length > 0}
            aria-controls={listId}
            aria-activedescendant={results[at] ? `${listId}-${at}` : undefined}
            aria-autocomplete="list"
            aria-label="Search articles and problems"
            placeholder="Search articles and problems"
            autoComplete="off"
            spellCheck="false"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <button type="button" className="btn ghost sm" onClick={onClose} aria-label="Close search">Esc</button>
        </div>
        <ul id={listId} role="listbox" aria-label="Results">
          {results.map((item, i) => (
            <li key={item.key} id={`${listId}-${i}`} role="option" aria-selected={i === at} onMouseMove={() => setAt(i)} onClick={() => open(item)}>
              <b><Marked text={item.title} query={query} /></b>
              {item.sub && <small className="muted"><Marked text={item.sub} query={query} /></small>}
              <span className="kind">{item.kind}</span>
            </li>
          ))}
        </ul>
        {hint && <p className="finder-hint muted">{hint}</p>}
        <div className="sr-only" role="status">{query.trim() && results.length > 0 ? `${results.length} results` : ''}</div>
        <p className="finder-foot mono" aria-hidden="true"><span>↑↓ move</span><span>↵ open</span><span>esc close</span></p>
      </div>
    </div>
  )
}

export const SearchProvider = ({ children }) => {
  const [open, setOpen] = useState(false)
  const openSearch = useCallback(() => setOpen(true), [])
  const close = useCallback(() => setOpen(false), [])

  // ⌘K on a Mac, Ctrl+K elsewhere, from anywhere including the problem page (which has no header button); it toggles, so
  // pressing it again closes
  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setOpen((o) => !o)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const value = useMemo(() => ({ openSearch }), [openSearch])
  return (
    <SearchContext.Provider value={value}>
      {children}
      {open && <SearchDialog onClose={close} />}
    </SearchContext.Provider>
  )
}
