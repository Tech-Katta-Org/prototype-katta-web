// Why this file: the camera, the shadows and the floor all need to know how far the drawing reaches
import * as THREE from 'three'

// every corner the camera must see: each part's box and each group's floor
export const corners = (parts, zones) => [
  ...[...parts.values()].flatMap(({ x, z, model }) => [-0.95, 0.95].flatMap((dx) => [-0.95, 0.95].flatMap((dz) => [0, model.top].map((y) => new THREE.Vector3(x + dx, y, z + dz))))),
  ...[...zones.values()].flatMap(({ box }) => [-0.5, 0.5].flatMap((i) => [-0.5, 0.5].map((j) => new THREE.Vector3(box.x + i * box.w, 0, box.z + j * box.d)))),
]

// the middle and the longer side of the floor they cover
export function extent(points) {
  if (!points.length) return { x: 0, z: 0, span: 0 }
  const box = new THREE.Box3().setFromPoints(points)
  return { x: (box.min.x + box.max.x) / 2, z: (box.min.z + box.max.z) / 2, span: Math.max(box.max.x - box.min.x, box.max.z - box.min.z) }
}
