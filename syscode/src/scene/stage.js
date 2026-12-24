// Why: one renderer set-up (tone, room light, shadows), so every 3D view of the site looks the same
import * as THREE from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'

// Why null: without WebGL the page keeps its line drawing
export function makeStage(canvas, { pixelRatio, shadowSize }) {
  // Why asked first: three logs an error of its own when there is no WebGL, and a missing feature is not an error
  const context = canvas.getContext('webgl2', { antialias: true, alpha: true })
  if (!context) return null
  let renderer
  try {
    renderer = new THREE.WebGLRenderer({ canvas, context })
  } catch {
    return null
  }
  renderer.setPixelRatio(pixelRatio)
  // the floor colour is the panel behind the transparent canvas
  renderer.setClearAlpha(0)
  renderer.outputColorSpace = THREE.SRGBColorSpace
  // keeps the pastel colours' hue; the film-like curve washes them out
  renderer.toneMapping = THREE.NeutralToneMapping
  renderer.toneMappingExposure = 1.05
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFSoftShadowMap

  const scene = new THREE.Scene()
  const hemi = new THREE.HemisphereLight()
  const sun = new THREE.DirectionalLight()
  sun.castShadow = true
  sun.shadow.mapSize.set(shadowSize, shadowSize)
  // Why on request: shadows change only when a part does, not while dots move
  renderer.shadowMap.autoUpdate = false
  sun.shadow.bias = -0.0004
  sun.shadow.normalBias = 0.03
  sun.shadow.radius = 5
  scene.add(hemi, sun, sun.target)

  const generator = new THREE.PMREMGenerator(renderer)
  const room = new RoomEnvironment()
  const environment = generator.fromScene(room, 0.04)
  scene.environment = environment.texture
  scene.environmentIntensity = 0.35
  room.dispose()
  generator.dispose()

  // Why: light follows the tokens, so colours read the same on a white and a black floor
  const light = (T) => {
    hemi.color.set(T('s-sky'))
    hemi.groundColor.set(T('s-ground'))
    hemi.intensity = Number(T('s-hemi'))
    sun.color.set(T('s-sky'))
    sun.intensity = Number(T('s-sun'))
  }
  // Why sized to the drawing: a fixed shadow box cuts off the shadows of a large one
  const shadows = (x, z, span) => {
    const half = Math.max(20, span / 2 + 6)
    sun.target.position.set(x, 0, z)
    sun.target.updateMatrixWorld()
    sun.position.set(x - 0.44 * half, half, z + 0.56 * half)
    Object.assign(sun.shadow.camera, { left: -half * 1.4, right: half * 1.4, top: half * 1.4, bottom: -half * 1.4, near: 0.5, far: half * 4 })
    sun.shadow.camera.updateProjectionMatrix()
    renderer.shadowMap.needsUpdate = true
  }
  // Why forceContextLoss: browsers cap how many 3D contexts live at once, so leaving a page must give this one back
  const dispose = () => {
    environment.dispose()
    sun.shadow.map?.dispose()
    renderer.dispose()
    renderer.forceContextLoss()
  }
  return { renderer, scene, light, shadows, dispose }
}
