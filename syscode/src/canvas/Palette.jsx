import { useEffect, useRef, useState } from 'react'
import { Icon } from '../shell/icons.jsx'
import { addAt } from './actions.js'
import { catalog } from './catalog.js'
import { kindOf } from '../scene/kinds.js'

// the parts most designs are made of, shown before any search
const COMMON = ['client', 'cdn', 'load-balancer', 'server', 'cache', 'sql-database', 'key-value-store', 'queue', 'event-stream', 'worker']

export function matching(query) {
  const q = query.trim().toLowerCase()
  if (!q) return COMMON.map((id) => catalog.byId.get(id)).filter(Boolean)
  return catalog.components.filter((c) => [c.title, ...c.aliases].some((word) => word.toLowerCase().includes(q)))
}

// Why the pictures come later and may not come: three.js loads lazily, and without WebGL a dot in the part's colour does
function usePictures(parts) {
  const [pictures, setPictures] = useState({})
  const [look, setLook] = useState(() => document.documentElement.dataset.look)
  useEffect(() => {
    const seen = new MutationObserver(() => setLook(document.documentElement.dataset.look))
    seen.observe(document.documentElement, { attributes: true, attributeFilter: ['data-look'] })
    return () => seen.disconnect()
  }, [])
  const ids = parts.map((p) => p.id).join()
  useEffect(() => {
    let gone = false
    import('../scene/thumbs.js')
      .then((m) => !gone && m.pictures(parts))
      .then((made) => made && !gone && setPictures(made))
      .catch(() => {})
    return () => {
      gone = true
    }
  }, [ids, look])
  return pictures
}

export function Palette({ editor, callers, surface, onAdded }) {
  const [open, setOpen] = useState(true)
  const [query, setQuery] = useState('')
  const [ghost, setGhost] = useState(null)
  const dragged = useRef(false)
  const shown = matching(query)
  const pictures = usePictures(shown)

  // Why pointer events and not HTML drag and drop: that one does not work with a finger
  const press = (part) => (e) => {
    if (e.button) return
    dragged.current = false
    const start = [e.clientX, e.clientY]
    const move = (m) => {
      if (!dragged.current && Math.hypot(m.clientX - start[0], m.clientY - start[1]) < 8) return
      dragged.current = true
      setGhost({ title: part.title, x: m.clientX, y: m.clientY })
    }
    const end = (u) => {
      removeEventListener('pointermove', move)
      removeEventListener('pointerup', end)
      removeEventListener('pointercancel', end)
      setGhost(null)
      const pos = dragged.current && u.type === 'pointerup' && surface.current?.at(u.clientX, u.clientY)
      if (pos) addAt(editor, part.id, { pos, callers })
    }
    addEventListener('pointermove', move)
    addEventListener('pointerup', end)
    addEventListener('pointercancel', end)
  }
  const click = (part) => () => {
    if (dragged.current) return void (dragged.current = false)
    addAt(editor, part.id, { around: surface.current?.centre(), callers })
    onAdded()
  }

  return (
    <div className={open ? 'palette' : 'palette closed'}>
      <button type="button" className="ptoggle" aria-expanded={open} aria-label={open ? 'Collapse parts' : 'Show parts'} onClick={() => setOpen(!open)}>
        <Icon name={open ? 'left' : 'right'} />
        {open && <span>Parts</span>}
      </button>
      {open && (
        <>
          <input type="search" className="pfind" placeholder="Search all parts" aria-label="Search all parts" value={query} onChange={(e) => setQuery(e.target.value)} />
          <ul>
            {shown.map((part) => (
              <li key={part.id}>
                <button type="button" data-add={part.id} title={`Add ${part.title}`} onPointerDown={press(part)} onClick={click(part)}>
                  {pictures[part.id] ? <img className="pic" src={pictures[part.id]} alt="" draggable="false" /> : <span className="pic dot" style={{ '--c': `var(--k-${kindOf(part.id, part.category).colour})` }} />}
                  <span>{part.title}</span>
                </button>
              </li>
            ))}
            {!shown.length && <li className="none">No part by that name.</li>}
          </ul>
        </>
      )}
      {ghost && (
        <div className="ghost" style={{ transform: `translate(${ghost.x + 8}px, ${ghost.y + 8}px)` }} aria-hidden="true">
          {ghost.title}
        </div>
      )}
    </div>
  )
}
