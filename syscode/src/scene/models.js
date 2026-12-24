// Why: the parts look like renovate's; only the three the strip shows are here, and more kinds are added to BUILDERS
import * as THREE from 'three'

// the product's part names mapped to the model names, which are also the colour tokens in theme.css
export const MODEL = { client: 'laptop', server: 'server', sql: 'db' }

// Each builder adds its pieces and returns the height of the model, which the camera needs to frame it
const BUILDERS = {
  server({ kit, add, detail }) {
    add(kit.slab(1.4, 1.4, 1.05, 0.12), 0)
    // two lights on the front say "a machine"
    const led = kit.geo('led', () => new THREE.BoxGeometry(0.02, 0.07, 0.5))
    detail(led, 0.735, 0.3, 0)
    detail(led, 0.735, 0.68, 0)
    return 1.1
  },
  db({ kit, add }) {
    // stacked discs are the usual sign for a database
    const disc = kit.outlined('disc', () => new THREE.CylinderGeometry(0.78, 0.78, 0.34, 48, 1))
    for (let i = 0; i < 3; i++) add(disc, i * 0.42 + 0.17)
    return 3 * 0.42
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
}

// Why T: colours are read from the CSS tokens, so the parts follow the look
export function model(T, kit, kind) {
  const name = MODEL[kind]
  const group = new THREE.Group()
  const block = new THREE.MeshStandardMaterial({ color: T(`k-${name}`), roughness: 0.6, metalness: 0 })
  const edge = new THREE.LineBasicMaterial({ color: T(`e-${name}`), transparent: true, opacity: 0.7 })
  const led = new THREE.MeshBasicMaterial({ color: T('led'), toneMapped: false })
  // Why: each solid gets its outline, so shapes stay readable on any floor
  const add = ([solid, outline], y, parent = group) => {
    const mesh = new THREE.Mesh(solid, block)
    mesh.position.y = y
    mesh.castShadow = true
    mesh.receiveShadow = true
    const lines = new THREE.LineSegments(outline, edge)
    lines.position.y = y
    parent.add(mesh, lines)
  }
  // Why unlit: small details must read at any angle
  const detail = (geometry, x, y, z) => {
    const mesh = new THREE.Mesh(geometry, led)
    mesh.position.set(x, y, z)
    group.add(mesh)
  }
  const top = BUILDERS[name]({ kit, add, detail, group })
  // Why: materials are per part, so a removed part frees its own
  const dispose = () => {
    block.dispose()
    edge.dispose()
    led.dispose()
  }
  return { group, top, dispose }
}
