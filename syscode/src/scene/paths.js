// Why: arrows are calls with a direction: a flat ribbon with a low bevelled triangle at the receiving end, along an L route as renovate draws it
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

// Why flat on the floor: a standing cone looked like a toy. No underside, so nothing shows through; the slopes are shaded to read as a bevel
function arrowHead() {
  const [r, half, h, inset] = [HEAD_RADIUS, HEAD_LENGTH / 2, 0.07, 0.05]
  // the tip points along +z
  const foot = [[0, half], [r, -half], [-r, -half]]
  const crown = [[0, half - inset * 2], [r - inset * 1.6, -half + inset], [-r + inset * 1.6, -half + inset]]
  const position = []
  const colour = []
  const tri = (corners, shade) => corners.forEach(([[x, z], y]) => (position.push(x, y, z), colour.push(shade, shade, shade)))
  tri([[crown[0], h], [crown[2], h], [crown[1], h]], 1)
  for (const [i, shade] of [[0, 0.78], [1, 0.55], [2, 0.66]]) {
    const k = (i + 1) % 3
    tri([[foot[i], 0], [crown[i], h], [crown[k], h]], shade)
    tri([[foot[i], 0], [crown[k], h], [foot[k], 0]], shade)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3))
  g.setAttribute('color', new THREE.Float32BufferAttribute(colour, 3))
  return g
}

export function buildPath(T, kit, from, to) {
  const points = [new THREE.Vector3(from.x, 0.03, from.z), new THREE.Vector3(to.x, 0.03, from.z), new THREE.Vector3(to.x, 0.03, to.z)]
  const material = new THREE.MeshBasicMaterial({ color: T('s-path'), transparent: true, opacity: Number(T('s-path-op')), depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true })
  const band = new THREE.Mesh(ribbon(points), material)
  // Why `forceSinglePass` on both: three draws a see-through two-sided mesh twice, which doubled the arrows' draw calls for flat pieces that never overlap themselves
  // Why its own material: only the head has shades of its own
  const tip = new THREE.MeshBasicMaterial({ color: T('s-path'), vertexColors: true, side: THREE.DoubleSide, transparent: true, opacity: Math.min(1, material.opacity + 0.15), depthWrite: false, forceSinglePass: true })
  const head = new THREE.Mesh(kit.geo('head', arrowHead), tip)
  const along = Math.abs(to.z - from.z) > 1e-6 ? new THREE.Vector3(0, 0, Math.sign(to.z - from.z)) : new THREE.Vector3(Math.sign(to.x - from.x) || 1, 0, 0)
  head.position.set(to.x - along.x * HEAD_BACK, 0.02, to.z - along.z * HEAD_BACK)
  head.rotation.y = Math.atan2(along.x, along.z)
  const curve = new THREE.CurvePath()
  curve.add(new THREE.LineCurve3(points[0], points[1]))
  curve.add(new THREE.LineCurve3(points[1], points[2]))
  const length = Math.max(0.5, curve.getLength())
  // Why: paths are rebuilt while editing, so their buffers must be freed
  const dispose = () => {
    band.geometry.dispose()
    material.dispose()
    tip.dispose()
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
      const [material, tip] = path.objects.map((o) => o.material)
      material.color.set(T(id === chosen ? 's-sel' : 's-path'))
      tip.color.copy(material.color)
      // the head a little stronger than its line, as it says which way the call goes
      material.opacity = id === chosen ? 1 : Number(T('s-path-op'))
      tip.opacity = Math.min(1, material.opacity + 0.15)
    }
  }
  return { all: paths, sync, paint, relook, clear }
}
