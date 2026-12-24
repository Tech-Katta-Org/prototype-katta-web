// Why a kit: shapes are shared inside one scene and freed with it, so closing a view leaves nothing on the GPU
import * as THREE from 'three'

// Why: the soft rounded block is the site's look, so every box-shaped model comes from this one builder
function roundedSlab(w, d, h, r) {
  const s = new THREE.Shape()
  const x = -w / 2
  const y = -d / 2
  s.moveTo(x + r, y)
  s.lineTo(x + w - r, y)
  s.quadraticCurveTo(x + w, y, x + w, y + r)
  s.lineTo(x + w, y + d - r)
  s.quadraticCurveTo(x + w, y + d, x + w - r, y + d)
  s.lineTo(x + r, y + d)
  s.quadraticCurveTo(x, y + d, x, y + d - r)
  s.lineTo(x, y + r)
  s.quadraticCurveTo(x, y, x + r, y)
  const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.025, bevelSegments: 2, curveSegments: 6 })
  g.rotateX(-Math.PI / 2)
  return g
}

export function makeKit() {
  const made = new Map()
  // Why: the same shape is asked for many times and must exist once
  const geo = (key, make) => made.get(key) ?? made.set(key, make()).get(key)
  // Why the pair: every solid has an outline of its own shape
  const outlined = (key, make) => {
    const solid = geo(key, make)
    return [solid, geo(`${key}-edge`, () => new THREE.EdgesGeometry(solid, 30))]
  }
  const slab = (w, d, h, r) => outlined(`slab ${w} ${d} ${h} ${r}`, () => roundedSlab(w, d, h, r))
  const dispose = () => {
    for (const g of made.values()) g.dispose()
    made.clear()
  }
  return { geo, outlined, slab, dispose }
}
