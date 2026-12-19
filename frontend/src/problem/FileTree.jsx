// FileTree: the Files view of the code screen's sidebar: one row per file that takes code, its endpoints under it, the endpoints no server reaches and the unused
// files (FRONTEND.md 6.4). An accessible tree: role=tree, one row in the tab order, arrow keys, Home / End, Enter. The rows and keys are lldLayout.js's, so they are tests.
import { useMemo, useRef, useState } from 'react'
import { routeText } from './lld.js'
import { flattenTree, treeKey, treeNodes } from './lldLayout.js'
import { partNames } from './names.js'

// the word and the colour class of one endpoint; words as well as colour, so the state never rests on colour alone
const stateOf = (row) => (row.lost ? { text: 'not connected', cls: 'lld-todo' } : row.written ? { text: 'written', cls: 'lld-ok' } : { text: 'not written', cls: 'lld-todo' })

export const FileTree = ({ view, doc, catalog, roles, active, onOpen, onAdd }) => {
  const names = useMemo(() => partNames(doc, catalog, roles), [doc, catalog, roles])
  const nodes = useMemo(() => treeNodes(view, names), [view, names])
  // folders are open by default, so only the ones the reader closed are kept
  const [closed, setClosed] = useState(() => new Set())
  const rows = useMemo(() => flattenTree(nodes, closed), [nodes, closed])
  // the one row in the tab order: the last one the reader was on, else the open file, else the first
  const [focusId, setFocusId] = useState(null)
  const list = useRef(null)
  const current = rows.find((r) => r.id === focusId) || rows.find((r) => r.path && r.path === active) || rows[0] || null

  const flip = (id) => setClosed((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n })
  // what choosing a row does: a file opens, an endpoint opens its code (or, with no code yet, is added), a folder opens or closes
  const activate = (row) => {
    if (row.kind === 'file') onOpen(row.path)
    else if (row.kind === 'endpoint') {
      if (row.lost) return
      if (row.row.present) onOpen(row.row.path, row.row.line)
      else if (row.row.path) onAdd(row.row)
    } else flip(row.id)
  }
  const focusRow = (id) => {
    setFocusId(id)
    const el = list.current && [...list.current.querySelectorAll('[data-rid]')].find((e) => e.dataset.rid === id)
    if (el) el.focus()
  }
  const onKey = (e) => {
    if (e.target.closest('button')) return
    const i = rows.findIndex((r) => r.id === (current && current.id))
    const r = treeKey(rows, i, e.key)
    if (r.toggle || r.activate || r.index !== i) e.preventDefault()
    if (r.toggle) flip(rows[i].id)
    else if (r.activate) activate(rows[i])
    else if (r.index !== i) focusRow(rows[r.index].id)
  }

  return (
    <nav className="lld-list" aria-label="Files">
      {rows.length === 0 && <p className="muted small">No part of your design takes code yet.</p>}
      <ul className="lld-tree" role="tree" aria-label="Files and endpoints" ref={list} onKeyDown={onKey}>
        {rows.map((r) => {
          const st = r.kind === 'endpoint' ? stateOf(r.lost ? { lost: true } : r.row) : null
          const selected = r.kind === 'file' && r.path === active
          const label = r.kind === 'endpoint' ? `${routeText(r.row.ep)}, ${r.row.ep.name}, ${st.text}` : undefined
          return (
            <li
              key={r.id}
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
              {r.kind === 'endpoint' ? (
                <>
                  <code className="lld-route">{routeText(r.row.ep)}</code>
                  <span className={`lld-state ${st.cls}`}>{st.text}</span>
                  {/* a file the reader edited is never rewritten: the endpoint waits here until they say where it goes */}
                  {!r.lost && !r.row.present && r.row.path && (
                    <button type="button" className="btn sm lld-add" tabIndex={-1} onClick={() => onAdd(r.row)} aria-label={`Add ${r.row.ep.name} here, to ${r.row.path}`}>Add it here</button>
                  )}
                </>
              ) : (
                <>
                  <span className={r.kind === 'file' ? 'lld-name' : 'lld-dir'}>{r.label}</span>
                  {r.detail && <span className="muted small lld-detail">{r.detail}</span>}
                  {r.note && <span className="muted small lld-note">{r.note}</span>}
                </>
              )}
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
