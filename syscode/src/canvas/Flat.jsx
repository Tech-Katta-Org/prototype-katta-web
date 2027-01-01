import { useEffect, useMemo, useRef, useState } from 'react'
import { HANDLE_OFFSET, handlePoints } from '@renovate/canvas/connect.js'
import { NODE_H, NODE_W, arrowHead, fitView, panBy, pxPerUnit, toWorld, zoomAt, DEFAULT_VIEW } from '@renovate/canvas/geometry.js'
import { bandsOf, coveredBy, cut } from './covered.js'
import { describer } from './describe.js'
import { Chip } from './Chip.jsx'
import { arrowRef, partRef, zoneRef } from './editor.js'
import { wrap } from './names.js'
import { routes } from './routes.js'
import { useShowMarked } from './useShowMarked.js'
import { beginPress } from './press.js'
import { straight } from './zones.js'

// Why measured: letters differ too much in width to count them. A name wider than its box is pressed to fit, once per name
const squeeze = (text) => {
  if (text?.getComputedTextLength() > NODE_W - 0.4) {
    text.setAttribute('textLength', NODE_W - 0.4)
    text.setAttribute('lengthAdjust', 'spacingAndGlyphs')
  }
}

// Why SVG of the same document: the accessible view, and the whole editor where 3D cannot run
export function Flat({ editor, state, words, fit, surface, load }) {
  const svg = useRef(null)
  const [size, setSize] = useState(null)
  const [view, setView] = useState(null)
  const press = useRef(null)
  // where the pointer is while an arrow is being made
  const [aim, setAim] = useState(null)
  // whether the reader has moved the view, and the Fit press last obeyed
  const moved = useRef(false)
  const lastFit = useRef(fit)
  const { doc, selected, connecting } = state
  const picked = (kind, id) => selected?.kind === kind && selected.id === id
  const describe = useMemo(() => describer(doc, words), [doc, words])
  // Why by nodes and edges: a new pick or a renamed zone moves no arrow
  const drawn = useMemo(() => routes(doc), [doc.nodes, doc.edges])
  // a press asks for the arrow as it is drawn, round the boxes
  const route = (a, b) => drawn.get(`${a.id}>${b.id}`) ?? straight(a, b)

  useEffect(() => {
    const el = svg.current
    const sized = new ResizeObserver(() => el.clientWidth && setSize({ w: el.clientWidth, h: el.clientHeight }))
    sized.observe(el)
    return () => sized.disconnect()
  }, [])
  // framed when first measured, on Fit and on a resize of an untouched view; never after an edit or over the reader's own view
  useEffect(() => {
    if (!size || (moved.current && lastFit.current === fit)) return
    moved.current = false
    lastFit.current = fit
    const right = coveredBy(svg.current)
    const { top, foot } = bandsOf(size.h)
    const framed = fitView(editor.getState().doc, { w: size.w - right, h: size.h - top - foot })
    // the drawing is centred in what the card and the two lines leave free
    const unit = pxPerUnit(framed.dist)
    setView({ ...framed, target: [framed.target[0] + right / 2 / unit, framed.target[1], framed.target[2] + (foot - top) / 2 / unit] })
  }, [size, fit])

  useShowMarked({ svg, size, state, moved, setView })

  const shown = view ?? DEFAULT_VIEW
  const box = size ?? { w: 600, h: 400 }
  const unit = pxPerUnit(shown.dist)
  const at = (e) => {
    const r = svg.current.getBoundingClientRect()
    return [e.clientX - r.left, e.clientY - r.top]
  }

  // Why not passive: the wheel zooms the drawing instead of scrolling the page
  useEffect(() => {
    const el = svg.current
    const wheel = (e) => {
      e.preventDefault()
      const [x, y] = at(e)
      moved.current = true
      setView((v) => v && zoomAt(v, { w: el.clientWidth, h: el.clientHeight }, x, y, Math.exp(e.deltaY * 0.0012)))
    }
    el.addEventListener('wheel', wheel, { passive: false })
    return () => el.removeEventListener('wheel', wheel)
  }, [])

  // what the toolbar and palette ask of whichever view is showing
  useEffect(() => {
    surface.current = {
      centre: () => [shown.target[0], shown.target[2]],
      // whether any of the drawing is under the card or outside the panel
      cut: () => Boolean(size) && cut(editor.getState().doc, shown, size, coveredBy(svg.current)),
      at(x, y) {
        const r = svg.current.getBoundingClientRect()
        return x < r.left || x > r.right || y < r.top || y > r.bottom ? null : toWorld(shown, box, x - r.left, y - r.top)
      },
    }
  })
  useEffect(() => () => void (surface.current = null), [])

  const partUnder = (e) => document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-part]')?.dataset.part ?? null
  const down = (e) => {
    // Why one pointer and the main button: a second finger or a right click must not drag what the first one holds
    if (e.button !== 0 || press.current) return
    // Why first: a number still being typed is saved to its own part when the box loses focus, before this press selects another
    svg.current.focus({ preventScroll: true })
    svg.current.setPointerCapture(e.pointerId)
    const [x, y] = at(e)
    const handle = e.target.closest('[data-handle]')?.dataset.handle ?? null
    const id = handle ? null : (e.target.closest('[data-part]')?.dataset.part ?? null)
    press.current = { pointer: e.pointerId, x, y, startX: x, startY: y, act: beginPress(editor, { id, handle, point: toWorld(shown, box, x, y), route }) }
  }
  const move = (e) => {
    const [x, y] = at(e)
    if (editor.getState().connecting?.from) setAim(toWorld(shown, box, x, y))
    const p = press.current
    if (p?.pointer !== e.pointerId) return
    // the button was let go where this page could not see it
    if (!e.buttons) return up(e)
    // below this a press is a click, not a drag
    if (!p.started && Math.hypot(x - p.startX, y - p.startY) < 4) return
    p.started = true
    if (p.act.pan) {
      moved.current = true
      setView(panBy(shown, x - p.x, y - p.y))
    } else p.act.move(toWorld(shown, box, x, y))
    p.x = x
    p.y = y
  }
  const up = (e) => {
    const p = press.current
    if (p?.pointer !== e.pointerId) return
    press.current = null
    p.act.end(partUnder(e), Boolean(p.started))
    editor.seal()
  }
  // Enter or Space does what a click does, so the arrow and the pick need no mouse
  const enter = (ref) => (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return
    e.preventDefault()
    if (ref.kind === 'part' && editor.getState().connecting) editor.connectPress(ref.id)
    else {
      editor.select(ref)
      // Why the focus moves to the card: Tab from here selects the next part, so the card of this one could not be reached.
      // To the card itself and not a field: C, the arrows and Delete must keep working, and in a list C would change the caller.
      requestAnimationFrame(() => svg.current?.parentElement.querySelector('.settings')?.focus())
    }
  }

  const nodes = new Map(doc.nodes.map((n) => [n.id, n]))
  // larger boxes first, so a box inside another is drawn on top of it
  const groups = [...doc.groups].sort((a, b) => b.size[0] * b.size[1] - a.size[0] * a.size[1])
  const viewBox = `${shown.target[0] - box.w / unit / 2} ${shown.target[2] - box.h / unit / 2} ${box.w / unit} ${box.h / unit}`

  const from = connecting?.from && nodes.get(connecting.from)
  const chosen = selected?.kind === 'part' && nodes.get(selected.id)

  return (
    <svg ref={svg} className={connecting ? 'flat linking' : 'flat'} viewBox={viewBox} tabIndex={-1} role="group" aria-label="Drawing. Tab moves between parts and arrows, arrow keys move one, C connects, Delete removes it." onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
      {/* focus picks only for the keyboard: a press decides by itself, and one that pans must pick nothing */}
      {groups.map((g) => {
        const [left, top] = [g.pos[0] - g.size[0] / 2, g.pos[2] - g.size[1] / 2]
        return (
          <g key={g.id} data-zone={g.id} className={`box ${g.kind}${picked('zone', g.id) ? ' on' : ''}`} tabIndex={0} role="button" aria-pressed={picked('zone', g.id)} aria-label={g.label || g.kind} onFocus={() => !press.current && editor.select(zoneRef(g.id))} onKeyDown={enter(zoneRef(g.id))}>
            <rect x={left} y={top} width={g.size[0]} height={g.size[1]} rx="0.4" />
            <text x={left + 0.4} y={top + 0.9}>
              {g.label || g.kind}
            </text>
            {picked('zone', g.id) && [0, 1].flatMap((i) => [0, 1].map((j) => <rect key={`${i}${j}`} className="corner" x={left + i * g.size[0] - 0.35} y={top + j * g.size[1] - 0.35} width="0.7" height="0.7" />))}
          </g>
        )
      })}
      {doc.edges.map((e) => {
        const a = nodes.get(e.from)
        const b = nodes.get(e.to)
        if (!a || !b) return null
        const points = route(a, b)
        const [[x1, z1], [x2, z2]] = points.slice(-2)
        // the head sits on the last piece, and the line stops at its base
        const head = arrowHead({ x1, z1, x2, z2 }, 0.8, 0.6)
        const ref = arrowRef(e.from, e.to)
        return (
          <g key={ref.id} data-arrow={ref.id} className={picked('arrow', ref.id) ? 'arrow on' : 'arrow'} tabIndex={0} role="button" aria-pressed={picked('arrow', ref.id)} aria-label={`Arrow from ${describe(a).title} to ${describe(b).title}`} onFocus={() => !press.current && editor.select(ref)} onKeyDown={enter(ref)}>
            <polyline points={[...points.slice(0, -1), [head.x2, head.z2]].join(' ')} />
            <polygon points={head.points} />
          </g>
        )
      })}
      {from && aim && <line className="aim" x1={from.pos[0]} y1={from.pos[2]} x2={aim[0]} y2={aim[1]} />}
      {doc.nodes.map((n) => {
        const look = describe(n)
        const full = load?.get(n.id)
        const small = [look.sizes, look.serves].filter(Boolean).join(' · ')
        const [x, , z] = n.pos
        const callers = doc.edges.filter((e) => e.from === n.id).map((e) => describe(nodes.get(e.to)).title)
        const name = wrap(look.short)
        // Why: two lines and the small line need the whole box, so the first starts just under the chip
        // Why higher after a run: the word of the part's state takes the box's lower part
        const lines = name.length > 1 ? (full ? [-0.34, 0.4] : small ? [-0.1, 0.64] : [0.02, 0.82]) : [small || full ? 0.05 : 0.25]
        return (
          <g
            key={n.id}
            data-part={n.id}
            className={`node${picked('part', n.id) || connecting?.from === n.id ? ' on' : ''}${state.marks[n.id] ? ' bad' : ''}${full ? ` in-${full.state}` : ''}`}
            tabIndex={0}
            role="button"
            aria-pressed={picked('part', n.id)}
            aria-label={[look.title, small, callers.length ? `calls ${callers.join(', ')}` : '', state.marks[n.id] ? 'named in the result' : '', full ? `in the run: ${full.word}` : ''].filter(Boolean).join(', ')}
            onFocus={() => !press.current && editor.select(partRef(n.id))}
            onKeyDown={enter(partRef(n.id))}
          >
            <title>{look.title}</title>
            <rect x={x - NODE_W / 2} y={z - NODE_H / 2} width={NODE_W} height={NODE_H} rx="0.4" />
            <Chip x={x - NODE_W / 2 + 0.22} y={z - NODE_H / 2 + 0.22} colour={look.colour} />
            {/* keyed by the words, so a changed line is measured again */}
            {name.map((line, i) => (
              <text key={`${i} ${line}`} ref={squeeze} x={x} y={z + lines[i]}>
                {line}
              </text>
            ))}
            {small && !full && (
              <text className="sub" x={x} y={z + (name.length > 1 ? 1.29 : 0.9)}>
                {small}
              </text>
            )}
            {/* Why inside the box: the name stays whole above it, and the drag dot under a picked part does not cover the word */}
            {full && (
              <g className="load">
                <rect x={x - 2.1} y={z + 0.55} width="4.2" height="0.8" rx="0.4" />
                <text x={x} y={z + 1.16}>
                  ● {full.word}
                </text>
              </g>
            )}
            {/* a sign beside the colour, so the mark does not rely on colour alone */}
            {state.marks[n.id] && (
              <text className="flag" x={x + NODE_W / 2 - 0.55} y={z - NODE_H / 2 + 0.85}>
                !
              </text>
            )}
          </g>
        )
      })}
      {chosen &&
        !connecting &&
        handlePoints({ x0: chosen.pos[0] - NODE_W / 2, x1: chosen.pos[0] + NODE_W / 2, y0: chosen.pos[2] - NODE_H / 2, y1: chosen.pos[2] + NODE_H / 2 }, HANDLE_OFFSET / unit).map((h) => (
          <circle key={h.side} data-handle={chosen.id} className="handle" cx={h.x} cy={h.y} r={6 / unit}>
            <title>Drag to connect</title>
          </circle>
        ))}
    </svg>
  )
}
