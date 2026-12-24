// Why this file: the models in the scene are kept in step with the drawing, rebuilding only a part whose look changed
import * as THREE from 'three'
import { model } from './models.js'

export function makeParts(scene, kit) {
  const parts = new Map()
  let T = null

  // Why: flat rings on the floor mark selection, pointing and failure without hiding the model's colour
  function ring(part, key, inner, outer) {
    const mesh = new THREE.Mesh(
      kit.geo(key, () => new THREE.RingGeometry(inner, outer, 48)),
      new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide }),
    )
    mesh.rotation.x = -Math.PI / 2
    mesh.position.y = 0.014
    mesh.visible = false
    part.model.group.add(mesh)
    return mesh
  }

  function drop(part) {
    scene.remove(part.model.group)
    part.model.dispose()
    part.rings.forEach((r) => r.material.dispose())
  }

  // answers true when something that casts a shadow changed
  function sync(nodes, describe, scale) {
    let changed = false
    const seen = new Set()
    for (const node of nodes) {
      seen.add(node.id)
      const look = describe(node)
      const shape = `${look.shape} ${look.colour} ${look.layers} ${look.partitions}`
      let part = parts.get(node.id)
      if (!part || part.shape !== shape) {
        if (part) drop(part)
        part = { id: node.id, shape, model: model(T, kit, look) }
        part.rings = [ring(part, 'sel', 1.12, 1.3), ring(part, 'alert', 1.34, 1.42)]
        part.model.hits.forEach((mesh) => (mesh.userData.part = node.id))
        scene.add(part.model.group)
        parts.set(node.id, part)
        changed = true
      }
      part.look = look
      const x = node.pos[0] * scale
      const z = node.pos[2] * scale
      if (x !== part.x || z !== part.z || !part.placed) {
        part.x = x
        part.z = z
        part.placed = true
        part.model.group.position.set(x, 0, z)
        changed = true
      }
    }
    for (const [id, part] of parts) {
      if (seen.has(id)) continue
      drop(part)
      parts.delete(id)
      changed = true
    }
    return changed
  }

  // Why view state and not document: it must survive every edit and never be saved
  function paint({ selected, hovered, states }) {
    for (const part of parts.values()) {
      const state = states[part.id]
      const [sel, alert] = part.rings
      part.model.paint(state, hovered === part.id)
      sel.visible = selected === part.id || hovered === part.id
      // Why ink and not the red of --s-sel: a red ring round a black and red part reads as part of it, or as a failure
      sel.material.color.set(T('focus'))
      sel.material.opacity = selected === part.id ? 0.95 : 0.4
      alert.visible = Boolean(state)
      alert.material.color.set(T(state === 'warn' ? 'med' : 's-ring'))
    }
  }

  function clear() {
    parts.forEach(drop)
    parts.clear()
  }
  // Why clear on a new look: every material holds the old colours
  const relook = (tokens) => {
    clear()
    T = tokens
  }
  return { all: parts, sync, paint, relook, clear }
}
