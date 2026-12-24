// Why this file: one light and one shadow look cheap. This averages many renders, each lit from another direction, into soft contact shadows and dark creases. Dev only, like learn-models.js.
import * as THREE from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { build } from './learn-models.js'

// the size on the card (style.css, .lcard img); the file is twice that, and it is rendered at twice the file's size
const WIDTH = 150
const HEIGHT = 124
const W = WIDTH * 4
const H = HEIGHT * 4
// enough that no single shadow can be seen
const SAMPLES = 192
// the same view for all eight pictures: narrow lens, looking along the diagonal
const FOV = 18
const AZ = Math.PI / 4
const EL = (30 * Math.PI) / 180
// Why these edges: the card's mask fades the left, and nothing may touch the picture's edge
const BOX = { x0: 23, x1: 146, y0: 11, y1: 112 }

// Why per look: near-black needs much sky light and a strong rim before top, left and right side read as three tones
const LIGHTING = {
  dark: { sun: 3, key: 0.55, env: 0.7, rim: { color: '#c3d0f5', intensity: 8 }, shadow: 0.62 },
  light: { sun: 4, key: 0.55, env: 0.9, rim: { color: '#ffffff', intensity: 2.2 }, shadow: 0.24 },
}

// Why a fixed sequence: the same picture on every run, and samples spread more evenly than random ones
const seq = (i, k) => (0.5 + i * [0.7548776662466927, 0.5698402909980532, 0.6180339887498949, 0.4142135623730951, 0.7320508075688772, 0.2360679774997898, 0.6457513110645906][k]) % 1
const DOWN = new THREE.Vector3(0, 1, 0)

// the key light: a disc about 25 degrees wide, upper left front of the camera
const KEY = new THREE.Vector3(-0.3, 0.76, 0.58).normalize()
const sideA = new THREE.Vector3().crossVectors(KEY, DOWN).normalize()
const sideB = new THREE.Vector3().crossVectors(KEY, sideA)
function keyDirection(u, v) {
  const r = Math.tan((13 * Math.PI) / 180) * Math.sqrt(u)
  return KEY.clone().addScaledVector(sideA, r * Math.cos(v * 2 * Math.PI)).addScaledVector(sideB, r * Math.sin(v * 2 * Math.PI)).normalize()
}
// the dome: cosine-weighted, never flatter than about 8 degrees, where shadows would run off the picture
function domeDirection(u, v) {
  const t = u * 0.98
  return new THREE.Vector3(Math.sqrt(t) * Math.cos(v * 2 * Math.PI), Math.sqrt(1 - t), Math.sqrt(t) * Math.sin(v * 2 * Math.PI))
}

// Why the Khronos neutral curve: it keeps the accent's hue, as in the live scene
function tone(c) {
  const x = Math.min(...c)
  const offset = x < 0.08 ? x - 6.25 * x * x : 0.04
  c = c.map((v) => v - offset)
  const peak = Math.max(...c)
  if (peak < 0.76) return c
  const next = 1 - 0.0576 / (peak - 0.52)
  const g = 1 - 1 / (0.15 * (peak - next) + 1)
  return c.map((v) => (v * next) / peak + (next - (v * next) / peak) * g)
}
const srgb = (v) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055)

let renderer
let environment

export function render(slug, look) {
  if (!renderer) {
    renderer = new THREE.WebGLRenderer({ alpha: true, antialias: false })
    renderer.setClearColor(0x000000, 0)
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFShadowMap
    environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.02).texture
  }
  const light = LIGHTING[look]
  const { group } = build(slug, look)
  const scene = new THREE.Scene()
  scene.add(group)
  scene.environment = environment
  scene.environmentIntensity = light.env
  group.updateMatrixWorld(true)
  const bounds = new THREE.Box3().setFromObject(group)
  const centre = bounds.getCenter(new THREE.Vector3())
  const reach = bounds.getSize(new THREE.Vector3()).length() / 2

  // the ground holds only a shadow, which fades out well before the picture ends
  const ground = new THREE.ShadowMaterial({ opacity: light.shadow, depthWrite: false })
  const size = bounds.getSize(new THREE.Vector3())
  const foot = Math.max(size.x, size.z) / 2
  ground.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace('void main() {', 'varying vec2 vAt;\nvoid main() {\nvAt = position.xy;')
    shader.fragmentShader = shader.fragmentShader
      .replace('void main() {', 'varying vec2 vAt;\nvoid main() {')
      .replace('#include <tonemapping_fragment>', `gl_FragColor.a *= 1.0 - smoothstep(${(foot * 0.75).toFixed(2)}, ${(foot * 1.6).toFixed(2)}, length(vAt));\n#include <tonemapping_fragment>`)
  }
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), ground)
  floor.rotation.x = -Math.PI / 2
  floor.position.set(centre.x, bounds.min.y - 0.002, centre.z)
  floor.receiveShadow = true
  scene.add(floor)

  const directional = (color, intensity) => {
    const sun = new THREE.DirectionalLight(color, intensity)
    sun.castShadow = true
    sun.shadow.mapSize.set(1024, 1024)
    sun.shadow.bias = -0.0004
    sun.shadow.normalBias = 0.025
    const half = reach * 1.7
    Object.assign(sun.shadow.camera, { left: -half, right: half, top: half, bottom: -half, near: 0.5, far: reach * 8 })
    sun.target.position.copy(centre)
    scene.add(sun, sun.target)
    return sun
  }
  const sun = directional('#ffffff', light.sun)
  const rim = directional(light.rim.color, light.rim.intensity)
  // Why the projection is scaled and not the camera moved: every picture keeps the same lens and angle, only framed
  const camera = new THREE.PerspectiveCamera(FOV, W / H, 1, 200)
  camera.position.set(Math.cos(EL) * Math.sin(AZ), Math.sin(EL), Math.cos(EL) * Math.cos(AZ)).multiplyScalar(45).add(centre)
  camera.lookAt(centre)
  camera.updateMatrixWorld()
  const base = camera.projectionMatrix.clone()
  const seen = { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity }
  const v = new THREE.Vector3()
  group.traverse((mesh) => {
    const at = mesh.geometry?.attributes.position
    if (!at) return
    for (let i = 0; i < at.count; i++) {
      v.fromBufferAttribute(at, i).applyMatrix4(mesh.matrixWorld).project(camera)
      seen.x0 = Math.min(seen.x0, v.x)
      seen.x1 = Math.max(seen.x1, v.x)
      seen.y0 = Math.min(seen.y0, v.y)
      seen.y1 = Math.max(seen.y1, v.y)
    }
  })
  const nx = (x) => (x / WIDTH) * 2 - 1
  const ny = (y) => 1 - (y / HEIGHT) * 2
  const scale = Math.min((nx(BOX.x1) - nx(BOX.x0)) / (seen.x1 - seen.x0), (ny(BOX.y0) - ny(BOX.y1)) / (seen.y1 - seen.y0))
  const tx = (nx(BOX.x0) + nx(BOX.x1)) / 2 - (scale * (seen.x0 + seen.x1)) / 2
  const ty = (ny(BOX.y0) + ny(BOX.y1)) / 2 - (scale * (seen.y0 + seen.y1)) / 2
  // jx, jy: a shift of less than a pixel, which averages to smooth edges
  const frame = (jx, jy) => {
    camera.projectionMatrix.set(scale, 0, 0, tx + (jx * 2) / W, 0, scale, 0, ty + (jy * 2) / H, 0, 0, 1, 0, 0, 0, 0, 1).multiply(base)
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
  }

  const one = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType })
  const sum = new THREE.WebGLRenderTarget(W, H, { type: THREE.FloatType, depthBuffer: false })
  const add = new THREE.ShaderMaterial({
    uniforms: { map: { value: one.texture } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `uniform sampler2D map; varying vec2 vUv; void main() { gl_FragColor = texture2D(map, vUv) / ${SAMPLES}.0; }`,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneFactor,
    blendSrcAlpha: THREE.OneFactor,
    blendDstAlpha: THREE.OneFactor,
    depthTest: false,
    depthWrite: false,
  })
  const quad = new THREE.Scene().add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), add))
  renderer.setRenderTarget(sum)
  renderer.clear()
  let keyed = 0
  let domed = 0
  for (let i = 0; i < SAMPLES; i++) {
    const isKey = Math.floor((i + 1) * light.key) > Math.floor(i * light.key)
    const n = isKey ? keyed++ : domed++
    const towards = isKey ? keyDirection(seq(n, 0), seq(n, 1)) : domeDirection(seq(n, 0), seq(n, 1))
    sun.position.copy(centre).addScaledVector(towards, reach * 4)
    // the rim light comes from behind, a little to the right, and is softened the same way
    const back = new THREE.Vector3(-0.35 + (seq(i, 2) - 0.5) * 0.35, 0.13 + (seq(i, 3) - 0.5) * 0.18, -0.93).normalize()
    rim.position.copy(centre).addScaledVector(back, reach * 4)
    frame(seq(i, 2) - 0.5, seq(i, 3) - 0.5)
    renderer.autoClear = true
    renderer.setRenderTarget(one)
    renderer.render(scene, camera)
    renderer.autoClear = false
    renderer.setRenderTarget(sum)
    renderer.render(quad, camera)
  }
  const data = new Float32Array(W * H * 4)
  renderer.readRenderTargetPixels(sum, 0, 0, W, H, data)
  one.dispose()
  sum.dispose()
  renderer.setRenderTarget(null)
  renderer.autoClear = true

  // half size, tone once, and undo the premultiplied alpha for the file
  const canvas = document.createElement('canvas')
  canvas.width = W / 2
  canvas.height = H / 2
  const image = new ImageData(W / 2, H / 2)
  for (let y = 0; y < H / 2; y++)
    for (let x = 0; x < W / 2; x++) {
      const p = [0, 0, 0, 0]
      for (const dy of [0, 1]) for (const dx of [0, 1]) for (let k = 0; k < 4; k++) p[k] += data[((H - 1 - (y * 2 + dy)) * W + x * 2 + dx) * 4 + k] / 4
      let a = Math.min(1, p[3])
      if (a < 0.002) continue
      const rgb = tone([p[0] / a, p[1] / a, p[2] / a])
      // a soft frame, so that no faint shadow ends in an edge
      const edge = Math.min(1, x / 14, (W / 2 - 1 - x) / 14, y / 14, (H / 2 - 1 - y) / 14)
      if (a < 0.7) a *= Math.max(0, edge)
      const i = (y * (W / 2) + x) * 4
      for (let k = 0; k < 3; k++) image.data[i + k] = Math.round(255 * srgb(Math.min(1, Math.max(0, rgb[k]))))
      image.data[i + 3] = Math.round(a * 255)
    }
  canvas.getContext('2d').putImageData(image, 0, 0)
  return canvas
}

// Why the browser encodes: no image library to install; quality steps down only as far as the limit needs
export function encode(canvas, limit) {
  let out = ''
  for (let quality = 0.94; quality > 0.3; quality -= 0.04) {
    out = canvas.toDataURL('image/webp', quality).split(',')[1]
    if ((out.length * 3) / 4 <= limit) break
  }
  return out
}
