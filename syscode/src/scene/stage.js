// Why: one renderer set-up (tone, room light, shadows), so every 3D view of the site looks the same
import * as THREE from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'

// Why null: without WebGL the page keeps its line drawing
export function makeStage(canvas, { pixelRatio, shadowSize }) {
  let renderer
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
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
  // wide enough for the largest drawing the canvas allows
  Object.assign(sun.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20, near: 1, far: 70 })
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
  // Why forceContextLoss: browsers cap how many 3D contexts live at once, so leaving a page must give this one back
  const dispose = () => {
    environment.dispose()
    sun.shadow.map?.dispose()
    renderer.dispose()
    renderer.forceContextLoss()
  }
  return { renderer, scene, sun, light, dispose }
}
