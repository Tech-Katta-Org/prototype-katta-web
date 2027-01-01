// Why this file: the screen and the drawing are converted here, so pages never handle three's coordinates
import * as THREE from 'three'

// Why shared with labels.js: a name hangs this far above its part, and the room between them must pick the part too
export const LABEL_LIFT = 0.25

export function makePointing({ canvas, camera, parts, scale }) {
  const caster = new THREE.Raycaster()
  const floor = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0)
  const hit = new THREE.Vector3()

  const aim = (clientX, clientY) => {
    const r = canvas.getBoundingClientRect()
    caster.setFromCamera(new THREE.Vector2(((clientX - r.left) / r.width) * 2 - 1, 1 - ((clientY - r.top) / r.height) * 2), camera.camera)
  }
  // Why a box round the whole model: a shelf, a rack or a laptop is full of gaps, and a click in one went to the floor without a word
  const box = new THREE.Box3()
  const boxOf = ({ x, z, model }) => {
    box.makeEmpty()
    for (const { geometry } of model.hits) {
      if (!geometry.boundingBox) geometry.computeBoundingBox()
      box.union(geometry.boundingBox)
    }
    box.min.x += x
    box.max.x += x
    box.min.z += z
    box.max.z += z
    box.max.y = model.top + LABEL_LIFT
    return box
  }
  // the id of the part under the pointer, or null
  function pickAt(clientX, clientY) {
    aim(clientX, clientY)
    // Why the drawn pieces first: through a gap of the part in front, the one seen behind it is the one meant
    const meshes = [...parts.all.values()].flatMap((part) => part.model.hits)
    const drawn = caster.intersectObjects(meshes, false)[0]
    if (drawn) return drawn.object.userData.part
    let found = null
    let nearest = Infinity
    for (const part of parts.all.values()) {
      const far = caster.ray.intersectBox(boxOf(part), hit) ? hit.distanceToSquared(caster.ray.origin) : Infinity
      if (far < nearest) [found, nearest] = [part.id, far]
    }
    return found
  }
  // the floor point under the pointer in document units, or null above the horizon
  function groundAt(clientX, clientY) {
    aim(clientX, clientY)
    return caster.ray.intersectPlane(floor, hit) ? [hit.x / scale, hit.z / scale] : null
  }
  // where a part's middle is on screen
  function screenOf(id) {
    const part = parts.all.get(id)
    if (!part) return null
    const r = canvas.getBoundingClientRect()
    const v = new THREE.Vector3(part.x, part.model.top / 2, part.z).project(camera.camera)
    return { x: r.left + ((v.x + 1) / 2) * r.width, y: r.top + ((1 - v.y) / 2) * r.height }
  }
  return { pickAt, groundAt, screenOf }
}
