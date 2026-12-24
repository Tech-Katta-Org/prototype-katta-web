// Why: a shadow catcher and a faint grid make the parts stand on something
import * as THREE from 'three'

export function makeFloor(scene) {
  const plane = new THREE.PlaneGeometry(400, 400)
  const shadow = new THREE.ShadowMaterial()
  const ground = new THREE.Mesh(plane, shadow)
  ground.rotation.x = -Math.PI / 2
  ground.receiveShadow = true
  // cut into short pieces, because a line that runs behind the camera can be dropped whole
  const points = []
  for (let k = -60; k <= 60; k++) for (let t = -60; t < 60; t += 2) points.push(k, 0, t, k, 0, t + 2, t, 0, k, t + 2, 0, k)
  const lines = new THREE.BufferGeometry()
  lines.setAttribute('position', new THREE.Float32BufferAttribute(points, 3))
  const ink = new THREE.LineBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false })
  const grid = new THREE.LineSegments(lines, ink)
  grid.position.y = 0.004
  scene.add(ground, grid)

  // Why: the look's tokens decide shadow and grid strength
  const paint = (T) => {
    shadow.opacity = Number(T('s-shadow'))
    ink.color.set(T('s-grid'))
    ink.opacity = Number(T('s-grid-op'))
  }
  const dispose = () => {
    plane.dispose()
    shadow.dispose()
    lines.dispose()
    ink.dispose()
  }
  return { paint, dispose }
}
