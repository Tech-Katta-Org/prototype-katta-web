// Why one place: one frame of the drawing for a place p of the journey: parts, zones, arrows, dots and names
import { clamp, ease } from './scroll.js'

export function draw(S, p, hero) {
  const { view, cams, scene, parts, zones, paths, dots, labels, answer, renderer, demo, clock, T } = S
  const { W, H } = view.size
  const close = clamp(1 - Math.abs(p - 1) * 1.6)
  const end = clamp((p - 1.2) * 2.5)
  const over = p < 0.5
  const c = p < 1 ? view.mix(hero, cams[1], p) : view.mix(cams[1], cams[2], p - 1)
  view.aim(c)
  const sun = scene.children.find((o) => o.isDirectionalLight)
  sun.target.position.set(c.x, 0, c.z)
  sun.position.set(c.x - 9, 20, c.z + 11)
  const named = new Map()
  const states = {}
  const zoneB = end > 0 || (over && demo.zone === 'fixed')
  for (const part of parts) {
    const { id, m, ring } = part
    let state = ''
    let note = ''
    if (over && id === 'app' && demo.app) [state, note] = [demo.app, { full: 'overloaded', down: 'lost', ok: '×3' }[demo.app]]
    if (over && demo.zone && ['app', 'cache', 'db'].includes(id)) [state, note] = ['down', 'lost']
    if (over && demo.zone === 'fixed' && (id === 'appB' || id === 'dbB')) state = 'ok'
    const copy = id === 'c1' || id === 'c2'
    // the whole system has answered
    if (end > 0.5 && !copy) state = 'ok'
    if (end === 1 && id === 'client') note = '200 OK'
    const here = copy ? demo.copies && over : id === 'appB' || id === 'dbB' ? zoneB : true
    const s = part.size * (id === 'lb' ? 1 : 1 - ease(close * 1.5))
    m.group.visible = here && s > 0.02
    m.group.scale.setScalar(Math.max(0.01, s))
    const bad = state === 'down' || state === 'full'
    m.paint(bad ? 'bad' : null)
    ring.visible = m.group.visible && (bad || state === 'ok')
    ring.scale.setScalar(s)
    ring.material.color.set(T(bad ? 'fail' : 'pass'))
    if (m.group.visible && !copy && Math.abs(p - Math.round(p)) < 0.2) {
      const look = { title: `${bad ? '✕ ' : state ? '✓ ' : ''}${demo.zone === 'fixed' && over && id === 'dbB' ? 'New main database' : part.title}`, sizes: note }
      named.set(id, { id, x: part.x, z: part.z, model: { top: m.top * s }, look })
      if (state) states[id] = bad ? 'bad' : 'ok'
    }
  }
  const lit = new Map()
  for (const [id, zone] of zones.all) {
    const on = close === 0 && (over || end > 0.5) && (id === 'a' || zoneB)
    zone.objects.forEach((o) => (o.visible = on))
    zone.objects[0].material.color.set(T(over && demo.zone && id === 'a' ? 'fail' : end ? 'pass' : 's-path'))
    zone.objects[0].material.opacity = over && demo.zone && id === 'a' ? 0.16 : 0.06
    if (on) lit.set(id, zone)
  }
  const moving = new Map()
  for (const path of paths) {
    const level = path.id === 'top' || path.id === 'out' || path.id.startsWith('level')
    let a = level ? ease(close * 2 - 1) : 1 - ease(close * 1.5)
    if (path.id === 'lbB' || path.id === 'dbB') a *= zoneB ? 1 : 0
    if (path.id === 'back') a *= end
    const flow = (over && demo.flows[path.id]) || 'flow'
    if (flow === 'dead') a *= 0.2
    path.objects.forEach((o) => (o.visible = a > 0.05))
    path.objects[0].material.opacity = path.base * a
    if (a < 0.6 || flow === 'dead' || path.id === 'back') continue
    const stuck = flow === 'stuck'
    // Why: requests that cannot get in stay piled up in front of the broken part
    const curve = stuck ? { getPointAt: (t, v) => path.curve.getPointAt(0.62 - t * 0.3, v) } : path.curve
    moving.set(path.id, { curve, dots: stuck ? 14 : flow === 'busy' ? 9 : path.dots, trip: stuck ? Infinity : flow === 'busy' ? 1600 : 4000, scale: 1.6 })
  }
  dots.move(moving, clock * 1000)
  // the green answer travels to the client with the scroll, then keeps going round
  answer.visible = end > 0.2
  if (answer.visible) paths.find((q) => q.id === 'back').curve.getPointAt(p > 1.98 ? (clock / 4) % 1 : clamp((p - 1.3) / 0.7), answer.position).setY(0.3)
  renderer.render(scene, view.camera)
  labels.update({ parts: named, zones: lit, camera: view.camera, width: W, height: H, pxPerUnit: 100, states })
}
