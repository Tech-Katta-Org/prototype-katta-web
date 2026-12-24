import { useEffect, useMemo, useRef, useState } from 'react'
import { NODE_H, NODE_W, arrowHead, edgeLine, fitView, panBy, pxPerUnit, toWorld, zoomAt, DEFAULT_VIEW } from '@renovate/canvas/geometry.js'
import { moveTo } from './actions.js'
import { describer } from './describe.js'

// the most letters a part's box holds at its type size
const FITS = 15
const clip = (text) => (text.length > FITS ? `${text.slice(0, FITS - 1)}…` : text)

// Why SVG of the same document: the accessible view, and the whole editor where 3D cannot run
export function Flat({ editor, state, words, fit }) {
  const svg = useRef(null)
  const [size, setSize] = useState(null)
  const [view, setView] = useState(null)
  const press = useRef(null)
  const presses = useRef(0)
  // whether the reader has moved the view, and the Fit press last obeyed
  const moved = useRef(false)
  const lastFit = useRef(fit)
  const { doc, selected } = state
  const describe = useMemo(() => describer(doc, words), [doc, words])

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
    setView(fitView(editor.getState().doc, size))
  }, [size, fit])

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

  const down = (e) => {
    // Why one pointer and the main button: a second finger or a right click must not drag what the first one holds
    if (e.button !== 0 || press.current) return
    const id = e.target.closest('[data-part]')?.dataset.part ?? null
    svg.current.setPointerCapture(e.pointerId)
    editor.select(id)
    const [x, y] = at(e)
    const node = id && doc.nodes.find((n) => n.id === id)
    const [wx, wz] = toWorld(shown, box, x, y)
    const pointer = e.pointerId
    press.current = node ? { pointer, id, dx: node.pos[0] - wx, dz: node.pos[2] - wz, key: `drag:2d:${++presses.current}` } : { pointer, x, y }
  }
  const move = (e) => {
    const p = press.current
    if (p?.pointer !== e.pointerId) return
    // the button was let go where this page could not see it
    if (!e.buttons) return up(e)
    const [x, y] = at(e)
    if (p.id) {
      const [wx, wz] = toWorld(shown, box, x, y)
      moveTo(editor, p.id, wx + p.dx, wz + p.dz, p.key)
    } else {
      moved.current = true
      setView(panBy(shown, x - p.x, y - p.y))
      press.current = { ...p, x, y }
    }
  }
  const up = (e) => {
    if (press.current?.pointer !== e.pointerId) return
    press.current = null
    editor.seal()
  }

  const nodes = new Map(doc.nodes.map((n) => [n.id, n]))
  // larger boxes first, so a box inside another is drawn on top of it
  const groups = [...doc.groups].sort((a, b) => b.size[0] * b.size[1] - a.size[0] * a.size[1])
  const viewBox = `${shown.target[0] - box.w / unit / 2} ${shown.target[2] - box.h / unit / 2} ${box.w / unit} ${box.h / unit}`

  return (
    <svg ref={svg} className="flat" viewBox={viewBox} tabIndex={-1} role="group" aria-label="Drawing. Tab moves between parts, arrow keys move one, Delete removes it." onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
      {groups.map((g) => (
        <g key={g.id} className={`box ${g.kind}`}>
          <rect x={g.pos[0] - g.size[0] / 2} y={g.pos[2] - g.size[1] / 2} width={g.size[0]} height={g.size[1]} rx="0.4" />
          <text x={g.pos[0] - g.size[0] / 2 + 0.4} y={g.pos[2] - g.size[1] / 2 + 0.9}>
            {g.label || g.kind}
          </text>
        </g>
      ))}
      {doc.edges.map((e) => {
        const a = nodes.get(e.from)
        const b = nodes.get(e.to)
        if (!a || !b) return null
        const line = edgeLine(a, b)
        const head = arrowHead(line, 0.8, 0.6)
        return (
          <g key={`${e.from}>${e.to}`} className="arrow">
            <line x1={line.x1} y1={line.z1} x2={head.x2} y2={head.z2} />
            <polygon points={head.points} />
          </g>
        )
      })}
      {doc.nodes.map((n) => {
        const look = describe(n)
        const small = [look.sizes, look.serves].filter(Boolean).join(' · ')
        const [x, , z] = n.pos
        const callers = doc.edges.filter((e) => e.from === n.id).map((e) => describe(nodes.get(e.to)).title)
        return (
          <g
            key={n.id}
            data-part={n.id}
            className={n.id === selected ? 'node on' : 'node'}
            tabIndex={0}
            role="button"
            aria-pressed={n.id === selected}
            aria-label={[look.title, small, callers.length ? `calls ${callers.join(', ')}` : ''].filter(Boolean).join(', ')}
            onFocus={() => editor.select(n.id)}
          >
            <title>{look.title}</title>
            <rect x={x - NODE_W / 2} y={z - NODE_H / 2} width={NODE_W} height={NODE_H} rx="0.4" />
            <circle cx={x - NODE_W / 2 + 0.55} cy={z - NODE_H / 2 + 0.55} r="0.22" style={{ fill: `var(--k-${look.colour})` }} />
            <text x={x} y={small ? z : z + 0.25}>
              {clip(look.title)}
            </text>
            {small && (
              <text className="sub" x={x} y={z + 0.9}>
                {small}
              </text>
            )}
          </g>
        )
      })}
    </svg>
  )
}
