// Canvas3D: the 3D view of the canvas document (FRONTEND.md 5). It draws nothing itself: it feeds the lazy world (world-lazy.js) the scene that canvas/scene3d.js works out from the document,
// and turns pointer, wheel, drop and touch events on the host into the same pure edits the 2D editor makes (canvas/doc.js). It renders null; the host element belongs to CanvasTab.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import * as ops from '../canvas/doc.js'
import { CLEAR_PAD, clearanceShift, fitMove, freeArea, keepAllMove } from '../canvas/clearance.js'
import { uiScale } from '../scale.js'
import { DEFAULT_ANGLE, S3, cameraFromView, edgeAt, groupHeaderAt, orbitCamera, panCamera, toDocXZ, toLabels, toSelected, toStates, toSystem, viewFromCamera, zoomCamera } from '../canvas/scene3d.js'
import { pinchStep } from '../canvas/gestures.js'
import { pointInView } from '../canvas/geometry.js'
import { reducedMotion } from '../world/view-pref.js'
import { drawnOverlay } from './result.js'
import { HANDLE_OFFSET, hitSize } from '../canvas/connect.js'
import { ConnectHandles } from './ConnectHandles.jsx'
import { DRAG_TYPE, dragging } from './Sidebar.jsx'
import { insertMode } from '../canvas/assist.js'

// how long the camera must rest before it is written to the document, so one orbit is one edit and not a hundred (the same as the 2D editor)
const VIEW_COMMIT_MS = 500
// why this stays in real pixels and does not scale with the page: it is how far a finger or mouse may wobble, a physical thing, not a size on the page
// a press that moves less than this many pixels is a click, not the start of a drag: a shaky finger must not move a part by a unit
const CLICK_SLOP = 4
// the speed of the request dots in the Traffic view (the engine's own default pace, in floor units a second)
const TRAFFIC_SPEED = 0.6
// how much of the engine's framing distance the canvas uses: the engine leaves room for the landing's words, which this canvas does not have, so parts can fill more of the panel
const FRAME_PAD = 0.9
// How much screen a part's model takes around the point the engine reports for it (the top centre of the model), in pixels: the engine gives no outline, and a
// generous box errs towards moving the part clear of the card rather than leaving a corner under it
const PART_HALF_W = 80
const PART_ABOVE = 24
const PART_BELOW = 96
// the least time between two hover picks, in ms: a pick casts a ray at every model, and the handles only need to follow the mouse, not every pixel of it
const HOVER_EVERY = 40
// the room a fit keeps round the outermost parts, in pixels at the design size: their name labels sit above and beside the models
const FIT_MARGIN = 40
// how far a part's name reaches past its model on each side, beyond the fit's margin, in pixels at the design size
const NAME_SPILL = 44
// how many drawn frames a fit may take to correct itself: the projection is not linear, so one correction can fall a little short
const FIT_PASSES = 3

export const Canvas3D = ({ world, hostRef, ready, doc, onChange, catalog, selection, onSelect, run, onNotice, tool, onPressPart, fitToken, fitQuiet, fitIfOutside = null, traffic, clear, clearToken, link, touch, roles, onAddPart, wire = false, highlight = null, names = null, cover = null, panTo = 0 }) => {
  const [drag, setDrag] = useState(null)
  // the document as drawn: a move in progress is previewed here and only committed on release, so one drag is one undo step
  const shown = useMemo(() => {
    if (!drag) return doc
    return (drag.kind === 'node' ? ops.moveNode(doc, drag.id, drag.pos) : ops.moveGroup(doc, drag.id, drag.pos)).doc
  }, [doc, drag])
  const system = useMemo(() => toSystem(shown, catalog, roles, names), [shown.nodes, shown.edges, shown.groups, catalog, roles, names]) // eslint-disable-line react-hooks/exhaustive-deps

  // ---- the scene follows the document ----
  // the connect overlay's re-measure, set by its `watch` below
  const bumpHandles = useRef(null)
  useEffect(() => {
    world.setSystem({ parts: system.parts, paths: system.paths }, { instant: false })
    world.setGroups(system.groups)
    // why: the overlay measured the parts while rendering, before this effect gave the engine the new ones, so a part just added (or moved by an undo) would have no handles, or old
    // ones, until the camera moved; on touch nothing else re-renders it
    if (bumpHandles.current) bumpHandles.current()
  }, [world, system])
  // status colours and labels follow the run result and the names. Dots move only in the Traffic view (spec 5.5) and never under reduced motion, which keeps the
  // load colours but no movement; the missing arrow of a Wiring Error is a temporary overlay, rebuilt when the parts move and gone once an edit clears the run
  const overlay = drawnOverlay(run && run.phase === 'done' ? run.overlay : null, traffic)
  useEffect(() => {
    const states = toStates(doc, overlay)
    world.setState({ parts: states.parts, paths: states.paths, labels: toLabels(doc, catalog, overlay, roles, names), speed: traffic && !reducedMotion() ? TRAFFIC_SPEED : 0 })
  }, [world, doc.nodes, catalog, run, traffic, roles, names]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    world.setOverlay({ missing: (overlay && overlay.missing) || [] })
  }, [world, run, system]) // eslint-disable-line react-hooks/exhaustive-deps
  // "from>to" of the arrow a part dragged from the sidebar would sit on (D2): drawn as selected while the drag is over it, so the insert shows before the drop
  const [dropEdge, setDropEdge] = useState(null)
  useEffect(() => {
    const sel = toSelected(selection)
    // K5: a hovered Path row's route is drawn as selected too. Why the selection look and not a new one: it is the engine's one highlight, so 3D gets
    // the route for free while the row is hovered, and the real selection comes back the moment the pointer leaves
    const hi = highlight ? { parts: [...sel.parts, ...highlight.ids], paths: [...sel.paths, ...highlight.edges], groups: sel.groups } : sel
    world.setSelected(dropEdge ? { ...hi, paths: [...hi.paths, dropEdge] } : hi)
  }, [world, selection, dropEdge, highlight])
  // the label layer: pills may sit anywhere in the panel (the landing keeps them below its top bar and in a band on phones)
  useEffect(() => {
    world.setLabelTop(8)
    world.setLabelBand(1)
  }, [world])

  // ---- the camera: the saved view, else one that frames the parts; it follows a document that changed from outside (undo, a reload) ----
  const committed = useRef(undefined)
  const applied = useRef(false)
  const viewTimer = useRef(null)
  const docRef = useRef(doc)
  docRef.current = doc
  // whether any camera move waiting in viewTimer came from the person; a quiet (auto-pan) commit only stays quiet when nothing of theirs shares its timer
  const viewLoud = useRef(false)
  const camNow = () => ({ ...world.getCamera() })
  // `quiet`: the move was the app's own (the auto-pan), so the document takes the new view without becoming an edit (no dirty mark, no save); a manual move keeps saving as before.
  // Why the loud flag: a manual orbit and an auto-pan can land inside one debounce window, and the person's move must still be saved.
  const commitView = (quiet = false) => {
    clearTimeout(viewTimer.current)
    if (!quiet) viewLoud.current = true
    viewTimer.current = setTimeout(() => {
      const opts = { quiet: !viewLoud.current }
      viewLoud.current = false
      onChange((d) => {
        const out = ops.setView(d, viewFromCamera(world.getCamera(), d.view)).doc
        committed.current = out.view
        return out
      }, opts)
    }, VIEW_COMMIT_MS)
  }
  useEffect(() => () => clearTimeout(viewTimer.current), [])
  // Zooms out and pans until every part is inside the area the card leaves free. Why after a drawn frame: only the engine knows where a part is on the screen, and only
  // once it has drawn with the new camera. `commit` keeps the result in the document; `quiet` as for commitView.
  const settling = useRef(null)
  const stopSettling = () => {
    if (settling.current) settling.current()
    settling.current = null
  }
  // every part's box on the screen, as one; Infinity and -Infinity until the engine has drawn them
  const allBounds = () => {
    const box = { x0: 0, y0: 0, x1: 0, y1: 0 }
    const all = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity }
    for (const n of docRef.current.nodes) {
      if (!world.boundsOf(n.id, box)) continue
      all.x0 = Math.min(all.x0, box.x0)
      all.y0 = Math.min(all.y0, box.y0)
      all.x1 = Math.max(all.x1, box.x1)
      all.y1 = Math.max(all.y1, box.y1)
    }
    // Why wider at the two ends: a part's name is wider than its model, and a fit to the models alone left names cut off at the edge or under the card
    all.x0 -= NAME_SPILL * uiScale()
    all.x1 += NAME_SPILL * uiScale()
    return all
  }
  const settle = (covered, quiet) => {
    stopSettling()
    let passes = FIT_PASSES
    let moved = false
    settling.current = world.onFrame(() => {
      const host = hostRef.current
      const all = allBounds()
      const size = host ? { w: host.clientWidth, h: host.clientHeight } : null
      const move = size && size.w && all.x1 > all.x0 ? fitMove(all, freeArea(covered, size), size, FIT_MARGIN * uiScale()) : null
      if (!move || passes === 0) {
        stopSettling()
        if (moved) commitView(quiet)
        return
      }
      passes -= 1
      moved = true
      world.setCamera(panCamera(zoomCamera(camNow(), move.factor), move.dx, move.dy, size), { instant: true })
    })
  }
  useEffect(() => () => stopSettling(), [world]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!ready) return
    if (applied.current && doc.view === committed.current) return
    const first = !applied.current
    applied.current = true
    committed.current = doc.view
    const saved = cameraFromView(doc.view)
    const framed = doc.nodes.length ? world.frame(FRAME_PAD) : { t: [0, 0], dist: 20 }
    // phoneSy 0.5: the landing shifts the scene down on a phone to leave room for its words; the canvas has none
    world.setCamera({ ...(saved || { ...framed, ...DEFAULT_ANGLE }), phoneSy: 0.5 }, { instant: true })
    // after a load the whole drawing is on screen, though the saved view was made on another size of window or with a card open
    if (first && doc.nodes.length) settle(cover, true)
  }, [ready, doc.view, world]) // eslint-disable-line react-hooks/exhaustive-deps
  // "Fit to screen" (toolbar, and the page when it lays the starting design): frame every part, at the angle the reader has. `fitQuiet`: the page's own fit is
  // committed quietly (opening a problem is not an edit). Why the last token is kept and `ready` is a dependency: a fit asked for while the 3D view was still
  // loading is done once it is ready, instead of being dropped.
  const lastFit = useRef(0)
  useEffect(() => {
    if (!fitToken || fitToken === lastFit.current || !ready) return
    lastFit.current = fitToken
    // a part just added asks for a fit only when it is outside what the reader can see (`fitIfOutside` is its id); the engine knows where it is on screen
    if (fitIfOutside) {
      const host = hostRef.current
      if (!host || pointInView(world.screenOf(fitIfOutside), { w: host.clientWidth, h: host.clientHeight })) return
    }
    const cur = camNow()
    const f = doc.nodes.length || doc.groups.length ? world.frame(FRAME_PAD) : { t: [0, 0], dist: 20 }
    world.setCamera({ ...cur, t: f.t, dist: f.dist }, { instant: true })
    commitView(!!fitQuiet)
    settle(cover, !!fitQuiet)
  }, [fitToken, ready]) // eslint-disable-line react-hooks/exhaustive-deps

  // The part card floats over the drawing; when it opens (or changes size) the selected part is moved out from under it by panning the camera. The new view is kept in the
  // document (so it survives a re-render) but quietly: the reader did not move anything, so it must not mark the design changed or start an autosave.
  // Why here: only the engine knows where a part is on screen.
  useEffect(() => {
    if (!clear || !clearToken || !ready || !selection || selection.type !== 'node') return
    const at = world.screenOf(selection.id)
    const host = hostRef.current
    if (!at || !host) return
    const size = { w: host.clientWidth, h: host.clientHeight }
    // every part beside the card when they can be without getting too small; else only the selected one is moved clear, below
    const all = allBounds()
    if (all.x1 > all.x0 && keepAllMove(all, clear, size, FIT_MARGIN * uiScale())) return settle(clear, true)
    // why times the scale: these three are how big a part looks on screen at the design size; on a wide screen the canvas is bigger, so the same framing draws the part bigger too
    const u = uiScale()
    const box = { x0: at[0] - PART_HALF_W * u, x1: at[0] + PART_HALF_W * u, y0: at[1] - PART_ABOVE * u, y1: at[1] + PART_BELOW * u }
    // why: the connect handles sit outside the part's screen box (offset plus half a 24 or 44 px target), and the card is drawn above them, so they must clear it too
    const b = { x0: 0, y0: 0, x1: 0, y1: 0 }
    if (world.boundsOf(selection.id, b)) {
      const reach = HANDLE_OFFSET + hitSize(touch) / 2
      box.x0 = Math.min(box.x0, b.x0 - reach)
      box.x1 = Math.max(box.x1, b.x1 + reach)
      box.y0 = Math.min(box.y0, b.y0 - reach)
      box.y1 = Math.max(box.y1, b.y1 + reach)
    }
    const [dx, dy] = clearanceShift(box, clear, size, CLEAR_PAD * u)
    if (!dx && !dy) return
    world.setCamera(panCamera(camNow(), dx, dy, size))
    commitView(true)
  }, [clearToken]) // eslint-disable-line react-hooks/exhaustive-deps

  // A part link in a result: the selected part goes to the middle of what the card leaves free. Why from the document's position and not the screen's: the panel may
  // only just have come back to view, and this needs no drawn frame. Declared after the clearance pan, so it has the last word.
  useEffect(() => {
    const host = hostRef.current
    const n = panTo && selection && selection.type === 'node' ? doc.nodes.find((x) => x.id === selection.id) : null
    if (!ready || !n || !host) return
    const size = { w: host.clientWidth, h: host.clientHeight }
    const area = freeArea(cover, size)
    stopSettling()
    world.setCamera(panCamera({ ...camNow(), t: [n.pos[0] * S3, n.pos[2] * S3] }, area.x + area.w / 2 - size.w / 2, area.y + area.h / 2 - size.h / 2, size))
    commitView(true)
  }, [panTo]) // eslint-disable-line react-hooks/exhaustive-deps

  // ---- pointer gestures on the host ----
  // the latest props for the native listeners below, which are added once and so would otherwise see the first render's
  const live = useRef({})
  live.current = { doc, onChange, catalog, onSelect, onNotice, tool, onPressPart, drag: setDrag, link, onAddPart, wire, dropEdge: setDropEdge, stopSettling }
  useEffect(() => {
    const host = hostRef.current
    if (!host) return undefined
    const pointers = new Map() // active pointers, for the two-finger gesture
    let g = null // the gesture in progress
    const size = () => ({ w: host.clientWidth, h: host.clientHeight })
    const floor = (e) => world.groundAt(e.clientX, e.clientY)
    const docXZ = (e) => {
      const p = floor(e)
      return p ? [p[0] / S3, p[1] / S3] : null
    }

    const down = (e) => {
      if (!world.ready) return
      live.current.stopSettling()
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
      host.setPointerCapture(e.pointerId)
      const L = live.current
      if (pointers.size === 2) {
        // a second finger turns whatever the first was doing into a camera gesture
        g = { type: 'camera' }
        L.drag(null)
        return
      }
      if (e.button === 2) {
        g = { type: 'orbit', x: e.clientX, y: e.clientY }
        return
      }
      // On a phone there is no right button and no second pointer for one finger, so one finger on empty space has to be the orbit (the mouse keeps drag = pan)
      const empty = e.pointerType === 'touch' ? 'orbit' : 'pan'
      if (e.button !== 0 && e.pointerType === 'mouse') return
      const part = world.pickAt(e.clientX, e.clientY)
      const at = docXZ(e)
      if (L.tool === 'connect') {
        if (part) {
          g = { type: 'press', id: part }
          L.onPressPart(part)
        } else g = { type: empty, x: e.clientX, y: e.clientY }
        return
      }
      if (part) {
        const n = L.doc.nodes.find((x) => x.id === part)
        L.onSelect({ type: 'node', id: part })
        g = { type: 'node', id: part, x: e.clientX, y: e.clientY, off: at && n ? [at[0] - n.pos[0], at[1] - n.pos[2]] : [0, 0], moved: false }
        return
      }
      const head = at && groupHeaderAt(L.doc, at[0], at[1])
      if (head) {
        L.onSelect({ type: 'group', id: head.id })
        g = { type: 'group', id: head.id, x: e.clientX, y: e.clientY, off: [at[0] - head.pos[0], at[1] - head.pos[2]], moved: false }
        return
      }
      const edge = at && edgeAt(L.doc, at[0], at[1])
      if (edge) {
        L.onSelect({ type: 'edge', from: edge.from, to: edge.to })
        g = null
        return
      }
      L.onSelect(null)
      g = { type: empty, x: e.clientX, y: e.clientY }
    }

    let lastHover = 0
    let hoverTimer = 0
    const hoverAt = (x, y) => {
      const over = world.pickAt(x, y)
      if (over) live.current.link.setHover(over)
      else live.current.link.leave()
    }
    const move = (e) => {
      const prev = pointers.get(e.pointerId)
      // No press: the mouse is just moving, which shows the connect handles on the part under it (a finger has no hover; throttled, since picking is a ray cast)
      // (the read-only Solution preview passes no link: it has nothing to connect)
      if (!prev && !g && e.pointerType !== 'touch' && world.ready && live.current.link) {
        clearTimeout(hoverTimer)
        if (e.timeStamp - lastHover < HOVER_EVERY) {
          // why a trailing pick: a mouse that stops inside the throttle gap would otherwise leave the handles on the part it just left, or never show them on the one it reached
          const x = e.clientX
          const y = e.clientY
          hoverTimer = setTimeout(() => {
            if (!g && live.current.link) hoverAt(x, y)
          }, HOVER_EVERY)
          return
        }
        lastHover = e.timeStamp
        hoverAt(e.clientX, e.clientY)
        return
      }
      if (!prev || !g) return
      const L = live.current
      const dx = e.clientX - prev.x
      const dy = e.clientY - prev.y
      if (g.type === 'camera' && pointers.size >= 2) {
        // two fingers: the change in their distance zooms, the movement of their middle pans (the one-finger drag already orbits, so the pair can't orbit too)
        const ids = [...pointers.keys()]
        const before = ids.map((id) => pointers.get(id))
        const after = ids.map((id) => (id === e.pointerId ? { x: e.clientX, y: e.clientY } : pointers.get(id)))
        const step = pinchStep(before, after)
        let cam = camNow()
        cam = zoomCamera(cam, step.factor)
        cam = panCamera(cam, step.dx, step.dy, size())
        world.setCamera(cam, { instant: true })
        commitView()
      } else if (g.type === 'pan') {
        world.setCamera(panCamera(camNow(), dx, dy, size()), { instant: true })
        commitView()
      } else if (g.type === 'orbit') {
        world.setCamera(orbitCamera(camNow(), dx, dy), { instant: true })
        commitView()
      } else if (g.type === 'node' || g.type === 'group') {
        if (!g.moved && Math.hypot(e.clientX - g.x, e.clientY - g.y) < CLICK_SLOP) return
        const at = docXZ(e)
        if (!at) return
        g.moved = true
        const pos = [ops.snap(at[0] - g.off[0]), ops.snap(at[1] - g.off[1])]
        g.pos = pos
        L.drag({ kind: g.type, id: g.id, pos })
      }
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
    }

    const up = (e) => {
      const L = live.current
      pointers.delete(e.pointerId)
      if (host.hasPointerCapture(e.pointerId)) host.releasePointerCapture(e.pointerId)
      const done = g
      if (pointers.size > 0) return
      g = null
      if (!done) return
      if (done.type === 'press') {
        // a drag from one part and a release on another is the same two presses as two clicks
        const over = world.pickAt(e.clientX, e.clientY)
        if (over && over !== done.id) L.onPressPart(over)
      } else if ((done.type === 'node' || done.type === 'group') && done.moved && done.pos) {
        L.onChange((d) => (done.type === 'node' ? ops.moveNode(d, done.id, done.pos) : ops.moveGroup(d, done.id, done.pos)).doc)
        L.drag(null)
      } else {
        L.drag(null)
      }
    }

    // the wheel zooms about the centre; a non-passive listener so the page does not scroll too
    const wheel = (e) => {
      e.preventDefault()
      live.current.stopSettling()
      world.setCamera(zoomCamera(camNow(), Math.exp(e.deltaY * 0.0015)), { instant: true })
      commitView()
    }
    const menu = (e) => e.preventDefault() // right-drag orbits, so the browser's menu must not open under it
    // iOS Safari zooms the whole page on a pinch with its own gesture events, which touch-action alone does not always stop; the canvas owns the pinch
    const noPageZoom = (e) => e.preventDefault()

    // The arrow a part of `component` would go in the middle of under the pointer, or null (D2). Why not over a part: a drop on a part means "here". The arrow
    // test is scene3d's edgeAt, the L-shaped path this view draws.
    const insertTarget = (e, component) => {
      const L = live.current
      if (!L.wire || !L.onAddPart || !component || world.pickAt(e.clientX, e.clientY)) return null
      const at = docXZ(e)
      const edge = at && edgeAt(L.doc, at[0], at[1])
      return edge && insertMode(L.doc, L.catalog, component, edge) ? edge : null
    }
    let lastDrop = null
    // a component dragged in from the sidebar lands where the pointer meets the floor
    const over = (e) => {
      if (e.dataTransfer.types.includes(DRAG_TYPE)) {
        e.preventDefault()
        e.dataTransfer.dropEffect = 'copy'
        const edge = insertTarget(e, dragging.id)
        const key = edge ? `${edge.from}>${edge.to}` : null
        // why only on a change: dragover fires many times a second, and each state change re-renders the view
        if (key !== lastDrop) {
          lastDrop = key
          live.current.dropEdge(key)
        }
      }
    }
    const dragLeave = () => {
      lastDrop = null
      live.current.dropEdge(null)
    }
    const drop = (e) => {
      const id = e.dataTransfer.getData(DRAG_TYPE)
      const L = live.current
      dragLeave()
      if (!id || !L.catalog.byId.has(id)) return
      e.preventDefault()
      const p = floor(e)
      if (!p) return
      const [x, z] = toDocXZ(p[0], p[1], ops.snap)
      // the page's one add (D2 on an arrow, else D3's wiring), so a drop here does what a drop in 2D does
      if (L.onAddPart) {
        L.onAddPart(id, { pos: [x, z], edge: insertTarget(e, id) })
        return
      }
      let created = null
      let error = null
      L.onChange((d) => {
        const r = ops.addNode(d, id, [x, z])
        created = r.id
        error = r.error || null
        return r.doc
      })
      L.onNotice(error)
      if (created) L.onSelect({ type: 'node', id: created })
    }

    host.addEventListener('pointerdown', down)
    // a pending trailing pick must not bring the handles back after the mouse has left
    const leave = () => {
      clearTimeout(hoverTimer)
      if (live.current.link) live.current.link.leave()
    }
    host.addEventListener('pointermove', move)
    host.addEventListener('pointerleave', leave)
    host.addEventListener('pointerup', up)
    host.addEventListener('pointercancel', up)
    host.addEventListener('wheel', wheel, { passive: false })
    host.addEventListener('contextmenu', menu)
    host.addEventListener('gesturestart', noPageZoom)
    host.addEventListener('gesturechange', noPageZoom)
    host.addEventListener('dragover', over)
    host.addEventListener('drop', drop)
    host.addEventListener('dragleave', dragLeave)
    return () => {
      host.removeEventListener('pointerdown', down)
      host.removeEventListener('pointermove', move)
      host.removeEventListener('pointerleave', leave)
      clearTimeout(hoverTimer)
      host.removeEventListener('pointerup', up)
      host.removeEventListener('pointercancel', up)
      host.removeEventListener('wheel', wheel)
      host.removeEventListener('contextmenu', menu)
      host.removeEventListener('gesturestart', noPageZoom)
      host.removeEventListener('gesturechange', noPageZoom)
      host.removeEventListener('dragover', over)
      host.removeEventListener('drop', drop)
      host.removeEventListener('dragleave', dragLeave)
    }
  }, [world, hostRef]) // eslint-disable-line react-hooks/exhaustive-deps

  // ---- the connect handles (ConnectHandles.jsx): the engine says where a part is on the screen and when the picture moved ----
  // why watch instead of state here: the camera moves outside React (orbit, ease, zoom), so the overlay subscribes to the engine's own frame loop and re-projects only when its stamp changes
  const watch = useCallback(
    (bump) => {
      bumpHandles.current = bump
      let seen = world.viewStamp()
      const off = world.onFrame(() => {
        const now = world.viewStamp()
        if (now !== seen) {
          seen = now
          bump()
        }
      })
      return () => {
        bumpHandles.current = null
        off()
      }
    },
    [world],
  )
  const measure = useCallback((id, out) => world.boundsOf(id, out), [world])
  // why nothing until the engine is on: this view stays mounted while the flat view shows, and a second overlay sitting hidden would still run its "hidden: cancel the waiting handle" effect on
  // the link both views share, so a handle clicked in 2D was cancelled at once
  // and nothing without a link: the read-only Solution preview draws this view too, and has nothing to connect
  if (!ready || !link) return null
  return (
    <ConnectHandles link={link} nodes={doc.nodes} measure={measure} watch={watch} stamp={ready} selectedId={selection && selection.type === 'node' ? selection.id : null} hidden={!!drag || tool === 'connect'} touch={touch} />
  )
}

