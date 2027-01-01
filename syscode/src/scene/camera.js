// Why: a narrow lens circling a point on the floor, framed to whatever is drawn, at any size of drawing
import * as THREE from 'three'

// the lens angle; narrow keeps the parts from leaning
const FOV = 22
const rad = THREE.MathUtils.degToRad
// no closer than this, so the lens never enters a model
const NEAREST = 8
// the tilt stays between nearly flat and nearly straight down
const clampEl = (el) => Math.min(80, Math.max(12, el))

export function makeCamera(scene) {
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.5, 400)
  const view = { az: 45, el: 30, dist: 30, t: [0, 0] }
  // how far out the reader may go; it grows with the drawing
  let farthest = 120

  // Why fog and the far plane move along: both are measured from what is looked at, so nothing far away is clipped
  function place(turn = 0) {
    const az = rad(view.az + turn)
    const el = rad(view.el)
    const [x, z] = view.t
    const d = view.dist
    camera.position.set(x + d * Math.cos(el) * Math.sin(az), d * Math.sin(el), z + d * Math.cos(el) * Math.cos(az))
    camera.lookAt(x, 0.5, z)
    camera.near = Math.max(0.5, d / 100)
    camera.far = d * 4 + farthest
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    scene.fog.near = d * 1.2
    scene.fog.far = d * 3
  }

  function set(next) {
    Object.assign(view, next, { t: [...(next.t ?? view.t)] })
    view.dist = Math.min(farthest, Math.max(NEAREST, view.dist))
    view.el = clampEl(view.el)
    place()
  }

  // Why it measures the projected corners: any drawing then fits any panel shape
  // `right` is the width a floating card covers; `nearest` keeps a drawing of one or two parts from filling the panel
  // `air` is the room in px kept free, both sides together, across and down; names need more of it than parts do
  // `turns` are extra camera turns that must fit too, for a swaying view
  function fit(points, width, height, { right = 0, top = 0, foot = 0, nearest = NEAREST, air = [48, 48], turns = [0] } = {}) {
    const free = width - right
    // what lines over the drawing's top and foot leave of the height
    const tall = height - top - foot
    camera.aspect = width / height
    camera.updateProjectionMatrix()
    if (!points.length) return set({ t: [0, 0], dist: 30 })
    const xs = points.map((p) => p.x)
    const zs = points.map((p) => p.z)
    const span = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs))
    farthest = Math.max(120, span * 8)
    view.t = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...zs) + Math.max(...zs)) / 2]
    view.dist = Math.max(40, span * 3)
    const v = new THREE.Vector3()
    // a few rounds settle it, because moving the camera changes the projection a little
    for (let i = 0; i < 6; i++) {
      let x0 = Infinity
      let x1 = -Infinity
      let y0 = Infinity
      let y1 = -Infinity
      // one box over every turn asked for, so a swaying camera cuts nothing
      for (const turn of turns) {
        place(turn)
        for (const p of points) {
          v.copy(p).project(camera)
          const sx = ((v.x + 1) / 2) * width
          const sy = ((1 - v.y) / 2) * height
          x0 = Math.min(x0, sx)
          x1 = Math.max(x1, sx)
          y0 = Math.min(y0, sy)
          y1 = Math.max(y1, sy)
        }
      }
      const perPx = (2 * view.dist * Math.tan(rad(FOV / 2))) / height
      const ox = ((x0 + x1) / 2 - free / 2) * perPx
      const oy = (((y0 + y1) / 2 - top - tall / 2) * perPx) / Math.sin(rad(view.el))
      const a = rad(view.az)
      view.t = [view.t[0] + Math.cos(a) * ox + Math.sin(a) * oy, view.t[1] - Math.sin(a) * ox + Math.cos(a) * oy]
      // by default 24 px of air on each side of the drawing
      view.dist = Math.min(farthest, Math.max(nearest, view.dist * Math.max((x1 - x0) / Math.max(60, free - air[0]), (y1 - y0) / Math.max(60, tall - air[1]))))
    }
    place()
  }

  // Why: labels are hidden by how big a scene unit looks
  const pxPerUnit = (height) => height / (2 * view.dist * Math.tan(rad(FOV / 2)))
  const get = () => ({ ...view, t: [...view.t] })

  return { camera, place, fit, set, get, pxPerUnit }
}
