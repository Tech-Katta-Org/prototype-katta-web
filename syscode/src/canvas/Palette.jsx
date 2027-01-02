import { memo, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { EngineContext } from '../engine/context.js'
import { isPassed, partOf } from '../engine/parts.js'
import { readCloud, saveCloud } from '../layout.js'
import { Icon } from '../shell/icons.jsx'
import { addAt } from './actions.js'
import { catalog } from './catalog.js'
import { CloudChoice } from './CloudChoice.jsx'
import { useDetails } from './details.js'
import { search } from './find.js'
import { sectionsOf } from './groups.js'
import { kindOf } from '../scene/kinds.js'

// how a result says whose part it is
const MAKERS = { aws: 'AWS', azure: 'Azure', gcp: 'Google Cloud' }

export const PICTURE_ONLY = 'Only for your picture'
// Why not the clients: the customers are drawn by the page and send the requests
const forPicture = (id) => isPassed(catalog, id) && catalog.blockOf(id) !== 'client'

// Why one group at the end: parts that the judge runs nothing for stood between parts that work, each with the same small words
export function pictureLast(sections) {
  const kept = sections.map((one) => ({ ...one, parts: one.parts.filter((part) => !forPicture(part.id)) })).filter((one) => one.parts.length)
  const drawn = sections.flatMap((one) => one.parts.filter((part) => forPicture(part.id)))
  return drawn.length ? [...kept, { title: PICTURE_ONLY, parts: drawn }] : kept
}

// Why the block's picture: a service is drawn as its plain part, so there are 35 pictures at most and never 188
const blocksOf = (parts) => [...new Set(parts.map((p) => catalog.blockOf(p.id)))].map((id) => catalog.byId.get(id))

// Why memo: typing changes the list on every key, and most rows stay as they were
const Row = memo(function Row({ part, picture, failed, summary, maker }) {
  const block = catalog.blockOf(part.id)
  return (
    <li>
      <button type="button" data-add={part.id} title={summary || `Add ${part.title}`}>
        {/* an empty place until the picture comes; the coloured square only when none can be made */}
        {picture ? <img className="pic" src={picture} alt="" draggable="false" /> : failed ? <span className="pic dot" style={{ '--c': `var(--k-${kindOf(block, catalog.byId.get(block).category).colour})` }} /> : <span className="pic" />}
        <span className="pname">
          <span>{part.title}</span>
          {maker && <small>{maker}</small>}
        </span>
      </button>
    </li>
  )
})

// Why the pictures come later and may not come: three.js loads lazily, and without WebGL a dot in the part's colour does.
// Why added to and never emptied: after a switch of the look the old picture of a part stays until its new one is ready
function usePictures(parts) {
  const [pictures, setPictures] = useState({})
  const [failed, setFailed] = useState(false)
  const [look, setLook] = useState(() => document.documentElement.dataset.look)
  useEffect(() => {
    const seen = new MutationObserver(() => setLook(document.documentElement.dataset.look))
    seen.observe(document.documentElement, { attributes: true, attributeFilter: ['data-look'] })
    return () => seen.disconnect()
  }, [])
  const ids = parts.map((p) => p.id).join()
  useEffect(() => {
    let gone = false
    const show = (made) => !gone && setPictures((old) => ({ ...old, ...made }))
    import('../scene/thumbs.js')
      .then((m) => !gone && m.pictures(parts, show))
      .then((made) => {
        if (gone) return
        setFailed(!made)
        if (made) show(made)
      })
      .catch(() => !gone && setFailed(true))
    return () => {
      gone = true
    }
  }, [ids, look])
  return { pictures, failed }
}

export function Palette({ editor, callers, surface, onAdded }) {
  const [open, setOpen] = useState(true)
  const [query, setQuery] = useState('')
  const [ghost, setGhost] = useState(null)
  const dragged = useRef(false)
  const [choice, setChoice] = useState(readCloud)
  const searching = Boolean(query.trim())
  // Why a word and not a yes: the services' own words are wanted once a cloud is chosen or something is typed, and each new such moment retries a failed load
  const details = useDetails(`${choice === 'plain' ? '' : choice}${searching ? '?' : ''}`)
  const found = useMemo(() => search(query, choice, details), [query, choice, details])
  // Why left out where the judge runs the drawing: a part it can not run would only be refused after it is drawn, connected and set
  const judged = Boolean(useContext(EngineContext))
  const sections = useMemo(() => {
    const all = found ? [{ parts: found }] : sectionsOf(choice)
    if (!judged) return all
    const usable = all.map((one) => ({ ...one, parts: one.parts.filter(({ id }) => isPassed(catalog, id) || partOf(catalog, id)) })).filter((one) => one.parts.length)
    // a search keeps its order of best match, and each of these says there what it is
    return found ? usable : pictureLast(usable)
  }, [found, choice, judged])
  const { pictures, failed } = usePictures(useMemo(() => blocksOf(sections.flatMap((s) => s.parts)), [sections]))
  const list = useRef(null)
  // a new list is read from its top
  useEffect(() => {
    if (list.current) list.current.scrollTop = 0
  }, [choice, query])
  const choose = (next) => {
    setChoice(next)
    saveCloud(next)
  }
  // Why on the list and not on each row: rows then take no handlers, so one that did not change is not drawn again
  const rowOf = (e) => catalog.byId.get(e.target.closest('[data-add]')?.dataset.add)

  const row = (part) => <Row key={part.id} part={part} picture={pictures[catalog.blockOf(part.id)]} failed={failed} summary={part.provider ? details?.[part.id]?.summary : part.summary} maker={found ? (judged && forPicture(part.id) ? PICTURE_ONLY.toLowerCase() : MAKERS[part.provider]) : undefined} />

  // Why pointer events and not HTML drag and drop: that one does not work with a finger
  const press = (e) => {
    const part = rowOf(e)
    if (e.button || !part) return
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
  const click = (e) => {
    const part = rowOf(e)
    if (!part) return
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
          <CloudChoice value={choice} onChange={choose} />
          <div className="plist" ref={list} onPointerDown={press} onClick={click}>
            {sections.map(({ title, parts }) => (
              <section key={title ?? 'found'}>
                {title && <h3>{title}</h3>}
                <ul aria-label={title ?? 'Search results'}>{parts.map(row)}</ul>
              </section>
            ))}
            {found && sections.every((one) => !one.parts.length) && <p className="none">{judged && found.length ? 'The judge can not run this part yet.' : 'No part by that name.'}</p>}
          </div>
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
