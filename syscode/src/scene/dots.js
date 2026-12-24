// Why: dots travel from caller to called, which shows the direction of the requests
import * as THREE from 'three'

// the most a drawing can need: 400 arrows of 8 dots each; one instanced mesh keeps them a single draw call
const MAX_DOTS = 3200
// one trip along an arrow
const TRIP_MS = 4000

export function makeDots(scene, kit) {
  const material = new THREE.MeshBasicMaterial({ toneMapped: false })
  const mesh = new THREE.InstancedMesh(kit.geo('dot', () => new THREE.BoxGeometry(0.11, 0.11, 0.11)), material, MAX_DOTS)
  mesh.count = 0
  mesh.frustumCulled = false
  scene.add(mesh)
  const matrix = new THREE.Matrix4()
  const point = new THREE.Vector3()

  function move(paths, time) {
    let n = 0
    for (const path of paths.values()) {
      // trip and scale are for the landing page: faster or slower, smaller or bigger dots
      const { trip = TRIP_MS, scale = 1 } = path
      for (let i = 0; i < path.dots && n < MAX_DOTS; i++) {
        path.curve.getPointAt((time / trip + i / path.dots) % 1, point)
        mesh.setMatrixAt(n++, matrix.makeScale(scale, scale, scale).setPosition(point.x, 0.12, point.z))
      }
    }
    mesh.count = n
    mesh.instanceMatrix.needsUpdate = true
  }
  const dispose = () => {
    mesh.dispose()
    material.dispose()
  }
  return { move, material, dispose }
}
