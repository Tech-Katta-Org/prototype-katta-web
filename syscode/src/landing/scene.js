// Why one scene: one system, one loop, and a camera that moves in on its load balancer and pulls back out as the page scrolls
import * as THREE from 'three'
import { makeDots } from '../scene/dots.js'
import { makeFloor } from '../scene/floor.js'
import { kindOf } from '../scene/kinds.js'
import { makeKit } from '../scene/kit.js'
import { makeLabels } from '../scene/labels.js'
import { model } from '../scene/models.js'
import { buildRoute } from '../scene/paths.js'
import { lowerRatio, quality } from '../scene/quality.js'
import { makeStage } from '../scene/stage.js'
import { makeZones } from '../scene/zones.js'
import { makeCamera } from './camera.js'
import { draw } from './draw.js'
import { PHONE } from './scroll.js'
import { BACK, PARTS, ROUTES, ZONES } from './system.js'

const point = ([x, z]) => ({ x, z })

// Why null: without WebGL the page stays a complete document with the flat drawing
export function createScene(host, scroll, lost) {
  // a canvas of its own each time, because a released context cannot be had again on the same one
  const canvas = document.createElement('canvas')
  let { pixelRatio: ratio, shadowSize } = quality()
  const stage = makeStage(canvas, { pixelRatio: ratio, shadowSize })
  if (!stage) return null
  host.append(canvas)
  const { renderer, scene } = stage
  // parts move here, so their shadows must too
  renderer.shadowMap.autoUpdate = true
  const css = getComputedStyle(document.documentElement)
  const T = (name) => css.getPropertyValue(`--${name}`).trim()
  const kit = makeKit()
  const floor = makeFloor(scene)
  const dots = makeDots(scene, kit)
  const zones = makeZones(scene)
  const labels = makeLabels(host)
  const view = makeCamera()

  const ringGeo = kit.geo('ring', () => new THREE.RingGeometry(1.2, 1.34, 48).rotateX(-Math.PI / 2))
  const parts = Object.entries(PARTS).map(([id, [component, x, z, size, title]]) => {
    const m = model(T, kit, { ...kindOf(component), layers: 2 })
    const ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ toneMapped: false }))
    ring.position.set(x, 0.02, z)
    m.group.position.set(x, 0, z)
    scene.add(m.group, ring)
    return { id, x, z, size, title, m, ring }
  })
  // Why: the client shows a problem being designed, a seat map with the sold seats in red
  const seat = new THREE.PlaneGeometry(0.09, 0.09)
  const seats = ['switch-off', 'accent'].map((c) => new THREE.MeshBasicMaterial({ color: T(c), toneMapped: false }))
  const lid = parts[0].m.group.children.find((c) => c.isGroup)
  for (let i = 0; i < 50; i++) {
    const s = new THREE.Mesh(seat, seats[(i * 7) % 11 < 3 ? 1 : 0])
    s.position.set(((i % 10) - 4.5) * 0.13 + (i % 10 > 4 ? 0.05 : -0.05), 0.24 + Math.floor(i / 10) * 0.14, 0.065)
    lid.add(s)
  }
  const answer = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 10), new THREE.MeshBasicMaterial({ toneMapped: false }))
  scene.add(answer)

  // Why remade on resize and recolour: the arrows to the levels end at words, and materials carry the look's colour
  let paths = []
  let cams = []
  const drop = () => paths.forEach((p) => (scene.remove(...p.objects), p.dispose()))
  function route(id, points, back) {
    const p = { id, ...buildRoute(T, kit, points.map(point), back) }
    p.base = p.objects[0].material.opacity
    scene.add(...p.objects)
    paths.push(p)
  }
  function layout() {
    const W = canvas.clientWidth
    const H = canvas.clientHeight
    if (!W || !H) return
    renderer.setSize(W, H, false)
    view.resize(W, H)
    scroll.measure()
    const small = W < PHONE
    const fit = (ids, rect, more = []) => view.frame([...parts.filter((p) => ids.includes(p.id)), ...more], small ? [0.08, 0.15, 0.92, 0.9] : rect)
    // the answer's far corner, which must be in the last view
    const corner = [{ x: -8, z: 10.4, size: 0.1 }]
    const hero = ['client', 'lb', 'app', 'cache', 'db', 'queue']
    const all = [...hero, 'appB', 'dbB']
    // the last is the hero with zone B in sight, for when the lost zone has been taken over
    cams = [fit(hero, [0.5, 0.12, 0.94, 0.76]), fit(['lb'], [0.43, 0.11, 0.65, 0.41]), fit(all, [0.43, 0.1, 0.94, 0.82], corner), fit(all, [0.5, 0.1, 0.95, 0.74])]
    drop()
    paths = []
    for (const [id, points] of Object.entries(ROUTES)) route(id, points)
    route('back', BACK)
    // from the load balancer: one arrow in from above, one to each level, one out of the window
    view.aim(cams[1])
    const at = (x, y) => view.onFloor(x, y)
    const lb = [PARTS.lb[1], PARTS.lb[2]]
    const [x, y] = view.screenOf(lb[0], 0, lb[1])
    const ends = small ? [0.2, 0.5, 0.8].map((f) => [W * f, H * 1.15]) : scroll.groups()
    const bus = Math.min(...ends.map((e) => e[1])) - (small ? H * 0.3 : 40)
    route('top', [at(x, -H * 0.15), lb])
    route('out', [lb, at(W * 1.2, y)])
    ends.forEach(([ex, ey], i) => route(`level${i}`, [lb, at(x, bus), at(ex, bus), at(ex, ey)], 0.28))
    recolor()
  }
  function recolor() {
    stage.light(T)
    floor.paint(T)
    floor.cover(0, 0, 80)
    dots.material.color.set(T('s-dot'))
    answer.material.color.set(T('pass'))
    zones.relook(T)
    zones.sync(ZONES, 1)
    for (const p of paths) p.objects[0].material.color.set(T(p.id === 'back' ? 'pass' : 's-path'))
    wake()
  }

  let demo = { app: '', copies: false, zone: '', flows: {} }
  let frame = 0
  let last = 0
  let shown = null
  let wide = 0
  let clock = 0
  let spent = 0
  let count = 0
  let dead = false
  // Why: nothing is drawn while the tab is hidden
  function wake() {
    if (!frame && !dead && !document.hidden) frame = requestAnimationFrame(loop)
  }
  function loop(now) {
    frame = 0
    if (dead || document.hidden || !cams.length) return
    const real = last ? (now - last) / 1000 : 1 / 60
    const dt = Math.min(0.1, real)
    const k = 1 - Math.exp(-dt * 10)
    last = now
    clock += dt
    const target = scroll.where().p
    shown = shown === null || Math.abs(target - shown) < 0.001 ? target : shown + (target - shown) * k
    wide += ((demo.zone === 'fixed' ? 1 : 0) - wide) * k
    draw({ view, cams, scene, parts, zones, paths, dots, labels, answer, renderer, demo, clock, T }, shown, view.mix(cams[0], cams[3], wide))
    // a slow device gets fewer pixels, judged over sixty frames
    spent += dt
    if (++count === 60) {
      const next = lowerRatio(ratio, (spent / count) * 1000)
      if (next !== ratio) {
        renderer.setPixelRatio((ratio = next))
        layout()
      }
      spent = count = 0
    }
    wake()
  }

  const sized = new ResizeObserver(layout)
  sized.observe(host)
  const look = new MutationObserver(recolor)
  look.observe(document.documentElement, { attributes: true, attributeFilter: ['data-look'] })
  const visible = () => ((last = 0), wake())
  document.addEventListener('visibilitychange', visible)
  const gone = () => !dead && lost()
  canvas.addEventListener('webglcontextlost', gone)
  // the words move when the font arrives, and the level arrows must follow them
  document.fonts?.ready.then(() => !dead && layout())
  layout()

  function destroy() {
    dead = true
    cancelAnimationFrame(frame)
    sized.disconnect()
    look.disconnect()
    document.removeEventListener('visibilitychange', visible)
    drop()
    parts.forEach((p) => (p.m.dispose(), p.ring.material.dispose()))
    ;[seat, ...seats, answer.geometry, answer.material].forEach((o) => o.dispose())
    zones.clear()
    labels.dispose()
    dots.dispose()
    floor.dispose()
    kit.dispose()
    stage.dispose()
    host.replaceChildren()
  }
  return { setDemo: (d) => ((demo = d), wake()), wake, destroy }
}
