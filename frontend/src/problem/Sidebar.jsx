// Sidebar: the components list on the left of the canvas. Search, provider chips, results grouped by category; a row is
// dragged onto the canvas to place a part (HTML5 drag and drop, so no extra library).
import { memo, useEffect, useMemo, useState } from 'react'
import { buildSearchIndex, searchComponents } from '../canvas/search.js'
import { kindOfComponent } from '../canvas/scene3d.js'
import { useTheme } from '../shell/useTheme.js'
import { onThumbs, renderThumbs } from '../world/thumbs.js'
import { Thumb } from './Thumb.jsx'

// the type the canvas accepts in a drop, so dragging a link or a file from elsewhere is ignored
export const DRAG_TYPE = 'application/x-katta-component'
// The component being dragged from this list right now, or null. Why: a browser hides a drag's data until the drop, but the canvas must know the part while
// it is still over an arrow, to highlight the arrow it would sit on (D2).
export const dragging = { id: null }

// `rev` changes when a batch of thumbnails lands, so the memo lets the row redraw its picture and not otherwise
const Row = memo(({ c, catalog, kind, theme, rev, compact, onAdd }) => (
  <li
    className="comp-row"
    // Why the whole row acts as the add button when folded: the real "+" button is hidden then (no room), and a folded row is only an icon, so the icon itself must be
    // the control, with a name for a screen reader (the visible title is hidden too) and Enter / Space for a keyboard.
    {...(compact
      ? {
          role: 'button',
          tabIndex: 0,
          'aria-label': `Add ${c.title} to the canvas`,
          onClick: () => onAdd(c.id),
          onKeyDown: (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              onAdd(c.id)
            }
          },
        }
      : {})}
    draggable
    onDragStart={(e) => {
      e.dataTransfer.setData(DRAG_TYPE, c.id)
      // text/plain too: some browsers refuse to start a drag with only a custom type
      e.dataTransfer.setData('text/plain', c.id)
      e.dataTransfer.effectAllowed = 'copy'
      dragging.id = c.id
    }}
    // Why on end too: a drag dropped outside the canvas (or cancelled with Esc) must not leave a stale part for the next highlight
    onDragEnd={() => { dragging.id = null }}
    title={c.summary}
    data-component={c.id}
  >
    <Thumb kind={kind} theme={theme} />
    <span className="comp-text">
    <span className="comp-title">{c.title}</span>
    {!compact && c.provider && (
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
    </span>
    {/* Why a real button: a drag needs a mouse (and a long press on a phone), so a keyboard or a tap had no way to add a part (FRONTEND.md 8: every control reachable by keyboard) */}
    <button type="button" className="icon-btn sm comp-add" aria-label={`Add ${c.title} to the canvas`} title="Add to the canvas" onClick={() => onAdd(c.id)}>+</button>
  </li>
))

// `onAdd(componentId)` puts a part on the canvas without a drop point (the row's + button).
// `sheet` is the phone layout: the list is a bottom sheet that the toolbar's "Parts" button opens (`open`) and `onClose` shuts. Why: a 250 px side list leaves no room
// for the drawing on a phone, and a sheet gives the list the whole width while it is needed.
export const Sidebar = ({ catalog, thumbs3d, onAdd, sheet = false, open = false, onClose = () => {} }) => {
  const { theme } = useTheme()
  const [query, setQuery] = useState('')
  // "folds to a strip of icons" (FRONTEND.md 4.4): the picture stays, the words go, which makes room for the drawing
  const [foldedChoice, setFolded] = useState(false)
  // Why folding is ignored in a sheet: a sheet is as wide as the screen, so there is nothing to gain from icons only, and a fold chosen on a desktop must not leave a phone with unnamed icons
  const folded = foldedChoice && !sheet
  // one subscription for the whole list: a batch of thumbnails bumps `rev`, which the rows see as a changed prop
  const [rev, setRev] = useState(0)
  useEffect(() => onThumbs(() => setRev((n) => n + 1)), [])
  // render the 3D thumbnails once the engine is up (and again for the other theme the first time it is on)
  useEffect(() => {
    if (thumbs3d) void renderThumbs(theme)
  }, [thumbs3d, theme])
  // the model of each component, worked out once per catalog and not per row per render
  const kinds = useMemo(() => new Map(catalog.components.map((c) => [c.id, kindOfComponent(c.id, catalog)])), [catalog])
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
    // Why `hidden` and not unmounting: the search text and the thumbnails survive closing the sheet. Escape closes it, as it does any dialog.
    <aside
      className={`sidebar ${folded ? 'is-folded' : ''} ${sheet ? 'is-sheet' : ''}`}
      hidden={sheet && !open}
      id="parts-sheet"
      {...(sheet ? { role: 'dialog', 'aria-label': 'Parts' } : {})}
      onKeyDown={sheet ? (e) => e.key === 'Escape' && onClose() : undefined}
    >
      {sheet ? (
        <button type="button" className="btn sm sheet-close" onClick={onClose}>Done</button>
      ) : (
        <button type="button" className="icon-btn sm sidebar-fold" onClick={() => setFolded(!folded)} aria-pressed={folded} aria-label={folded ? 'Show component names' : 'Fold the components to icons'} title={folded ? 'Show names' : 'Fold to icons'}>
          {folded ? '›' : '‹'}
        </button>
      )}
      {!folded && <input className="search" type="search" placeholder="Search components" aria-label="Search components" value={query} onChange={(e) => setQuery(e.target.value)} />}
      {!folded && <div className="chips-row">
        {chips.map((p) => (
          <button key={p.id} className={`pill ${providers.has(p.id) ? 'on' : ''}`} onClick={() => toggle(p.id)} aria-pressed={providers.has(p.id)}>
            {p.title}
          </button>
        ))}
      </div>}
      <div className="comp-list">
        {groups.length === 0 && !folded && <p className="muted small pad">Nothing matches.</p>}
        {groups.map(({ category, items }) => (
          <section key={category.id}>
            {!folded && <h4>{category.title}</h4>}
            <ul>
              {items.map((c) => (
                <Row key={c.id} c={c} catalog={catalog} kind={kinds.get(c.id)} theme={theme} rev={rev} compact={folded} onAdd={onAdd} />
              ))}
            </ul>
          </section>
        ))}
      </div>
    </aside>
  )
}
