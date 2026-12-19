// ConnectHandles: Miro / Excalidraw-style connecting for both views (FRONTEND.md 5.4). A layer of screen-space HTML over the canvas draws four small handles (N, E, S, W) on the part the
// pointer is over and on the selected part; a drag from one is a live dashed arrow with a magnetic target, a click on one then a click on a part also connects.
// Why one overlay for 2D and 3D: the rule (where handles sit, which part a pointer is "over") is pure screen geometry in canvas/connect.js, so each view only has to say where a part is on the
// screen (`measure`); the 3D view needs no meshes and the two views cannot drift apart.
import { useCallback, useEffect, useRef, useState } from 'react'
import * as ops from '../canvas/doc.js'
import { SNAP_MARGIN, facingPoint, handlePoints, hitSize, snapTarget } from '../canvas/connect.js'

// how long the handles linger after the pointer leaves a part: the walk from the part to a handle crosses a few pixels of floor, and the handles must not vanish under the pointer on the way
const LEAVE_MS = 250
// why this is in real pixels: a press that moves less than this is a click (arm the handle), not a drag; a finger wobbles more than a mouse
const CLICK_SLOP = 4

// What the two views share besides the overlay: which part the mouse is over, which handle was clicked and is waiting for a part, and the one way an arrow is made from a drag or a click.
// Why in a hook that CanvasTab owns: the views are siblings and swap places (3D / 2D), but a half-made arrow and the hover must survive that swap and be seen by both.
export const useLink = ({ onChange, onSelect, onNotice }) => {
  const [hover, setHoverState] = useState(null)
  const [armed, setArmed] = useState(null) // { id, side } of the part whose handle was clicked and now waits for a part to be clicked
  const timer = useRef(0)
  const stop = () => {
    clearTimeout(timer.current)
    timer.current = 0
  }
  // the views call this on every mouse move; setting the same value again re-renders nothing
  const setHover = useCallback((id) => {
    stop()
    setHoverState(id)
  }, [])
  // Why a pending timer is left alone: the views call this on every move over empty floor, and restarting it each time would keep the handles for as long as the mouse keeps moving
  const leave = useCallback(() => {
    if (timer.current) return
    timer.current = setTimeout(() => {
      timer.current = 0
      setHoverState(null)
    }, LEAVE_MS)
  }, [])
  const keep = useCallback(stop, [])
  useEffect(() => stop, [])
  // The same operation, notices and selection as the Connect tool and the old handle drag: the new arrow is selected, a refused one says why (a duplicate, a limit) and a self-arrow is told off.
  const connect = useCallback(
    (from, to) => {
      if (from === to) {
        onNotice('A part cannot connect to itself.')
        return
      }
      let error = null
      onChange((d) => {
        const r = ops.connect(d, from, to)
        error = r.error || null
        return r.doc
      })
      onNotice(error)
      if (!error) onSelect({ type: 'edge', from, to })
    },
    [onChange, onSelect, onNotice],
  )
  return { hover, setHover, leave, keep, armed, setArmed, connect }
}

// `nodes`: the document's parts; `measure(id, out)`: writes the part's screen box (px, relative to the stage) into out {x0,y0,x1,y1} and says whether the part is there; `stamp`: anything that changes
// when the view moves (the cache of boxes is dropped then); `watch(bump)`: optional, for a view that moves without React (3D), calls bump when the picture moved and returns an unsubscribe;
// `selectedId`: the selected part; `hidden`: no handles (a part is being dragged, or the Connect tool is on); `touch`: the last pointer was a finger (bigger handles, selected part only).
export const ConnectHandles = ({ link, nodes, measure, stamp, watch, selectedId, hidden, touch }) => {
  const layer = useRef(null)
  const lineRef = useRef(null)
  const g = useRef(null) // the drag in progress
  const [view, setView] = useState(0) // bumped by `watch`: re-project the handles
  const [target, setTarget] = useState(null) // the part highlighted as the magnet
  const [dragFrom, setDragFrom] = useState(null) // the part a drag started at (its handles stay while the pointer is away from it)
  // the latest props for the window listeners below, which are added once per arming and would otherwise see old ones
  const P = useRef({})
  P.current = { link, nodes, measure, stamp, view }
  // the boxes of every part, measured once per view state and reused by every pointer move (no allocation while the pointer moves)
  const cache = useRef({ stamp: null, view: -1, nodes: null, list: [], count: 0, snap: { id: null, self: false, x: 0, y: 0 }, from: { x: 0, y: 0 } })

  useEffect(() => (watch ? watch(() => setView((n) => n + 1)) : undefined), [watch])

  // measures every part again only when the view or the document changed since the last time
  const boxes = () => {
    const c = cache.current
    const p = P.current
    if (c.stamp !== p.stamp || c.view !== p.view || c.nodes !== p.nodes) {
      c.stamp = p.stamp
      c.view = p.view
      c.nodes = p.nodes
      let n = 0
      for (const node of p.nodes) {
        const r = c.list[n] || (c.list[n] = { id: null, x0: 0, y0: 0, x1: 0, y1: 0 })
        if (p.measure(node.id, r)) {
          r.id = node.id
          n += 1
        }
      }
      c.count = n
    }
    return c
  }
  const boxOf = (c, id) => {
    for (let i = 0; i < c.count; i += 1) if (c.list[i].id === id) return c.list[i]
    return null
  }

  // the dashed arrow is moved with attributes, not React state, so a pointer move costs no render
  const drawLine = (x1, y1, x2, y2) => {
    const l = lineRef.current
    if (!l) return
    l.setAttribute('x1', x1)
    l.setAttribute('y1', y1)
    l.setAttribute('x2', x2)
    l.setAttribute('y2', y2)
    l.style.display = ''
  }
  const hideLine = () => {
    if (lineRef.current) lineRef.current.style.display = 'none'
  }
  // the part a pointer at (px, py) is over, by the shared rule, written into the cache's one reusable result
  const aim = (c, from, fx, fy, px, py) => snapTarget(c.list, c.count, px, py, SNAP_MARGIN, from, fx, fy, c.snap)

  // ---- a click on a handle arms it; the next press picks the part (or cancels) ----
  const armedId = link.armed ? link.armed.id : null
  useEffect(() => {
    if (!armedId) return undefined
    const el = layer.current
    const stage = el.parentElement
    const cancel = () => {
      P.current.link.setArmed(null)
      hideLine()
      setTarget(null)
    }
    let shown = null
    const local = (e) => {
      const r = el.getBoundingClientRect()
      return [e.clientX - r.left, e.clientY - r.top]
    }
    const onMove = (e) => {
      if (!stage.contains(e.target)) return
      const c = boxes()
      const src = boxOf(c, armedId)
      if (!src) return
      const [px, py] = local(e)
      const t = aim(c, armedId, (src.x0 + src.x1) / 2, (src.y0 + src.y1) / 2, px, py)
      const id = t && !t.self ? t.id : null
      if (id !== shown) {
        shown = id
        setTarget(id)
      }
      const start = facingPoint(src, id ? t.x : px, id ? t.y : py, c.from)
      drawLine(start.x, start.y, id ? t.x : px, id ? t.y : py)
    }
    // Why capture and stopPropagation: the press that finishes (or cancels) the arrow must not also select or drag the part under it, or pan the floor
    const onDown = (e) => {
      // a right or middle press is the camera's (orbit, pan): it neither finishes nor cancels the waiting arrow
      if (e.pointerType === 'mouse' && e.button !== 0) return
      // another handle, or the part card, take their own presses
      if (e.target.closest && (e.target.closest('.chandle') || e.target.closest('.settings'))) return
      if (!stage.contains(e.target)) {
        cancel()
        return
      }
      e.stopPropagation()
      e.preventDefault()
      const c = boxes()
      const [px, py] = local(e)
      const src = boxOf(c, armedId)
      const t = src ? aim(c, armedId, (src.x0 + src.x1) / 2, (src.y0 + src.y1) / 2, px, py) : null
      const to = t && !t.self ? t.id : null
      cancel()
      if (to) P.current.link.connect(armedId, to)
    }
    const onKey = (e) => {
      if (e.key === 'Escape') cancel()
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerdown', onDown, true)
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerdown', onDown, true)
      window.removeEventListener('keydown', onKey)
      hideLine()
      setTarget(null)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [armedId])
  // the Connect tool (or a drag) took over: a waiting handle must not stay armed behind it
  useEffect(() => {
    if (hidden && armedId) link.setArmed(null)
  }, [hidden, armedId]) // eslint-disable-line react-hooks/exhaustive-deps

  // ---- a press on a handle: a drag (live arrow) or, without moving, a click (arm) ----
  const down = (e, id, side, hx, hy) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return
    e.preventDefault()
    e.currentTarget.setPointerCapture(e.pointerId)
    const r = layer.current.getBoundingClientRect()
    g.current = { id, side, pid: e.pointerId, hx, hy, ox: r.left, oy: r.top, x: e.clientX, y: e.clientY, moved: false, target: null, last: null }
    // the stage takes focus on a press so Esc and Delete reach it, as a press on the canvas does
    const stage = layer.current.parentElement
    if (stage) stage.focus({ preventScroll: true })
  }
  const move = (e) => {
    const d = g.current
    if (!d || e.pointerId !== d.pid) return
    if (!d.moved) {
      if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < CLICK_SLOP) return
      d.moved = true
      link.setArmed(null)
      setDragFrom(d.id)
    }
    const c = boxes()
    const px = e.clientX - d.ox
    const py = e.clientY - d.oy
    const t = aim(c, d.id, d.hx, d.hy, px, py)
    const id = t && !t.self ? t.id : null
    d.last = id ? id : t && t.self ? 'self' : null
    if (id !== d.target) {
      d.target = id
      setTarget(id)
    }
    drawLine(d.hx, d.hy, id ? t.x : px, id ? t.y : py)
  }
  const up = (e) => {
    const d = g.current
    if (!d || e.pointerId !== d.pid) return
    g.current = null
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId)
    hideLine()
    setTarget(null)
    setDragFrom(null)
    if (e.type === 'pointercancel') return
    if (!d.moved) {
      // a click: arm this handle (a second click on the same handle cancels, a click on another side of the part moves the arm there), then a click on a part finishes the arrow
      const same = link.armed && link.armed.id === d.id && link.armed.side === d.side
      link.setArmed(same ? null : { id: d.id, side: d.side })
    } else if (d.last === 'self') link.connect(d.id, d.id)
    else if (d.last) link.connect(d.id, d.last)
    // a release on empty floor: nothing is made
  }

  // ---- what is drawn ----
  const c = cache.current
  // handles show on the part being dragged from or waiting for a part; else on the part under the mouse and on the selected one (a finger has no hover, so only the selected one)
  const ids = []
  const from = dragFrom || armedId
  if (from) ids.push(from)
  else {
    if (!touch && link.hover) ids.push(link.hover)
    if (selectedId && selectedId !== link.hover) ids.push(selectedId)
  }
  const hit = hitSize(touch)
  const handles = []
  if (!hidden) {
    const tmp = { x0: 0, y0: 0, x1: 0, y1: 0 }
    for (const id of ids) {
      if (!measure(id, tmp)) continue
      for (const h of handlePoints(tmp)) handles.push({ id, ...h })
    }
  }
  const tb = !hidden && target ? (boxes(), boxOf(c, target)) : null

  return (
    <div className="connect-layer" ref={layer} hidden={hidden} aria-hidden="true">
      <svg className="connect-wire">
        <line ref={lineRef} style={{ display: 'none' }} />
      </svg>
      {tb && <div className="connect-target" style={{ left: tb.x0 - 4, top: tb.y0 - 4, width: tb.x1 - tb.x0 + 8, height: tb.y1 - tb.y0 + 8 }} />}
      {handles.map((h) => (
        <span
          key={`${h.id}:${h.side}`}
          className={`chandle ${armedId === h.id && link.armed.side === h.side ? 'armed' : ''}`}
          data-side={h.side}
          data-id={h.id}
          style={{ left: h.x - hit / 2, top: h.y - hit / 2, width: hit, height: hit }}
          onPointerDown={(e) => down(e, h.id, h.side, h.x, h.y)}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={up}
          onPointerEnter={link.keep}
          onPointerLeave={link.leave}
        >
          <i />
        </span>
      ))}
    </div>
  )
}
