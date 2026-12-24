// Why this file: the palette shows each part as the drawing does: every model is pictured once per look, then only the image is kept
import * as THREE from 'three'
import { kindOf } from './kinds.js'
import { makeKit } from './kit.js'
import { model } from './models.js'
import { makeStage } from './stage.js'

// Why four times the size it is shown at: the browser scales it down smoothly on a sharp screen
const SIZE = 144
const made = new Map()

// Why a few at a time: each is shown soon after it is drawn, and React does not redraw the list 35 times
const BATCH = 6

// Why a pause between pictures: all of them in one task froze a slow laptop for a second while the page opened
const breathe = () => new Promise((done) => setTimeout(done))

// Why one after another: each run holds a WebGL context, and a browser that has too many open drops the oldest, which can be the drawing itself
let last = Promise.resolve()
export function pictures(parts, onSome) {
  const run = last.then(() => draw(parts, onSome))
  // a run that failed must not stop the next one
  last = run.catch(() => {})
  return run
}

// Why each picture is framed by its own shape: a post fills a third of what a board does, and at this size every pixel counts
function frame(camera, group) {
  camera.updateMatrixWorld()
  const seen = new THREE.Box3()
  const v = new THREE.Vector3()
  group.updateMatrixWorld(true)
  group.traverse((mesh) => {
    const at = mesh.geometry?.getAttribute('position')
    for (let i = 0; at && i < at.count; i += 1) seen.expandByPoint(v.fromBufferAttribute(at, i).applyMatrix4(mesh.matrixWorld).applyMatrix4(camera.matrixWorldInverse))
  })
  const half = Math.max(seen.max.x - seen.min.x, seen.max.y - seen.min.y) * 0.53
  const [x, y] = [(seen.min.x + seen.max.x) / 2, (seen.min.y + seen.max.y) / 2]
  Object.assign(camera, { left: x - half, right: x + half, top: y + half, bottom: y - half })
  camera.updateProjectionMatrix()
}

// `parts` are catalog entries; answers { id: data URL }, or null without WebGL so the palette shows its plain dots.
// `onSome` is given what is ready so far, every few pictures
async function draw(parts, onSome) {
  const look = document.documentElement.dataset.look
  if (!made.has(look)) made.set(look, {})
  const done = made.get(look)
  const missing = parts.filter((p) => !done[p.id])
  if (!missing.length) return { ...done }
  const canvas = document.createElement('canvas')
  const stage = makeStage(canvas, { pixelRatio: 1, shadowSize: 256 })
  if (!stage) return null
  const kit = makeKit()
  // Why finally: the context must be given back even when one model fails
  try {
    const css = getComputedStyle(document.documentElement)
    // Why `pic-` first: at 36 px the dark look's graphite is lost on the panel, so the look may give the pictures a lighter one
    const T = (name) => (css.getPropertyValue(`--pic-${name}`) || css.getPropertyValue(`--${name}`)).trim()
    stage.light(T)
    stage.shadows(0, 0, 4)
    stage.renderer.setSize(SIZE, SIZE, false)
    const camera = new THREE.OrthographicCamera(-1.16, 1.16, 1.16, -1.16, 0.1, 40)
    let fresh = 0
    for (const part of missing) {
      await breathe()
      // the colours are read as they are now, so a look changed meanwhile must not be stored under the old one
      if (document.documentElement.dataset.look !== look) break
      const built = model(T, kit, kindOf(part.id, part.category), { fine: false })
      stage.scene.add(built.group)
      camera.position.set(8, 6.5 + built.top / 2, 8)
      camera.lookAt(0, built.top / 2, 0)
      frame(camera, built.group)
      stage.renderer.render(stage.scene, camera)
      done[part.id] = canvas.toDataURL()
      stage.scene.remove(built.group)
      if (++fresh % BATCH === 0) onSome?.({ ...done })
    }
  } finally {
    kit.dispose()
    // also gives the WebGL context back at once: a browser allows only a few
    stage.dispose()
  }
  return { ...done }
}
