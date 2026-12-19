// FileTree: the Files view of the code screen's sidebar: a part row (its kind, its name, how many files), its file rows, and each file's endpoints under it, then
// the endpoints no server reaches and the unused files (FRONTEND.md 6.4). An accessible tree: role=tree, one row in the tab order, arrow keys, Home / End, Enter.
// The rows and keys are lldLayout.js's, so they are tests.
import { Fragment, useMemo, useRef, useState } from 'react'
import { Icon } from '../shell/icons.jsx'
import { routeText } from './lld.js'
import { endpointMark } from './result.js'
import { FILE_BOX, allFiles, flattenTree, matchFiles, treeKey, treeNodes } from './lldLayout.js'
import { partNames } from './names.js'

// the small icon of a part by the kind of file it takes
const KIND_ICON = { service: 'server', schema: 'database', cache: 'cache', topic: 'queue' }

// the quiet mark at the right end of an endpoint row: a glyph for the eye, the words for a screen reader (and the row's own label)
const markOf = (row) => (row.lost ? { text: 'not connected', glyph: '!', cls: 'lld-todo' } : row.written ? { text: 'written', glyph: '✓', cls: 'lld-ok' } : { text: 'not written', glyph: '○', cls: 'lld-todo' })

// The mark of a row: the last Run's state when there is one, else (an endpoint row only) whether the code is written. A file row has a mark only after a Run.
const rowMark = (r) => {
  if (r.kind === 'endpoint') return r.state ? endpointMark(r.state) : markOf(r.lost ? { lost: true } : r.row)
  return r.kind === 'file' && r.state ? endpointMark(r.state) : null
}

// `states`: the last Run's per-endpoint result (result.js endpointStates), or null. `onNewFile(folder, name)` makes a helper file in a folder and returns
// the reason it could not, or null.
export const FileTree = ({ view, doc, catalog, roles, active, onOpen, onAdd, states = null, onNewFile = null }) => {
  const names = useMemo(() => partNames(doc, catalog, roles), [doc, catalog, roles])
  const nodes = useMemo(() => treeNodes(view, names, states), [view, names, states])
  // folders are open by default, so only the ones the reader closed are kept
  const [closed, setClosed] = useState(() => new Set())
  // "Go to file": only worth having when the list is long; typing shows the matching files alone
  const many = allFiles(view).length > FILE_BOX
  const [query, setQuery] = useState('')
  const found = useMemo(() => (many ? matchFiles(view, query) : []), [many, view, query])
  const rows = useMemo(
    () => (query.trim() && many ? flattenTree(found.map((f) => ({ id: `file:${f.path}`, kind: 'file', path: f.path, label: f.path, children: [] })), new Set()) : flattenTree(nodes, closed)),
    [nodes, closed, found, query, many],
  )
  // the one row in the tab order: the last one the reader was on, else the open file, else the first
  const [focusId, setFocusId] = useState(null)
  const list = useRef(null)
  const current = rows.find((r) => r.id === focusId) || rows.find((r) => r.path && r.path === active) || rows[0] || null

  // "New file" on a folder: the row whose name is being typed, the text and the reason it was refused
  const [adding, setAdding] = useState(null)
  const [draft, setDraft] = useState('')
  const [problem, setProblem] = useState('')
  const startAdd = (row) => {
    setClosed((s) => { const n = new Set(s); n.delete(row.id); return n })
    setAdding(row.id)
    setDraft('')
    setProblem('')
  }
  const finishAdd = (row) => {
    const why = onNewFile ? onNewFile(row.dir, draft) : 'New files are not available here.'
    if (why) return setProblem(why)
    setAdding(null)
    return setProblem('')
  }
  const flip = (id) => setClosed((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n })
  // what choosing a row does: a file opens, an endpoint opens its code (or, with no code yet, is added), a part with one file opens it, other folders open or close
  const activate = (row) => {
    if (row.kind === 'file') onOpen(row.path)
    else if (row.kind === 'endpoint') {
      if (row.lost) return
      if (row.row.present) onOpen(row.row.path, row.row.line)
      else if (row.row.path) onAdd(row.row)
    } else if (row.kind === 'part' && row.children.length === 1 && row.children[0].kind === 'file') onOpen(row.children[0].path)
    // a part's folder: its name opens its first file; the arrow opens and closes it
    else if (row.kind === 'folder' && row.addable && row.children[0]) onOpen(row.children[0].path)
    else flip(row.id)
  }
  const focusRow = (id) => {
    setFocusId(id)
    const el = list.current && [...list.current.querySelectorAll('[data-rid]')].find((e) => e.dataset.rid === id)
    if (el) el.focus()
  }
  const onKey = (e) => {
    // the keys of a button or of the new-file box are theirs, not the tree's
    if (e.target.closest('button, input')) return
    const i = rows.findIndex((r) => r.id === (current && current.id))
    const r = treeKey(rows, i, e.key)
    if (r.toggle || r.activate || r.index !== i) e.preventDefault()
    if (r.toggle) flip(rows[i].id)
    else if (r.activate) activate(rows[i])
    else if (r.index !== i) focusRow(rows[r.index].id)
  }

  return (
    <nav className="lld-list" aria-label="Files">
      {many && (
        <input
          className="lld-goto"
          type="search"
          aria-label="Go to file"
          placeholder="Go to file"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && found[0]) { onOpen(found[0].path); setQuery('') } }}
        />
      )}
      {rows.length === 0 && <p className="muted small">{query.trim() ? 'No file has that name.' : 'No part of your design takes code yet.'}</p>}
      <ul className="lld-tree" role="tree" aria-label="Files and endpoints" ref={list} onKeyDown={onKey}>
        {rows.map((r) => {
          const mk = rowMark(r)
          const selected = r.kind === 'file' && r.path === active
          const label = r.kind === 'endpoint' ? `${routeText(r.row.ep)}, ${r.row.ep.name}, ${mk.text || mk.words}` : r.kind === 'file' && mk ? `${r.label}, ${mk.words}` : undefined
          return (
            <Fragment key={r.id}>
            <li
              role="treeitem"
              data-rid={r.id}
              className={`lld-row lld-${r.kind} ${selected ? 'on' : ''}`}
              style={{ paddingLeft: `${0.375 + (r.level - 1) * 0.875}rem` }}
              aria-level={r.level}
              aria-setsize={r.setSize}
              aria-posinset={r.posInSet}
              aria-expanded={r.expandable ? r.expanded : undefined}
              aria-selected={r.kind === 'file' ? selected : undefined}
              aria-label={label}
              tabIndex={current && current.id === r.id ? 0 : -1}
              onFocus={() => setFocusId(r.id)}
              onClick={(e) => { if (!e.target.closest('button')) activate(r) }}
            >
              {r.expandable ? <button type="button" className="lld-chev" tabIndex={-1} aria-hidden="true" onClick={() => flip(r.id)}>{r.expanded ? '▾' : '▸'}</button> : <span className="lld-chev" aria-hidden="true" />}
              {r.kind === 'part' && <span className="lld-ico" aria-hidden="true"><Icon name={KIND_ICON[r.fileKind] || 'server'} size={14} /></span>}
              {r.kind === 'file' && <span className="lld-ico" aria-hidden="true"><Icon name="doc" size={14} /></span>}
              {r.kind === 'endpoint' ? (
                <>
                  <code className="lld-route">{routeText(r.row.ep)}</code>
                  {/* a file the reader edited is never rewritten: the endpoint waits here until they say where it goes */}
                  {!r.lost && !r.row.present && r.row.path && (
                    <button type="button" className="lld-add" tabIndex={-1} onClick={() => onAdd(r.row)} aria-label={`Add ${r.row.ep.name} here, to ${r.row.path}`}>Add it here</button>
                  )}
                  <span className={`lld-mark ${mk.cls}`} title={mk.text || mk.words} aria-hidden="true">{mk.glyph}</span>
                </>
              ) : (
                <>
                  <span className={r.kind === 'file' ? 'lld-name' : 'lld-dir'}>{r.kind === 'folder' && r.dir ? `${r.label}/` : r.label}</span>
                  {r.kind === 'part' && <span className="muted small lld-count-files">{r.count} {r.count === 1 ? 'file' : 'files'}</span>}
                  {r.note && <span className="muted small lld-note">{r.note}</span>}
                  {r.kind === 'folder' && r.addable && (
                    <button type="button" className="lld-newfile-btn" tabIndex={-1} onClick={() => startAdd(r)} aria-label={`New file in ${r.label}`} title="New file">+ New file</button>
                  )}
                  {r.kind === 'file' && mk && <span className={`lld-mark ${mk.cls}`} title={mk.words} aria-hidden="true">{mk.glyph}</span>}
                </>
              )}
            </li>
            {adding === r.id && (
              <li role="none" className="lld-newfile" style={{ paddingLeft: `${0.375 + r.level * 0.875}rem` }}>
                <form onSubmit={(e) => { e.preventDefault(); finishAdd(r) }}>
                  <input aria-label={`Name of the new file in ${r.label}`} placeholder="codes" value={draft} maxLength={41} spellCheck={false} autoFocus onChange={(e) => { setDraft(e.target.value); setProblem('') }} onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); setAdding(null) } }} />
                  <button type="submit" className="btn sm">Add</button>
                  <button type="button" className="btn ghost sm" onClick={() => setAdding(null)}>Cancel</button>
                </form>
                {problem && <p className="error small" role="alert">{problem}</p>}
              </li>
            )}
            </Fragment>
          )
        })}
      </ul>
    </nav>
  )
}
