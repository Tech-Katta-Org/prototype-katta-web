// Why this file: mouse, touch and wheel on the 3D view: what is under the pointer, then pan, orbit and zoom
import { beginPress } from './press.js'
import { bent } from './zones.js'

// below this a press is a click, not a drag
const SLOP = 4

export function attachGestures(host, scene, editor, scale) {
  const pointers = new Map()
  // what the current press does: a press.js answer, or { orbit: true } | { pinch: true }
  let gesture = null

  const zoom = (factor) => scene.setCamera({ dist: scene.getCamera().dist * factor })
  const orbit = (dx, dy) => {
    const c = scene.getCamera()
    scene.setCamera({ az: c.az - dx * 0.4, el: c.el + dy * 0.3 })
  }
  // Why floor points: the floor then stays under the pointer at any angle and size
  function pan(from, to) {
    const a = scene.groundAt(from.x, from.y)
    const b = scene.groundAt(to.x, to.y)
    if (!a || !b) return
    const { t } = scene.getCamera()
    scene.setCamera({ t: [t[0] + (a[0] - b[0]) * scale, t[1] + (a[1] - b[1]) * scale] })
  }
  // the arrow being made follows the pointer
  function follow(e) {
    const { connecting } = editor.getState()
    if (!connecting?.from) return
    const under = scene.pickAt(e.clientX, e.clientY)
    scene.preview(connecting.from, under && under !== connecting.from ? under : scene.groundAt(e.clientX, e.clientY))
  }

  function down(e) {
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, startX: e.clientX, startY: e.clientY })
    host.setPointerCapture(e.pointerId)
    host.focus({ preventScroll: true })
    if (pointers.size > 1) {
      // the first finger's work is finished, not dropped: a moved zone must still take in its parts
      gesture?.end?.(null, true)
      editor.seal()
      gesture = { pinch: true }
      return
    }
    if (e.button === 2 || e.shiftKey) {
      gesture = { orbit: true }
      return
    }
    if (e.button !== 0) return
    // Why no handle while Connect waits: the chosen part's dot lies over its neighbour, and a click there must reach the neighbour
    const handle = editor.getState().connecting ? null : (e.target.dataset?.handle ?? null)
    gesture = beginPress(editor, { handle, id: handle ? null : scene.pickAt(e.clientX, e.clientY), point: scene.groundAt(e.clientX, e.clientY), route: bent })
  }

  function move(e) {
    follow(e)
    const p = pointers.get(e.pointerId)
    if (!p) return scene.setHovered(scene.pickAt(e.clientX, e.clientY))
    const from = { x: p.x, y: p.y }
    const other = [...pointers.values()].find((q) => q !== p)
    const before = other && Math.hypot(p.x - other.x, p.y - other.y)
    p.x = e.clientX
    p.y = e.clientY
    if (!gesture) return
    if (!gesture.started && Math.hypot(p.x - p.startX, p.y - p.startY) < SLOP) return
    gesture.started = true
    if (gesture.pinch && other) {
      zoom(before / Math.max(1, Math.hypot(p.x - other.x, p.y - other.y)))
      orbit((p.x - from.x) / 2, (p.y - from.y) / 2)
    } else if (gesture.orbit) orbit(p.x - from.x, p.y - from.y)
    else if (gesture.pan) pan(from, p)
    else gesture.move?.(scene.groundAt(p.x, p.y))
  }

  function up(e) {
    pointers.delete(e.pointerId)
    if (pointers.size) return
    gesture?.end?.(scene.pickAt(e.clientX, e.clientY), Boolean(gesture.started))
    editor.seal()
    gesture = null
  }

  // Why not passive: the wheel zooms the drawing instead of scrolling the page
  const wheel = (e) => {
    e.preventDefault()
    zoom(Math.exp(e.deltaY * 0.0012))
  }
  const menu = (e) => e.preventDefault()
  const leave = () => scene.setHovered(null)
  const events = { pointerdown: down, pointermove: move, pointerup: up, pointercancel: up, pointerleave: leave, contextmenu: menu }
  Object.entries(events).forEach(([name, fn]) => host.addEventListener(name, fn))
  host.addEventListener('wheel', wheel, { passive: false })
  return () => {
    Object.entries(events).forEach(([name, fn]) => host.removeEventListener(name, fn))
    host.removeEventListener('wheel', wheel)
  }
}
