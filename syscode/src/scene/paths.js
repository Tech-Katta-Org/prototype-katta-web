// Why: arrows are calls with a direction: a flat ribbon with a cone at the receiving end, along an L route as renovate draws it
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

export function buildPath(T, kit, from, to) {
  return buildRoute(T, kit, [from, { x: to.x, z: from.z }, to])
}

// Why apart from buildPath: the landing page's passages have longer routes than one corner
export function buildRoute(T, kit, stops, back = HEAD_BACK) {
  const points = stops.map((p) => new THREE.Vector3(p.x, 0.03, p.z))
  const to = points.at(-1)
  const last = points.findLast((p) => p.distanceTo(to) > 1e-6) ?? points[0]
  const material = new THREE.MeshBasicMaterial({ color: T('s-path'), transparent: true, opacity: Number(T('s-path-op')), depthWrite: false, side: THREE.DoubleSide })
  const band = new THREE.Mesh(ribbon(points), material)
  const head = new THREE.Mesh(kit.geo('cone', () => new THREE.ConeGeometry(HEAD_RADIUS, HEAD_LENGTH, 16)), material)
  const along = new THREE.Vector3(to.x - last.x, 0, to.z - last.z).normalize()
  head.position.set(to.x - along.x * back, HEAD_RADIUS, to.z - along.z * back)
  head.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), along)
  const curve = new THREE.CurvePath()
  for (let i = 1; i < points.length; i++) curve.add(new THREE.LineCurve3(points[i - 1], points[i]))
  const length = Math.max(0.5, curve.getLength())
  // Why: paths are rebuilt while editing, so their buffers must be freed
  const dispose = () => {
    band.geometry.dispose()
    material.dispose()
  }
  return { objects: [band, head], curve, dots: Math.min(8, Math.max(2, Math.round(length / 1.8))), dispose }
}

// Why a set of its own: only the arrows whose ends moved are rebuilt while a part is dragged
export function makePaths(scene, kit) {
  const paths = new Map()
  let T = null

  const drop = (path) => {
    scene.remove(...path.objects)
    path.dispose()
  }
  function sync(edges, parts) {
    const seen = new Set()
    for (const { from, to } of edges) {
      const a = parts.get(from)
      const b = parts.get(to)
      if (!a || !b) continue
      const id = `${from}>${to}`
      const sig = `${a.x},${a.z},${b.x},${b.z}`
      seen.add(id)
      const old = paths.get(id)
      if (old?.sig === sig) continue
      if (old) drop(old)
      const path = { sig, ...buildPath(T, kit, a, b) }
      scene.add(...path.objects)
      paths.set(id, path)
    }
    for (const [id, path] of paths) {
      if (seen.has(id)) continue
      drop(path)
      paths.delete(id)
    }
  }
  const clear = () => {
    paths.forEach(drop)
    paths.clear()
  }
  const relook = (tokens) => {
    clear()
    T = tokens
  }
  // Why after every sync: a rebuilt arrow has a new material
  const paint = (chosen) => {
    for (const [id, path] of paths) {
      const material = path.objects[0].material
      material.color.set(T(id === chosen ? 's-sel' : 's-path'))
      material.opacity = id === chosen ? 1 : Number(T('s-path-op'))
    }
  }
  return { all: paths, sync, paint, relook, clear }
}
