// Why this file: the palette shows each part as the drawing does: every model is pictured once per look, then only the image is kept
import * as THREE from 'three'
import { kindOf } from './kinds.js'
import { makeKit } from './kit.js'
import { model } from './models.js'
import { makeStage } from './stage.js'

const SIZE = 56
const made = new Map()

// Why a pause between pictures: all of them in one task froze a slow laptop for a second while the page opened
const breathe = () => new Promise((done) => setTimeout(done))

// Why one after another: each run holds a WebGL context, and a browser that has too many open drops the oldest, which can be the drawing itself
let last = Promise.resolve()
export function pictures(parts) {
  const run = last.then(() => draw(parts))
  // a run that failed must not stop the next one
  last = run.catch(() => {})
  return run
}

// `parts` are catalog entries; answers { id: data URL }, or {} without WebGL so the palette keeps its plain dots
async function draw(parts) {
  const look = document.documentElement.dataset.look
  if (!made.has(look)) made.set(look, {})
  const done = made.get(look)
  const missing = parts.filter((p) => !done[p.id])
  if (!missing.length) return { ...done }
  const canvas = document.createElement('canvas')
  const stage = makeStage(canvas, { pixelRatio: 1, shadowSize: 256 })
  if (!stage) return {}
  const kit = makeKit()
  // Why finally: the context must be given back even when one model fails
  try {
    const css = getComputedStyle(document.documentElement)
    const T = (name) => css.getPropertyValue(`--${name}`).trim()
    stage.light(T)
    stage.shadows(0, 0, 4)
    stage.renderer.setSize(SIZE, SIZE, false)
    const camera = new THREE.OrthographicCamera(-1.2, 1.2, 1.2, -1.2, 0.1, 40)
    for (const part of missing) {
      await breathe()
      // the colours are read as they are now, so a look changed meanwhile must not be stored under the old one
      if (document.documentElement.dataset.look !== look) break
      const built = model(T, kit, kindOf(part.id, part.category))
      stage.scene.add(built.group)
      camera.position.set(8, 6.5 + built.top / 2, 8)
      camera.lookAt(0, built.top / 2, 0)
      stage.renderer.render(stage.scene, camera)
      done[part.id] = canvas.toDataURL()
      stage.scene.remove(built.group)
    }
  } finally {
    kit.dispose()
    // also gives the WebGL context back at once: a browser allows only a few
    stage.dispose()
  }
  return { ...done }
}
