// Why: one simple solid per kind, so a drawing reads at a glance; details are unlit so they show from any angle
import * as THREE from 'three'

const disc = (kit, key, top, bottom, height, sides) => kit.outlined(key, () => new THREE.CylinderGeometry(top, bottom, height, sides, 1))

// Each builder adds its pieces and returns the model's height, which labels and the camera need
const BUILDERS = {
  server({ kit, add, detail }) {
    add(kit.slab(1.4, 1.4, 1.05, 0.12), 0)
    // two lights on the front say "a machine"
    const led = kit.geo('led', () => new THREE.BoxGeometry(0.02, 0.07, 0.5))
    detail(led, 0.735, 0.3, 0)
    detail(led, 0.735, 0.68, 0)
    return 1.1
  },
  // stacked discs are the usual sign for a database; a second disc more when it has replicas
  discs({ kit, add, look }) {
    const layers = (look.layers ?? 1) + 1
    const piece = disc(kit, 'disc', 0.78, 0.78, 0.34, 48)
    for (let i = 0; i < layers; i++) add(piece, i * 0.42 + 0.17)
    return layers * 0.42
  },
  // flat square drawers, one over the other: looked up by key
  drawers({ kit, add, detail }) {
    const handle = kit.geo('handle', () => new THREE.BoxGeometry(0.03, 0.06, 0.4))
    for (const y of [0, 0.34, 0.68]) {
      add(kit.slab(1.25, 1.25, 0.26, 0.06), y)
      detail(handle, 0.66, y + 0.13, 0)
    }
    return 0.96
  },
  laptop({ kit, add, group }) {
    add(kit.slab(1.6, 1.1, 0.06, 0.08), 0)
    // the screen leans back like an open lid
    const lid = new THREE.Group()
    lid.position.set(0, 0.08, -0.55)
    lid.rotation.x = -0.22
    group.add(lid)
    add(kit.slab(1.6, 0.05, 1, 0.03), 0, lid)
    return 1.05
  },
  globe({ kit, add, group, materials }) {
    add(disc(kit, 'gbase', 0.42, 0.5, 0.12, 32), 0.06)
    add([kit.geo('sphere', () => new THREE.SphereGeometry(0.6, 32, 16)), null], 0.95)
    const wire = new THREE.LineSegments(kit.geo('wire', () => new THREE.WireframeGeometry(new THREE.SphereGeometry(0.61, 10, 6))), materials.edge)
    wire.position.y = 0.95
    group.add(wire)
    return 1.55
  },
  // a low hexagon that spreads requests
  hex({ kit, add }) {
    add(disc(kit, 'hex', 0.85, 0.85, 0.3, 6), 0.15)
    return 0.3
  },
  cache({ kit, add, detail }) {
    add(kit.slab(1.3, 1.3, 0.7, 0.14), 0)
    // a bolt says "fast"
    const bolt = kit.geo('bolt', () => {
      const s = new THREE.Shape([[0.06, 0.3], [-0.14, -0.02], [0, -0.02], [-0.08, -0.3], [0.16, 0.04], [0.02, 0.04]].map(([x, y]) => new THREE.Vector2(x, y)))
      return new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2).rotateY(Math.PI / 4)
    })
    detail(bolt, 0, 0.76, 0)
    return 0.76
  },
  worker({ kit, add, detail }) {
    add(disc(kit, 'oct', 0.62, 0.62, 0.72, 8), 0.36)
    detail(kit.geo('band', () => new THREE.CylinderGeometry(0.635, 0.635, 0.06, 8)), 0, 0.5, 0)
    return 0.8
  },
  // items waiting in a row
  queue({ kit, add }) {
    for (let i = 0; i < 4; i++) add(kit.slab(0.3, 1.1, 0.5, 0.08), 0).forEach((o) => (o.position.x = -0.66 + i * 0.44))
    return 0.55
  },
  // one log per partition, side by side
  logs({ kit, add, look }) {
    const n = look.partitions ?? 3
    const width = Math.min(0.56, 1.9 / n)
    for (let i = 0; i < n; i++) add(kit.slab(2.2, width * 0.8, 0.34, 0.06), 0).forEach((o) => (o.position.z = (i - (n - 1) / 2) * width))
    return 0.4
  },
  // wider at the top, like a pail
  bucket({ kit, add }) {
    add(disc(kit, 'pail', 0.75, 0.52, 0.85, 32), 0.43)
    add(disc(kit, 'rim', 0.82, 0.82, 0.08, 32), 0.9)
    return 0.94
  },
  // a thin upright wall that requests pass through
  gate({ kit, add }) {
    add(kit.slab(0.4, 1.6, 1.1, 0.08), 0)
    return 1.15
  },
  pillar({ kit, add }) {
    add(disc(kit, 'penta', 0.62, 0.62, 1, 5), 0.5)
    return 1
  },
  plates({ kit, add }) {
    for (const [size, y] of [[1.5, 0], [1.15, 0.3], [0.8, 0.6]]) add(kit.slab(size, size, 0.22, 0.05), y)
    return 0.85
  },
  prism({ kit, add }) {
    add(disc(kit, 'tri', 0.85, 0.85, 0.5, 3), 0.25)
    return 0.5
  },
  diamond({ kit, add }) {
    add(kit.outlined('octa', () => new THREE.OctahedronGeometry(0.7)), 0.7)
    return 1.4
  },
  console({ kit, add, detail }) {
    add(kit.slab(1.6, 1.1, 0.35, 0.1), 0)
    detail(kit.geo('screen', () => new THREE.BoxGeometry(1.1, 0.02, 0.6)), 0, 0.39, 0)
    return 0.45
  },
  gem({ kit, add }) {
    add(kit.outlined('ico', () => new THREE.IcosahedronGeometry(0.7)), 0.66)
    return 1.35
  },
}
export const SHAPES = Object.keys(BUILDERS)

// Why T: colours are read from the CSS tokens, so the parts follow the look
export function model(T, kit, look) {
  const group = new THREE.Group()
  const materials = {
    block: new THREE.MeshStandardMaterial({ color: T(`k-${look.colour}`), roughness: 0.6, metalness: 0 }),
    edge: new THREE.LineBasicMaterial({ color: T(`e-${look.colour}`), transparent: true, opacity: 0.7 }),
    led: new THREE.MeshBasicMaterial({ color: T(look.shape === 'logs' ? 'tick' : 'led'), toneMapped: false }),
  }
  const hits = []
  // Why: each solid gets its outline, so shapes stay readable on any floor; every solid is pickable
  const add = ([solid, outline], y, parent = group) => {
    const mesh = new THREE.Mesh(solid, materials.block)
    mesh.position.y = y
    mesh.castShadow = true
    mesh.receiveShadow = true
    parent.add(mesh)
    hits.push(mesh)
    if (!outline) return [mesh]
    const lines = new THREE.LineSegments(outline, materials.edge)
    lines.position.y = y
    parent.add(lines)
    return [mesh, lines]
  }
  const detail = (geometry, x, y, z) => {
    const mesh = new THREE.Mesh(geometry, materials.led)
    mesh.position.set(x, y, z)
    group.add(mesh)
  }
  const top = BUILDERS[look.shape]({ kit, add, detail, group, materials, look })

  // Why recolour and not rebuild: failed, warned and hovered come and go while a part stays; failed is plum, never red
  function paint(state, hover) {
    const tint = state === 'bad' ? T('s-fail') : state === 'warn' ? T('med') : null
    materials.block.color.set(tint ?? T(`k-${look.colour}`))
    materials.edge.color.set(tint ? T('white') : T(`e-${look.colour}`))
    materials.block.emissive.set(state === 'bad' ? T('s-fail-glow') : T('white'))
    materials.block.emissiveIntensity = state === 'bad' ? 0.45 : hover ? 0.18 : 0
  }
  // Why: materials are per part, so a removed part frees its own
  const dispose = () => Object.values(materials).forEach((m) => m.dispose())
  return { group, hits, top, paint, dispose }
}
