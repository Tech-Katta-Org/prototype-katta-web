// Why: one live view of a drawing; the page hands over the drawing and this keeps the picture true to it
import * as THREE from 'three'
import { makeCamera } from './camera.js'
import { makeFloor } from './floor.js'
import { makeKit } from './kit.js'
import { model } from './models.js'
import { buildPath } from './paths.js'
import { quality } from './quality.js'
import { makeStage } from './stage.js'

// one instanced mesh for all request dots keeps them to a single draw call with a hard cap
const MAX_DOTS = 320
// how far and how slowly the camera sways, so the picture feels alive without moving anything out of frame
const SWAY = 7
const SWAY_MS = 4000

// Why null: without WebGL the caller keeps its line drawing
export function createScene(host, { spin = false, onLost } = {}) {
  const settings = quality()
  const canvas = document.createElement('canvas')
  const stage = makeStage(canvas, settings)
  if (!stage) return null
  host.appendChild(canvas)
  const { renderer, scene, sun } = stage
  // for a reader who wants less motion, one still picture
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches
  const kit = makeKit()
  const floor = makeFloor(scene)
  const { camera, place, fit } = makeCamera(scene, sun)
  scene.fog = new THREE.Fog(0, 30, 90)

  const dotMaterial = new THREE.MeshBasicMaterial({ toneMapped: false })
  const dots = new THREE.InstancedMesh(kit.geo('dot', () => new THREE.BoxGeometry(0.11, 0.11, 0.11)), dotMaterial, MAX_DOTS)
  dots.count = 0
  dots.frustumCulled = false
  scene.add(dots)

  let T = null
  let doc = null
  let parts = []
  let paths = []
  let frame = 0
  let last = 0
  let onScreen = false
  let width = 0
  let height = 0

  const matrix = new THREE.Matrix4()
  const point = new THREE.Vector3()
  // Why: dots travel from caller to called, which shows the direction of the requests
  function moveDots(time) {
    let n = 0
    for (const path of paths) {
      for (let i = 0; i < path.dots && n < MAX_DOTS; i++) {
        path.curve.getPointAt((time / 4000 + i / path.dots) % 1, point)
        dots.setMatrixAt(n++, matrix.makeTranslation(point.x, 0.12, point.z))
      }
    }
    dots.count = n
    dots.instanceMatrix.needsUpdate = true
  }

  // Why: everything that changes over time is set here, then drawn once
  function draw(time) {
    if (!width || !height) return
    moveDots(time)
    place(spin && !still ? SWAY * Math.sin(time / SWAY_MS) : 0)
    renderer.render(scene, camera)
  }

  const tick = (time) => {
    frame = requestAnimationFrame(tick)
    // a little slack, so a 60 Hz screen gives 30 pictures and not 20
    if (time - last < settings.frameMs - 4) return
    last = time
    draw(time)
  }
  // Why: nothing runs while the view is scrolled away or the tab is hidden
  function run() {
    const wanted = !still && onScreen && !document.hidden
    if (wanted && !frame) frame = requestAnimationFrame(tick)
    if (!wanted && frame) {
      cancelAnimationFrame(frame)
      frame = 0
    }
  }

  // Why: rebuilds must free the old parts, or editing leaks
  function clear() {
    for (const { m } of parts) {
      scene.remove(m.group)
      m.dispose()
    }
    for (const path of paths) {
      scene.remove(...path.objects)
      path.dispose()
    }
    parts = []
    paths = []
  }
  const frameAll = () => {
    if (width && height) fit(parts.map(({ def, m }) => ({ x: def.x, z: def.z, top: m.top })), width, height)
  }
  // Why a full rebuild: a handful of parts is cheap, and the picture cannot drift from the drawing
  function build() {
    clear()
    if (!doc) return
    parts = Object.values(doc.parts).map((def) => {
      const m = model(T, kit, def.kind)
      m.group.position.set(def.x, 0, def.z)
      scene.add(m.group)
      return { def, m }
    })
    paths = doc.arrows.map(([from, to]) => {
      const path = buildPath(T, kit, doc.parts[from], doc.parts[to])
      scene.add(...path.objects)
      return path
    })
    frameAll()
    draw(last)
  }
  const setDoc = (next) => {
    doc = next
    build()
  }

  // Why read from the host: a section may override the page's colours, as the black strip does
  function relook() {
    const css = getComputedStyle(host)
    T = (name) => css.getPropertyValue(`--${name}`).trim()
    stage.light(T)
    floor.paint(T)
    scene.fog.color.set(T('s-floor'))
    dotMaterial.color.set(T('s-dot'))
    build()
  }
  relook()

  // Why: the drawing buffer follows the panel; an unchanged size must not clear the picture
  const sized = new ResizeObserver(() => {
    const w = host.clientWidth
    const h = host.clientHeight
    if (w === width && h === height) return
    width = w
    height = h
    if (!w || !h) return
    renderer.setSize(w, h, false)
    frameAll()
    draw(last)
  })
  sized.observe(host)
  const watched = new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting
    run()
  })
  watched.observe(host)
  // the mode button changes data-look, and the parts change colour with it
  const looked = new MutationObserver(relook)
  looked.observe(document.documentElement, { attributes: true, attributeFilter: ['data-look'] })
  document.addEventListener('visibilitychange', run)
  // the browser may take the context away; the page then falls back
  const lost = () => onLost?.()
  canvas.addEventListener('webglcontextlost', lost)

  // Why: leaving the page must stop the loop and give back all GPU memory
  function dispose() {
    onScreen = false
    run()
    sized.disconnect()
    watched.disconnect()
    looked.disconnect()
    document.removeEventListener('visibilitychange', run)
    // before the forced loss below, which would report it as a failure
    canvas.removeEventListener('webglcontextlost', lost)
    clear()
    floor.dispose()
    dots.dispose()
    dotMaterial.dispose()
    kit.dispose()
    stage.dispose()
    canvas.remove()
  }

  return { setDoc, relook, dispose }
}
