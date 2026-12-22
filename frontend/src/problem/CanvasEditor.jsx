// CanvasEditor: the 2D top-down SVG canvas of canvas format 1 (the flat view of FRONTEND.md 5.1; Canvas3D is the other view of the same document). x is horizontal, z vertical, y is kept
// as loaded. Parts are flat cards in the colour their 3D model wears (FRONTEND.md 5.3), so the two views read as one picture. It draws the document and turns pointer, wheel, drop and key events into the pure operations in canvas/doc.js;
// it keeps no copy of the design, only transient state for a gesture in progress.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import * as ops from '../canvas/doc.js'
import { HANDLE_OFFSET, hitSize } from '../canvas/connect.js'
import { NODE_H, NODE_W, arrowHead, edgeLine, fitView, nodeAt, panBy, partInView, pxPerUnit, toWorld, zoomAt } from '../canvas/geometry.js'
import { CLEAR_PAD, clearanceShift, freeArea, keepAllMove } from '../canvas/clearance.js'
import { uiScale } from '../scale.js'
import { pinchStep } from '../canvas/gestures.js'
import { kindOfComponent, titleOf } from '../canvas/scene3d.js'
import { fitLines } from '../canvas/textFit.js'
import { reducedMotion } from '../world/view-pref.js'
import { drawnOverlay } from './result.js'
import { ConnectHandles } from './ConnectHandles.jsx'
import { DRAG_TYPE, dragging } from './Sidebar.jsx'
import { edgeNear2d, insertMode } from '../canvas/assist.js'

// the saved camera back into a view; a canvas without one gets undefined (the editor then fits the drawing)
const viewFromDoc = (v) => (v ? { target: v.target, dist: v.dist, yaw: v.yaw, pitch: v.pitch } : null)
// how long the camera must rest before it is written to the document, so panning is one edit and not a hundred
const VIEW_COMMIT_MS = 500

// Traffic view dots (FRONTEND.md 5.5): how fast they travel in document units a second, and how many units apart they sit, so a long arrow carries more dots than a short one
const DOT_SPEED = 4
const DOT_GAP = 6

// how far a part's connect handle reaches beyond its box in document units; the clearance that keeps it out from under the card uses it (the handles themselves are screen-space, ConnectHandles.jsx)
const HANDLE_R = 0.45

const clip = (text, max) => (text.length > max ? `${text.slice(0, max - 1)}…` : text)

// How much of a part's 6-unit width its text may use, in em of each line's font (app.css .node-title 0.78px, .node-sub 0.62px): the box less 0.3 units each
// side. Why in em: textFit estimates widths in em, so the same helper serves both font sizes
const TITLE_EM = (NODE_W - 0.6) / 0.78
const SUB_EM = (NODE_W - 0.6) / 0.62
// Where the lines sit when the name takes two lines: the name moves up and the rest moves down, so all of it stays inside the 3-unit box
const TWO_LINE_Y = { title: [-0.78, 0.04], sub: 0.74, run: 1.3 }
const ONE_LINE_Y = { title: [-0.35], sub: 0.5, run: 1.2 }
const pct = (u) => (u === null || u === undefined ? '' : `${Math.round(u * 100)}%`)
const ms = (v) => (v === null || v === undefined ? '—' : `${Math.round(v * 10) / 10} ms`)

// Requests moving along one arrow (the 2D twin of world.js's dots): SVG's own motion along the arrow's line, so no script runs per frame. They are staggered with
// negative begins so the arrow is full the moment it appears, and they wear the load colour of the part they travel to.
const TrafficDots = ({ line, tone }) => {
  const len = Math.hypot(line.x2 - line.x1, line.z2 - line.z1)
  const n = Math.min(6, Math.max(1, Math.round(len / DOT_GAP)))
  const dur = Math.max(0.8, len / DOT_SPEED)
  const path = `M ${line.x1} ${line.z1} L ${line.x2} ${line.z2}`
  return Array.from({ length: n }, (_, k) => (
    <circle key={k} className={`traffic-dot ${tone ? `status-${tone}` : ''}`} r="0.22" pointerEvents="none">
      <animateMotion dur={`${dur}s`} begin={`${-(k / n) * dur}s`} repeatCount="indefinite" path={path} />
    </circle>
  ))
}

export const CanvasEditor = ({ doc, onChange, catalog, selection, onSelect, run, onNotice, tool, onPressPart, fitToken, fitQuiet, fitIfOutside = null, traffic, clear, clearToken, link, touch, codeLeft, roles, onAddPart, wire = false, highlight = null, names = null, cover = null, panTo = 0 }) => {
  // with Traffic on, the parts wear the colour of their load instead of the verdict's failure colours (one choice for both views, in result.js)
  run = drawnOverlay(run, traffic)
  // under reduced motion the load colours stay and the dots do not move, so none are drawn
  const dots = !!traffic && !reducedMotion()
  const svgRef = useRef(null)
  const [size, setSize] = useState({ w: 0, h: 0 })
  const [view, setViewState] = useState(null)
  // what the camera was last committed to the document, to tell my own commits from a document that arrived from elsewhere
  const committedView = useRef(undefined)
  const viewTimer = useRef(null)
  const ix = useRef(null) // the gesture in progress (pan, node move, group move, press)
  const [drag, setDrag] = useState(null) // { kind, id, pos } preview of a move
  // "from>to" of the arrow a part dragged from the sidebar would sit on (D2), so the reader sees the insert before letting go
  const [dropEdge, setDropEdge] = useState(null)

  // ---- size of the drawing area ----
  useEffect(() => {
    const el = svgRef.current
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }))
    ro.observe(el)
    setSize({ w: el.clientWidth, h: el.clientHeight })
    return () => ro.disconnect()
  }, [])

  // The view that shows every part in what the open card leaves free: fitted to that area's size, then moved to its middle
  const fitArea = () => {
    const area = freeArea(cover, size)
    return panBy(fitView(doc, area), area.x + area.w / 2 - size.w / 2, area.y + area.h / 2 - size.h / 2)
  }

  // ---- camera: starts at the saved view, else fits the drawing; follows a document that changed from outside ----
  useEffect(() => {
    if (!size.w) return
    if (view === null || doc.view !== committedView.current) {
      committedView.current = doc.view
      const saved = viewFromDoc(doc.view)
      // after a load the whole drawing is on screen: a saved view made on a larger window (or with a card open) that would cut a part off gives way to the fit
      const whole = saved && (view !== null || doc.nodes.every((n) => partInView(saved, size, n.pos, 0)))
      setViewState(whole ? saved : fitArea())
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doc.view, size.w > 0])

  // whether any view move waiting in viewTimer came from the person; a quiet (auto-pan) commit only stays quiet when nothing of theirs shares its timer
  const viewLoud = useRef(false)
  // `quiet`: the move was the app's own (the auto-pan), so the document takes the new view without becoming an edit (no dirty mark, no save).
  // Why the loud flag: a manual pan and an auto-pan can land inside one debounce window, and the person's move must still be saved.
  const setView = useCallback(
    (next, quiet = false) => {
      setViewState(next)
      clearTimeout(viewTimer.current)
      if (!quiet) viewLoud.current = true
      viewTimer.current = setTimeout(() => {
        const opts = { quiet: !viewLoud.current }
        viewLoud.current = false
        onChange((d) => {
          const out = ops.setView(d, next).doc
          committedView.current = out.view
          return out
        }, opts)
      }, VIEW_COMMIT_MS)
    },
    [onChange],
  )
  useEffect(() => () => clearTimeout(viewTimer.current), [])
  // "Fit to screen" (toolbar, and the page when it lays the starting design): the camera that shows every part, the same one a canvas without a saved view
  // starts with. `fitQuiet`: the page's own fit is committed quietly (opening a problem is not an edit). Why the last token is kept and the size is a dependency: a
  // fit asked for before the drawing area was measured (the editor just mounted with the starting design) is done once it is, instead of being dropped.
  const lastFit = useRef(0)
  useEffect(() => {
    if (!fitToken || fitToken === lastFit.current || !size.w) return
    lastFit.current = fitToken
    // a part just added asks for a fit only when it landed outside what the reader can see (`fitIfOutside` is its id); inside, the reader's own view is left alone
    const added = fitIfOutside && doc.nodes.find((n) => n.id === fitIfOutside)
    if (fitIfOutside && (!added || partInView(view, size, added.pos))) return
    setView(fitArea(), !!fitQuiet)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fitToken, size.w > 0])

  // The part card floats over the drawing; when it opens (or changes size) every part is kept beside it if they can be without getting too small to read, and
  // the selected part, handle included, is moved out from under it in any case.
  // That move is the app's own, so it is committed quietly: it must not mark the design changed or start an autosave.
  // Why here and not in CSS: only the editor knows where the part is on screen, and a pan keeps the document's positions untouched.
  useEffect(() => {
    if (!clear || !clearToken || !view || !selection || selection.type !== 'node') return
    const n = doc.nodes.find((x) => x.id === selection.id)
    if (!n) return
    const margin = CLEAR_PAD * uiScale()
    const at = (v, p) => [size.w / 2 + (p[0] - v.target[0]) * pxPerUnit(v.dist), size.h / 2 + (p[2] - v.target[2]) * pxPerUnit(v.dist)]
    // every part's box on the screen, as one
    const points = doc.nodes.map((x) => at(view, x.pos))
    const [bw, bh] = [(NODE_W / 2) * pxPerUnit(view.dist), (NODE_H / 2) * pxPerUnit(view.dist)]
    const all = { x0: Math.min(...points.map((p) => p[0])) - bw, x1: Math.max(...points.map((p) => p[0])) + bw, y0: Math.min(...points.map((p) => p[1])) - bh, y1: Math.max(...points.map((p) => p[1])) + bh }
    const keep = keepAllMove(all, clear, size, margin)
    const next = keep ? panBy(zoomAt(view, size, size.w / 2, size.h / 2, keep.factor), keep.dx, keep.dy) : view
    const px = pxPerUnit(next.dist)
    const [sx, sy] = at(next, n.pos)
    // why the larger of the two: a handle sits HANDLE_OFFSET px outside the box and its hit area is 24 px (44 on touch) on screen whatever the zoom, so at a far zoom it reaches past
    // HANDLE_R and must still clear the card (all four sides carry one)
    const reach = Math.max(HANDLE_R * px, HANDLE_OFFSET + hitSize(touch) / 2)
    const hw = (NODE_W / 2) * px + reach
    const hh = (NODE_H / 2) * px + reach
    // why times the scale: the margin is a distance on the screen, and the screen is drawn bigger on a wide window
    const [dx, dy] = clearanceShift({ x0: sx - hw, x1: sx + hw, y0: sy - hh, y1: sy + hh }, clear, size, margin)
    if (keep || dx || dy) setView(panBy(next, dx, dy), true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clearToken])

  // A part link in a result: the selected part goes to the middle of what the card leaves free. Declared after the clearance pan, so it has the last word.
  useEffect(() => {
    const n = panTo && view && selection && selection.type === 'node' ? doc.nodes.find((x) => x.id === selection.id) : null
    if (!n) return
    const area = freeArea(cover, size)
    setView(panBy({ ...view, target: [n.pos[0], view.target[1], n.pos[2]] }, area.x + area.w / 2 - size.w / 2, area.y + area.h / 2 - size.h / 2), true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [panTo])

  // ---- the document as drawn: a move in progress is previewed here and only committed when the pointer is released ----
  const shown = useMemo(() => {
    if (!drag) return doc
    return (drag.kind === 'node' ? ops.moveNode(doc, drag.id, drag.pos) : ops.moveGroup(doc, drag.id, drag.pos)).doc
  }, [doc, drag])
  const nodeMap = useMemo(() => new Map(shown.nodes.map((n) => [n.id, n])), [shown.nodes])
  // parents are drawn before their children, so a nested box is never hidden under the box that holds it
  const groupOrder = useMemo(() => {
    const depth = (g) => {
      let d = 0
      for (let p = g.parent, guard = 0; p !== undefined && guard < 8; guard += 1) {
        d += 1
        p = shown.groups.find((x) => x.id === p)?.parent
      }
      return d
    }
    return [...shown.groups].sort((a, b) => depth(a) - depth(b))
  }, [shown.groups])
  const edgeRps = useMemo(() => new Map((run ? run.edges : []).map((e) => [`${e.from}>${e.to}`, e.rps])), [run])

  const scale = view ? pxPerUnit(view.dist) : 1
  const point = (e) => {
    const r = svgRef.current.getBoundingClientRect()
    return toWorld(view, size, e.clientX - r.left, e.clientY - r.top)
  }

  // ---- wheel: zoom toward the pointer (a non-passive listener, since React's onWheel cannot cancel the page scroll) ----
  const viewRef = useRef(view)
  viewRef.current = view
  const sizeRef = useRef(size)
  sizeRef.current = size
  useEffect(() => {
    const el = svgRef.current
    const onWheel = (e) => {
      e.preventDefault()
      const v = viewRef.current
      if (!v) return
      const r = el.getBoundingClientRect()
      setView(zoomAt(v, sizeRef.current, e.clientX - r.left, e.clientY - r.top, Math.exp(e.deltaY * 0.0015)))
    }
    // iOS Safari zooms the whole page on a pinch with its own gesture events, which touch-action alone does not always stop; the canvas owns the pinch
    const noPageZoom = (e) => e.preventDefault()
    el.addEventListener('wheel', onWheel, { passive: false })
    el.addEventListener('gesturestart', noPageZoom)
    el.addEventListener('gesturechange', noPageZoom)
    return () => {
      el.removeEventListener('wheel', onWheel)
      el.removeEventListener('gesturestart', noPageZoom)
      el.removeEventListener('gesturechange', noPageZoom)
    }
  }, [setView])

  // ---- pointer gestures ----
  // The fingers (or mouse) now pressed on the drawing, for the two-finger gesture: a second one turns whatever the first was doing into a pinch-and-pan of the view.
  const pointers = useRef(new Map())
  const onPointerDown = (e) => {
    if (!view || e.button !== 0) return
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (pointers.current.size === 2) {
      // cancel any half-made move or arrow (the part is left where it was) and let the fingers drive the camera
      svgRef.current.setPointerCapture(e.pointerId)
      ix.current = { type: 'camera', view: viewRef.current }
      setDrag(null)
      return
    }
    const hit = e.target.closest('[data-kind]')
    const kind = hit ? hit.dataset.kind : 'background'
    svgRef.current.setPointerCapture(e.pointerId)
    const [wx, wz] = point(e)
    if (kind === 'node' && tool === 'connect') {
      // the Connect tool: a press starts or finishes an arrow instead of selecting and dragging the part
      ix.current = { type: 'press', id: hit.dataset.id }
      onPressPart(hit.dataset.id)
    } else if (kind === 'node') {
      const n = nodeMap.get(hit.dataset.id)
      onSelect({ type: 'node', id: n.id })
      ix.current = { type: 'node', id: n.id, offX: wx - n.pos[0], offZ: wz - n.pos[2], moved: false }
    } else if (kind === 'group') {
      const g = shown.groups.find((x) => x.id === hit.dataset.id)
      onSelect({ type: 'group', id: g.id })
      ix.current = { type: 'group', id: g.id, offX: wx - g.pos[0], offZ: wz - g.pos[2], moved: false }
    } else if (kind === 'edge') {
      onSelect({ type: 'edge', from: hit.dataset.from, to: hit.dataset.to })
      ix.current = null
    } else {
      onSelect(null)
      ix.current = { type: 'pan', x: e.clientX, y: e.clientY, view }
    }
  }

  const onPointerMove = (e) => {
    const g = ix.current
    const prev = pointers.current.get(e.pointerId)
    if (prev) pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (!view) return
    // Hover feeds the connect handles: mouse and pen only (a finger has no hover), and not mid-gesture. Written without allocation: this runs on every mouse move.
    // The read-only Solution preview passes no link (nothing to connect there), so it has no hover.
    if (!g && link && e.pointerType !== 'touch') {
      const r = svgRef.current.getBoundingClientRect()
      const s = pxPerUnit(view.dist)
      const over = nodeAt(doc.nodes, view.target[0] + (e.clientX - r.left - size.w / 2) / s, view.target[2] + (e.clientY - r.top - size.h / 2) / s)
      if (over) link.setHover(over.id)
      else link.leave()
      return
    }
    if (!g) return
    if (g.type === 'press') return
    if (g.type === 'camera') {
      // one finger left of a pinch does nothing, so lifting one finger never turns into a stray pan
      if (!prev || pointers.current.size < 2) return
      const ids = [...pointers.current.keys()]
      const now = ids.map((id) => pointers.current.get(id))
      const before = ids.map((id) => (id === e.pointerId ? prev : pointers.current.get(id)))
      const step = pinchStep(before, now)
      const r = svgRef.current.getBoundingClientRect()
      // pan with the fingers, then zoom about where they are now, so the point between them stays between them
      let next = panBy(g.view, step.dx, step.dy)
      next = zoomAt(next, sizeRef.current, step.mid.x - r.left, step.mid.y - r.top, step.factor)
      g.view = next
      setView(next)
      return
    }
    if (g.type === 'pan') {
      setView(panBy(g.view, e.clientX - g.x, e.clientY - g.y))
    } else {
      const [wx, wz] = point(e)
      const pos = [ops.snap(wx - g.offX), ops.snap(wz - g.offZ)]
      g.moved = true
      g.pos = pos
      setDrag((d) => (d && d.id === g.id && d.pos[0] === pos[0] && d.pos[1] === pos[1] ? d : { kind: g.type, id: g.id, pos }))
    }
  }

  const onPointerUp = (e) => {
    const g = ix.current
    pointers.current.delete(e.pointerId)
    if (svgRef.current.hasPointerCapture(e.pointerId)) svgRef.current.releasePointerCapture(e.pointerId)
    // a pinch ends only when every finger is up; the one that stays down must not start a new gesture
    if (g && g.type === 'camera' && pointers.current.size > 0) return
    ix.current = null
    if (!g) return
    if (g.type === 'press') {
      // a drag from one part and a release on another is the same two presses as two clicks
      const [wx, wz] = point(e)
      const over = nodeAt(doc.nodes, wx, wz)
      if (over && over.id !== g.id) onPressPart(over.id)
    } else if (g.type === 'node' || g.type === 'group') {
      if (g.moved) onChange((d) => (g.type === 'node' ? ops.moveNode(d, g.id, g.pos) : ops.moveGroup(d, g.id, g.pos)).doc)
      setDrag(null)
    }
  }

  // ---- drop from the sidebar ----
  // The arrow a part of `component` would go in the middle of at the pointer, or null (D2). Why not when over a part: a drop on a part means "here", not "between".
  const insertTarget = (e, component) => {
    if (!wire || !onAddPart || !component || !view) return null
    const [wx, wz] = point(e)
    if (nodeAt(doc.nodes, wx, wz)) return null
    const edge = edgeNear2d(doc, wx, wz)
    return edge && insertMode(doc, catalog, component, edge) ? edge : null
  }
  const onDragOver = (e) => {
    if (e.dataTransfer.types.includes(DRAG_TYPE)) {
      e.preventDefault()
      e.dataTransfer.dropEffect = 'copy'
      const edge = insertTarget(e, dragging.id)
      const key = edge ? `${edge.from}>${edge.to}` : null
      if (key !== dropEdge) setDropEdge(key)
    }
  }
  const onDrop = (e) => {
    const id = e.dataTransfer.getData(DRAG_TYPE)
    setDropEdge(null)
    if (!id || !view || !catalog.byId.has(id)) return
    e.preventDefault()
    const [wx, wz] = point(e)
    // the page's one add (D2 on an arrow, else D3's wiring), so a drop here does what a drop in 3D does
    if (onAddPart) {
      onAddPart(id, { pos: [wx, wz], edge: insertTarget(e, id) })
      return
    }
    let created = null
    let error = null
    onChange((d) => {
      const r = ops.addNode(d, id, [wx, wz])
      created = r.id
      error = r.error || null
      return r.doc
    })
    onNotice(error)
    if (created) onSelect({ type: 'node', id: created })
  }

  const isSel = (type, a, b) =>
    selection && selection.type === type && (type === 'edge' ? selection.from === a && selection.to === b : selection.id === a)

  // Where a part is on the screen, for the connect handles (same maths as the drawing: its centre and 6 x 3 units at `scale` px per unit, relative to this element). Writes into `out`, no allocation.
  const measure = useCallback(
    (id, out) => {
      const n = nodeMap.get(id)
      if (!n || !view) return false
      const s = pxPerUnit(view.dist)
      const cx = size.w / 2 + (n.pos[0] - view.target[0]) * s
      const cy = size.h / 2 + (n.pos[2] - view.target[2]) * s
      out.x0 = cx - (NODE_W / 2) * s
      out.x1 = cx + (NODE_W / 2) * s
      out.y0 = cy - (NODE_H / 2) * s
      out.y1 = cy + (NODE_H / 2) * s
      return true
    },
    [nodeMap, view, size],
  )
  // why a fresh object whenever the picture moves: the handles cache every part's box and drop the cache when this changes
  const stamp = useMemo(() => ({}), [view, size.w, size.h, nodeMap]) // eslint-disable-line react-hooks/exhaustive-deps

  const tx = view ? size.w / 2 - view.target[0] * scale : 0
  const ty = view ? size.h / 2 - view.target[2] * scale : 0

  return (
    <>
    <svg
      ref={svgRef}
      className="canvas-svg"
      data-testid="canvas"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onPointerLeave={link ? () => link.leave() : undefined}
      onDragOver={onDragOver}
      onDragLeave={() => setDropEdge(null)}
      onDrop={onDrop}
    >
      <defs>
        <pattern id="grid" width="5" height="5" patternUnits="userSpaceOnUse">
          <path d="M 5 0 L 0 0 0 5" fill="none" stroke="var(--grid)" strokeWidth="0.05" />
        </pattern>
      </defs>
      {view && (
        <g transform={`translate(${tx} ${ty}) scale(${scale})`}>
          <rect x={-ops.LIMITS.coord} y={-ops.LIMITS.coord} width={ops.LIMITS.coord * 2} height={ops.LIMITS.coord * 2} fill="url(#grid)" />

          {groupOrder.map((g) => (
            <g key={g.id} className={`group kind-${g.kind} ${isSel('group', g.id) ? 'selected' : ''}`}>
              <rect className="group-box" x={g.pos[0] - g.size[0] / 2} y={g.pos[2] - g.size[1] / 2} width={g.size[0]} height={g.size[1]} rx="0.6" />
              {/* only the header band takes the pointer, so the inside of a box still pans the canvas and lets parts be picked */}
              <rect className="group-head" data-kind="group" data-id={g.id} x={g.pos[0] - g.size[0] / 2} y={g.pos[2] - g.size[1] / 2} width={g.size[0]} height="1.8" rx="0.6" />
              <text className="group-label" x={g.pos[0] - g.size[0] / 2 + 0.6} y={g.pos[2] - g.size[1] / 2 + 1.2} pointerEvents="none">
                {g.kind}: {g.label || g.id}
              </text>
            </g>
          ))}

          {shown.edges.map((e) => {
            const a = nodeMap.get(e.from)
            const b = nodeMap.get(e.to)
            if (!a || !b) return null
            const l = edgeLine(a, b)
            // why: the line stops where its head starts, and the head is a filled triangle in the line's own colour (CSS), so both read as one bold arrow
            const head = arrowHead(l)
            const rps = edgeRps.get(`${e.from}>${e.to}`)
            const mx = (l.x1 + l.x2) / 2
            const mz = (l.z1 + l.z2) / 2
            return (
              <g key={`${e.from}>${e.to}`} className={`edge ${isSel('edge', e.from, e.to) ? 'selected' : ''} ${dropEdge === `${e.from}>${e.to}` ? 'drop-target' : ''} ${highlight && highlight.edges.has(`${e.from}>${e.to}`) ? 'on-path' : ''}`}>
                <line className="edge-line" x1={l.x1} y1={l.z1} x2={head.x2} y2={head.z2} />
                <polygon className="edge-head" points={head.points} />
                <line className="edge-hit" data-kind="edge" data-from={e.from} data-to={e.to} x1={l.x1} y1={l.z1} x2={l.x2} y2={l.z2} />
                {e.label && <text className="edge-label" x={mx} y={mz - 0.3} textAnchor="middle" pointerEvents="none">{clip(e.label, 24)}</text>}
                {dots && <TrafficDots line={l} tone={run && run.nodes[e.to] ? run.nodes[e.to].status : ''} />}
                {rps !== undefined && <text className="edge-rps" x={mx} y={mz + 0.9} textAnchor="middle" pointerEvents="none">{Math.round(rps).toLocaleString()} rps</text>}
              </g>
            )
          })}

          {/* an arrow a Wiring Error says is missing: dashed, coral and pointing the way the call goes, so the reader sees what to draw (FRONTEND.md 5.5) */}
          {run && run.missing && run.missing.map(([from, to]) => {
            const a = nodeMap.get(from)
            const b = nodeMap.get(to)
            if (!a || !b) return null
            const l = edgeLine(a, b)
            const head = arrowHead(l)
            return (
              <g key={`missing-${from}>${to}`} pointerEvents="none">
                <line className="edge-missing" x1={l.x1} y1={l.z1} x2={head.x2} y2={head.z2} />
                <polygon className="edge-missing-head" points={head.points} />
              </g>
            )
          })}

          {shown.nodes.map((n) => {
            const comp = catalog.byId.get(n.component)
            const sim = run && run.nodes[n.id]
            const client = run && run.clients[n.id]
            // the same name as the 3D label (a Client with a role shows the role's title), so the two views never disagree
            const title = names?.get(n.id) || titleOf(n, catalog, roles)
            const named = title !== (comp ? comp.title : n.component)
            const sub = named ? (comp ? comp.title : n.component) : comp && comp.provider ? catalog.providerTitle.get(comp.provider) : ''
            // up to two lines of name inside the box (a long one ends in an ellipsis), and the other lines placed around them
            const titleLines = fitLines(title, TITLE_EM, 2)
            const at = titleLines.length > 1 ? TWO_LINE_Y : ONE_LINE_Y
            let line3 = ''
            if (client) line3 = `read ${ms(client.readMs)} · write ${ms(client.writeMs)}`
            else if (sim) line3 = `${pct(sim.utilisation)}${sim.instances ? ` · ×${sim.instances}` : ''}`
            return (
              <g key={n.id} className={`node k-${kindOfComponent(n.component, catalog)} ${sim ? `status-${sim.status}` : ''} ${isSel('node', n.id) ? 'selected' : ''} ${highlight && highlight.ids.has(n.id) ? 'on-path' : ''}`} transform={`translate(${n.pos[0]} ${n.pos[2]})`} role="group" aria-label={sub ? `${title}, ${sub}` : title}>
                {/* the full name as the tooltip: a long name is wrapped and cut below, and the tooltip is where the reader reads the rest */}
                <title>{sub ? `${title} (${sub})` : title}</title>
                <rect className="node-box" data-kind="node" data-id={n.id} x={-NODE_W / 2} y={-NODE_H / 2} width={NODE_W} height={NODE_H} rx="0.4" />
                {titleLines.map((t, i) => <text key={i} className="node-title" y={at.title[i]} textAnchor="middle" pointerEvents="none" aria-hidden="true">{t}</text>)}
                <text className="node-sub" y={at.sub} textAnchor="middle" pointerEvents="none" aria-hidden="true">{fitLines(sub || '', SUB_EM, 1)[0]}</text>
                {line3 && <text className="node-run" y={at.run} textAnchor="middle" pointerEvents="none">{line3}</text>}
                {/* the "code left" tag (#143): straddles the box's top edge at the right, clear of the title and of the side handles, and lets clicks through to the part */}
                {codeLeft && codeLeft.has(n.id) && (
                  <g className="code-left" transform={`translate(${NODE_W / 2 - 1.25} ${-NODE_H / 2})`} pointerEvents="none" data-testid="code-left">
                    <rect className="code-left-box" x="-1.1" y="-0.32" width="2.2" height="0.64" rx="0.32" />
                    <text className="code-left-text" y="0.17" textAnchor="middle">Code left</text>
                  </g>
                )}
              </g>
            )
          })}
        </g>
      )}
    </svg>
    {link && <ConnectHandles link={link} nodes={shown.nodes} measure={measure} stamp={stamp} selectedId={selection && selection.type === 'node' ? selection.id : null} hidden={!!drag || tool === 'connect'} touch={touch} />}
    </>
  )
}
