// Why: a narrow lens circling a point on the floor, framed to whatever is drawn
import * as THREE from 'three'

// the lens angle; narrow keeps the parts from leaning
const FOV = 22
const rad = THREE.MathUtils.degToRad

export function makeCamera(scene, sun) {
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.5, 400)
  const view = { az: 45, el: 30, dist: 30, target: [0, 0] }

  // Why fog and sun move along: both are measured from what is looked at
  function place(turn = 0) {
    const az = rad(view.az + turn)
    const el = rad(view.el)
    const [x, z] = view.target
    const d = view.dist
    camera.position.set(x + d * Math.cos(el) * Math.sin(az), d * Math.sin(el), z + d * Math.cos(el) * Math.cos(az))
    camera.lookAt(x, 0.5, z)
    camera.updateMatrixWorld()
    scene.fog.near = d * 0.9
    scene.fog.far = d * 2.2
    sun.target.position.set(x, 0, z)
    sun.position.set(x - 7, 16, z + 9)
  }

  // Why it measures the projected corners: any drawing then fits any panel shape
  function fit(boxes, width, height) {
    camera.aspect = width / height
    camera.updateProjectionMatrix()
    if (!boxes.length) return
    const points = boxes.flatMap(({ x, z, top }) => [-0.95, 0.95].flatMap((dx) => [-0.95, 0.95].flatMap((dz) => [0, top].map((y) => new THREE.Vector3(x + dx, y, z + dz)))))
    const xs = boxes.map((b) => b.x)
    const zs = boxes.map((b) => b.z)
    view.target = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...zs) + Math.max(...zs)) / 2]
    view.dist = 40
    const v = new THREE.Vector3()
    // a few rounds settle it, because moving the camera changes the projection a little
    for (let i = 0; i < 6; i++) {
      place()
      let x0 = Infinity
      let x1 = -Infinity
      let y0 = Infinity
      let y1 = -Infinity
      for (const p of points) {
        v.copy(p).project(camera)
        const sx = ((v.x + 1) / 2) * width
        const sy = ((1 - v.y) / 2) * height
        x0 = Math.min(x0, sx)
        x1 = Math.max(x1, sx)
        y0 = Math.min(y0, sy)
        y1 = Math.max(y1, sy)
      }
      const perPx = (2 * view.dist * Math.tan(rad(FOV / 2))) / height
      const ox = ((x0 + x1) / 2 - width / 2) * perPx
      const oy = (((y0 + y1) / 2 - height / 2) * perPx) / Math.sin(rad(view.el))
      const a = rad(view.az)
      view.target = [view.target[0] + Math.cos(a) * ox + Math.sin(a) * oy, view.target[1] - Math.sin(a) * ox + Math.cos(a) * oy]
      // 24 px of air around the drawing
      view.dist *= Math.max((x1 - x0) / Math.max(60, width - 48), (y1 - y0) / Math.max(60, height - 48))
      view.dist = Math.min(120, Math.max(10, view.dist))
    }
    place()
  }

  return { camera, place, fit }
}
