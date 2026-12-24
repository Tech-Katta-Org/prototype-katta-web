// Why this file: mouse, touch and wheel on the 3D view: drag a part, pan the floor, orbit, zoom
import { moveTo } from './actions.js'

// below this a press is a click, not a drag
const SLOP = 4

export function attachGestures(host, scene, editor, scale) {
  const pointers = new Map()
  // what the current press does: { part, dx, dz, key } | { pan: true } | { orbit: true }
  let gesture = null
  let presses = 0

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

  function down(e) {
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, startX: e.clientX, startY: e.clientY })
    host.setPointerCapture(e.pointerId)
    host.focus({ preventScroll: true })
    if (pointers.size > 1) {
      gesture = { pinch: true }
      return
    }
    const id = e.button === 0 && !e.shiftKey ? scene.pickAt(e.clientX, e.clientY) : null
    if (id) {
      editor.select(id)
      const node = editor.getState().doc.nodes.find((n) => n.id === id)
      const ground = scene.groundAt(e.clientX, e.clientY)
      // the grabbed point stays under the pointer, not the part's middle
      gesture = ground && { part: id, dx: node.pos[0] - ground[0], dz: node.pos[2] - ground[1], key: `drag:${++presses}` }
    } else gesture = e.button === 2 || e.shiftKey ? { orbit: true } : { pan: true }
  }

  function move(e) {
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
    } else if (gesture.part) {
      const ground = scene.groundAt(p.x, p.y)
      if (ground) moveTo(editor, gesture.part, ground[0] + gesture.dx, ground[1] + gesture.dz, gesture.key)
    } else if (gesture.orbit) orbit(p.x - from.x, p.y - from.y)
    else if (gesture.pan) pan(from, p)
  }

  function up(e) {
    pointers.delete(e.pointerId)
    if (pointers.size) return
    // a click on the floor lets the selection go
    if (gesture?.pan && !gesture.started) editor.select(null)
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
