// Why this file: one still of the site's own 3D parts, built from the very pieces of the live scene, so a contest's picture cannot drift from the Problems page's strip. Dev only.
// Why not createScene itself: it centres its drawing, and a card needs it up and to the right of the title box
import * as THREE from 'three'
import { makeCamera } from '../src/scene/camera.js'
import { plain } from '../src/scene/describe.js'
import { corners, extent } from '../src/scene/extent.js'
import { makeFloor } from '../src/scene/floor.js'
import { makeKit } from '../src/scene/kit.js'
import { makeParts } from '../src/scene/parts.js'
import { makePaths } from '../src/scene/paths.js'
import { makeStage } from '../src/scene/stage.js'
import '../src/theme.css'
import { DESIGNS } from './contest-designs.js'

// Why these sizes: the card's picture in CSS pixels; the file has twice as many and is rendered at twice that again, for clean edges
const WIDTH = 532
const HEIGHT = 280
const SHARP = 4
// Why these edges: the drawing fills what the title box (bottom left) and the time chip (top right) leave free
const FIT = { x: 30, y: 46, w: 484, h: 200 }
// Why these rectangles: the card's two overlays with a little air, so a part under one of them is reported
const COVERED = [
  { x0: 0, x1: 278, y0: 200, y1: HEIGHT },
  { x0: 380, x1: WIDTH, y0: 0, y1: 46 },
]
// Why the same as neutral.js: at less, a part covers the arrow of its neighbour
const STEP = 5.8
const SCALE = 0.6
// Why this share of the way from the middle to the edge: the floor lines end there, softly and in an oval, so no rectangle shows
const FADE = 0.35

const doc = ({ parts, calls }) => ({
  nodes: Object.entries(parts).map(([id, [component, col, row]]) => ({ id, component, pos: [(STEP * (col + row)) / 2, 0, (-STEP * (col - row)) / 2] })),
  edges: calls.split(' ').map((call) => {
    const [from, to] = call.split('>')
    return { from, to }
  }),
})

export function render(index, look) {
  document.documentElement.dataset.look = look
  // Why the class: theme.css gives the strip its own part and floor tones under .today; the floor takes the card's panel colour
  const host = document.body.appendChild(document.createElement('div'))
  host.className = 'today'
  host.style.setProperty('--s-floor', 'var(--panel)')
  const css = getComputedStyle(host)
  const T = (name) => css.getPropertyValue(`--${name}`).trim()

  const canvas = document.createElement('canvas')
  const stage = makeStage(canvas, { pixelRatio: SHARP, shadowSize: 2048 })
  if (!stage) throw new Error('no WebGL in this browser')
  const { renderer, scene } = stage
  renderer.setSize(WIDTH, HEIGHT, false)
  const kit = makeKit()
  const floor = makeFloor(scene)
  // Why as in view.js: the camera moves the fog with itself, and distant floor lines melt into the panel
  scene.fog = new THREE.Fog(T('s-floor'), 30, 90)
  const camera = makeCamera(scene)
  const parts = makeParts(scene, kit)
  const paths = makePaths(scene, kit)
  stage.light(T)
  floor.paint(T)
  parts.relook(T)
  paths.relook(T)
  const drawing = doc(DESIGNS[index])
  parts.sync(drawing.nodes, plain(drawing), SCALE)
  paths.sync(drawing.edges, parts.all)
  parts.paint({ states: {} })
  paths.paint(null)

  const points = corners(parts.all, new Map())
  const { x, z, span } = extent(points)
  stage.shadows(x, z, span)
  floor.cover(x, z, span)
  camera.fit(points, FIT.w, FIT.h, { air: [0, 0] })
  // Why a view offset: the camera is fitted to the free rectangle, then sees the whole picture around it
  camera.camera.setViewOffset(FIT.w, FIT.h, -FIT.x, -FIT.y, WIDTH, HEIGHT)
  camera.camera.updateProjectionMatrix()
  renderer.shadowMap.needsUpdate = true
  renderer.render(scene, camera.camera)

  // Why measured: a new design that slips under an overlay is reported instead of found by eye
  const covered = [...parts.all.values()].filter((part) =>
    corners(new Map([[part.id, part]]), new Map()).some((p) => {
      p.project(camera.camera)
      const sx = ((p.x + 1) / 2) * WIDTH
      const sy = ((1 - p.y) / 2) * HEIGHT
      return sx < 0 || sx > WIDTH || sy < 0 || sy > HEIGHT || COVERED.some((r) => sx > r.x0 && sx < r.x1 && sy > r.y0 && sy < r.y1)
    }),
  )

  // read in the same task as the render, before the browser clears the drawing buffer
  const out = document.createElement('canvas')
  out.width = WIDTH * 2
  out.height = HEIGHT * 2
  const context = out.getContext('2d', { willReadFrequently: true })
  context.imageSmoothingQuality = 'high'
  context.drawImage(canvas, 0, 0, out.width, out.height)
  // Why painted onto the panel colour: a see-through picture with all these fine lines is three times the size limit
  const image = context.getImageData(0, 0, out.width, out.height)
  // Why see-through away from the drawing: lossy webp shifts a flat colour by a step, which showed as a rectangle; there the card's own panel is seen
  const shown = new Uint8ClampedArray(out.width * out.height)
  for (let py = 0; py < out.height; py++)
    for (let px = 0; px < out.width; px++) {
      const i = py * out.width + px
      const away = Math.hypot((px * 2) / out.width - 1, (py * 2) / out.height - 1)
      const oval = Math.max(0, Math.min(1, (1 - away) / FADE))
      const alpha = image.data[i * 4 + 3]
      // Why only the faint pixels: floor lines and shadows fade, parts stay whole
      if (alpha < 128) image.data[i * 4 + 3] = alpha * oval
      // Why in coarse steps: the see-through channel is stored exactly, and a fine ramp alone would break the size limit; nobody sees steps in a near-equal colour
      shown[i] = alpha < 128 ? Math.round(oval * 8) * 32 : 255
    }
  context.putImageData(image, 0, 0)
  context.globalCompositeOperation = 'destination-over'
  context.fillStyle = T('panel')
  context.fillRect(0, 0, out.width, out.height)
  const framed = context.getImageData(0, 0, out.width, out.height)
  shown.forEach((alpha, i) => (framed.data[i * 4 + 3] = alpha))
  context.putImageData(framed, 0, 0)

  parts.clear()
  paths.clear()
  floor.dispose()
  kit.dispose()
  stage.dispose()
  host.remove()
  return { canvas: out, covered: covered.map((part) => part.id) }
}
