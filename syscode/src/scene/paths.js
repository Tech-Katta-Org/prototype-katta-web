// Why: arrows are calls with a direction: a flat ribbon with a cone at the receiving end, and dots for the requests
import * as THREE from 'three'

// renovate's sizes, raised after people said thin arrows were hard to see
const WIDTH = 0.12
const HEAD_RADIUS = 0.24
const HEAD_LENGTH = 0.55
// the head stops short of the middle of the part it points at
const HEAD_BACK = 0.85 + HEAD_LENGTH / 2

// Why a ribbon of real width: WebGL lines are one pixel wide
function ribbon(points) {
  const out = []
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i]
    const b = points[i + 1]
    const d = Math.hypot(b.x - a.x, b.z - a.z)
    if (d < 1e-6) continue
    const ux = (b.x - a.x) / d
    const uz = (b.z - a.z) / d
    const nx = (-uz * WIDTH) / 2
    const nz = (ux * WIDTH) / 2
    // ends reach half a width further, so the corner has no notch
    const x0 = a.x - (ux * WIDTH) / 2
    const z0 = a.z - (uz * WIDTH) / 2
    const x1 = b.x + (ux * WIDTH) / 2
    const z1 = b.z + (uz * WIDTH) / 2
    out.push(x0 + nx, a.y, z0 + nz, x1 + nx, a.y, z1 + nz, x1 - nx, a.y, z1 - nz, x0 + nx, a.y, z0 + nz, x1 - nx, a.y, z1 - nz, x0 - nx, a.y, z0 - nz)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(out, 3))
  return g
}

// Why an L route: along x, then along z, as renovate draws it
export function buildPath(T, kit, from, to) {
  const points = [new THREE.Vector3(from.x, 0.03, from.z), new THREE.Vector3(to.x, 0.03, from.z), new THREE.Vector3(to.x, 0.03, to.z)]
  const material = new THREE.MeshBasicMaterial({ color: T('s-path'), transparent: true, opacity: Number(T('s-path-op')), depthWrite: false, side: THREE.DoubleSide })
  const band = new THREE.Mesh(ribbon(points), material)
  const head = new THREE.Mesh(kit.geo('cone', () => new THREE.ConeGeometry(HEAD_RADIUS, HEAD_LENGTH, 16)), material)
  const along = Math.abs(to.z - from.z) > 1e-6 ? new THREE.Vector3(0, 0, Math.sign(to.z - from.z)) : new THREE.Vector3(Math.sign(to.x - from.x) || 1, 0, 0)
  head.position.set(to.x - along.x * HEAD_BACK, HEAD_RADIUS, to.z - along.z * HEAD_BACK)
  head.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), along)
  const curve = new THREE.CurvePath()
  curve.add(new THREE.LineCurve3(points[0], points[1]))
  curve.add(new THREE.LineCurve3(points[1], points[2]))
  const length = Math.max(0.5, curve.getLength())
  // Why: paths are rebuilt while editing, so their buffers must be freed
  const dispose = () => {
    band.geometry.dispose()
    material.dispose()
  }
  return { objects: [band, head], curve, dots: Math.min(8, Math.max(2, Math.round(length / 1.8))), dispose }
}
