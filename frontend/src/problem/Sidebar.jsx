// Sidebar: the components list on the left of the canvas. Search, provider chips, results grouped by category; a row is
// dragged onto the canvas to place a part (HTML5 drag and drop, so no extra library).
import { memo, useMemo, useState } from 'react'
import { buildSearchIndex, searchComponents } from '../canvas/search.js'

// the type the canvas accepts in a drop, so dragging a link or a file from elsewhere is ignored
export const DRAG_TYPE = 'application/x-katta-component'

const Row = memo(({ c, catalog }) => (
  <li
    className="comp-row"
    draggable
    onDragStart={(e) => {
      e.dataTransfer.setData(DRAG_TYPE, c.id)
      // text/plain too: some browsers refuse to start a drag with only a custom type
      e.dataTransfer.setData('text/plain', c.id)
      e.dataTransfer.effectAllowed = 'copy'
    }}
    title={c.summary}
    data-component={c.id}
  >
    <span className="comp-title">{c.title}</span>
    {c.provider && (
      <span className="comp-sub muted small">
        {catalog.providerTitle.get(c.provider)} · fills {catalog.blockTitle(c.block)}
        {c.docs && (
          <>
            {' · '}
            <a href={c.docs} target="_blank" rel="noopener noreferrer" draggable={false} onClick={(e) => e.stopPropagation()}>docs</a>
          </>
        )}
      </span>
    )}
  </li>
))

export const Sidebar = ({ catalog }) => {
  const [query, setQuery] = useState('')
  const [providers, setProviders] = useState(() => new Set())
  // the index is built once per catalog, the filter once per change of input (not per render)
  const index = useMemo(() => buildSearchIndex(catalog), [catalog])
  const groups = useMemo(() => searchComponents(index, catalog, { query, providers }), [index, catalog, query, providers])

  const chips = [{ id: 'generic', title: 'Generic' }, ...catalog.providers]
  const toggle = (id) =>
    setProviders((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })

  return (
    <aside className="sidebar">
      <input className="search" type="search" placeholder="Search components" aria-label="Search components" value={query} onChange={(e) => setQuery(e.target.value)} />
      <div className="chips-row">
        {chips.map((p) => (
          <button key={p.id} className={`pill ${providers.has(p.id) ? 'on' : ''}`} onClick={() => toggle(p.id)} aria-pressed={providers.has(p.id)}>
            {p.title}
          </button>
        ))}
      </div>
      <div className="comp-list">
        {groups.length === 0 && <p className="muted small pad">Nothing matches.</p>}
        {groups.map(({ category, items }) => (
          <section key={category.id}>
            <h4>{category.title}</h4>
            <ul>
              {items.map((c) => (
                <Row key={c.id} c={c} catalog={catalog} />
              ))}
            </ul>
          </section>
        ))}
      </div>
    </aside>
  )
}
