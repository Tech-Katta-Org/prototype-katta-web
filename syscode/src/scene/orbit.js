// Why this file: a read-only drawing is only turned and zoomed; gestures.js belongs to the editor and would move parts
// Why these: the same view as the start, seen nearly from the front, so names lie side by side and not on each other
export const HOME = Object.freeze({ az: 8, el: 52 })
// one press of a zoom button or key
export const STEP = 1.2
// degrees for one press of an arrow key
const TURN = 10

export const zoomBy = (view, factor) => view.setCamera({ dist: view.getCamera().dist * factor })
// Why the angle is set first: "Fit" also undoes the reader's turning, and framing keeps whatever angle it finds
export function fitHome(view) {
  view.setCamera(HOME)
  view.frame()
}

// Returns a function that takes the listeners away
export function attachOrbit(host, view) {
  const pointers = new Map()
  const turn = (dx, dy) => {
    const { az, el } = view.getCamera()
    view.setCamera({ az: az - dx * 0.4, el: el + dy * 0.3 })
  }
  // Why the main button only: a right click opens the browser's menu, which can swallow the release
  const down = (e) => {
    if (e.button !== 0 || e.ctrlKey) return
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
    host.setPointerCapture(e.pointerId)
  }
  const move = (e) => {
    const p = pointers.get(e.pointerId)
    if (!p) return
    // a release that never arrived must not leave the drawing turning by itself
    if (!e.buttons) return void pointers.delete(e.pointerId)
    const other = [...pointers.values()].find((q) => q !== p)
    const before = other && Math.hypot(p.x - other.x, p.y - other.y)
    const [dx, dy] = [e.clientX - p.x, e.clientY - p.y]
    p.x = e.clientX
    p.y = e.clientY
    // two fingers zoom, one finger or the mouse turns
    if (other) zoomBy(view, before / Math.max(1, Math.hypot(p.x - other.x, p.y - other.y)))
    else turn(dx, dy)
  }
  const up = (e) => pointers.delete(e.pointerId)
  // Why only with Ctrl or ⌘ (a trackpad pinch sends Ctrl): the drawing sits in a scrolling text, and a plain wheel must scroll past it
  const wheel = (e) => {
    if (!e.ctrlKey && !e.metaKey) return
    e.preventDefault()
    zoomBy(view, Math.exp(e.deltaY * 0.006))
  }
  // Why keys: turning and zooming need no mouse
  const keys = { ArrowLeft: () => turn(TURN / 0.4, 0), ArrowRight: () => turn(-TURN / 0.4, 0), ArrowUp: () => turn(0, TURN / 0.3), ArrowDown: () => turn(0, -TURN / 0.3), '+': () => zoomBy(view, 1 / STEP), '=': () => zoomBy(view, 1 / STEP), '-': () => zoomBy(view, STEP), 0: () => fitHome(view) }
  const key = (e) => {
    // the browser's own zoom keys stay the browser's
    if (e.ctrlKey || e.metaKey || e.altKey || !keys[e.key]) return
    e.preventDefault()
    keys[e.key]()
  }
  const events = { pointerdown: down, pointermove: move, pointerup: up, pointercancel: up, keydown: key }
  Object.entries(events).forEach(([name, fn]) => host.addEventListener(name, fn))
  host.addEventListener('wheel', wheel, { passive: false })
  return () => {
    Object.entries(events).forEach(([name, fn]) => host.removeEventListener(name, fn))
    host.removeEventListener('wheel', wheel)
  }
}
