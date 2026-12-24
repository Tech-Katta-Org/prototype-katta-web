// Why apart: how a view is framed and moved between is geometry, not drawing
import * as THREE from 'three'

const rad = THREE.MathUtils.degToRad
const AZIMUTH = rad(14)
const ELEVATION = rad(42)
// half of the 22 degree field of view
const TAN = Math.tan(rad(11))

export function makeCamera() {
  const camera = new THREE.PerspectiveCamera(22, 1, 1, 900)
  const v = new THREE.Vector3()
  const ray = new THREE.Raycaster()
  const floor = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0)
  const size = { W: 1, H: 1 }
  const resize = (W, H) => {
    Object.assign(size, { W, H })
    camera.aspect = W / H
  }
  // Why: a view is a floor point, a distance, and where on screen that point lands
  function aim({ x, z, d, ox, oy }) {
    camera.position.set(x + d * Math.cos(ELEVATION) * Math.sin(AZIMUTH), d * Math.sin(ELEVATION), z + d * Math.cos(ELEVATION) * Math.cos(AZIMUTH))
    camera.lookAt(x, 0.4, z)
    camera.setViewOffset(size.W, size.H, ox * size.W, oy * size.H, size.W, size.H)
    camera.updateMatrixWorld()
  }
  // Why: fits parts into a rectangle of the window, so each side of the page holds at any size
  function frame(parts, [x0, y0, x1, y1]) {
    const R = [Math.cos(AZIMUTH), -Math.sin(AZIMUTH)]
    const D = [Math.sin(AZIMUTH), Math.cos(AZIMUTH)]
    const us = []
    const ws = []
    for (const p of parts) for (const x of [-0.85, 0.85]) for (const z of [-0.75, 0.75]) for (const y of [0, 1.2]) {
      const px = p.x + x * p.size
      const pz = p.z + z * p.size
      us.push(px * R[0] + pz * R[1])
      ws.push((px * D[0] + pz * D[1]) * Math.sin(ELEVATION) - y * p.size * Math.cos(ELEVATION))
    }
    const [l, r, t, b] = [Math.min(...us), Math.max(...us), Math.min(...ws), Math.max(...ws)]
    const perUnit = Math.min(((x1 - x0) * size.W) / (r - l), ((y1 - y0) * size.H) / (b - t))
    const u = (l + r) / 2
    const w = (t + b) / 2 / Math.sin(ELEVATION)
    return { x: R[0] * u + D[0] * w, z: R[1] * u + D[1] * w, d: size.H / (2 * TAN * perUnit), ox: 0.5 - (x0 + x1) / 2, oy: 0.5 - (y0 + y1) / 2 }
  }
  // Why the distance by ratio: moving in then feels even from far to near
  const mix = (a, b, t) => {
    const at = (key) => a[key] + (b[key] - a[key]) * t
    return { x: at('x'), z: at('z'), ox: at('ox'), oy: at('oy'), d: a.d * (b.d / a.d) ** t }
  }
  // Why: a screen point as a floor point, so arrows end exactly at words at any window size
  function onFloor(px, py) {
    ray.setFromCamera({ x: (px / size.W) * 2 - 1, y: 1 - (py / size.H) * 2 }, camera)
    ray.ray.intersectPlane(floor, v)
    return [v.x, v.z]
  }
  const screenOf = (x, y, z) => {
    v.set(x, y, z).project(camera)
    return [((v.x + 1) / 2) * size.W, ((1 - v.y) / 2) * size.H]
  }
  return { camera, size, resize, aim, frame, mix, onFloor, screenOf }
}
