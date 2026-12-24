// Why this file: while connecting, one extra arrow shows where the new call would go
import { buildPath } from './paths.js'

export function makePreview({ scene, kit, parts, scale }) {
  let ghost = null
  // `to` is a part id or a floor point in document units; no arguments takes the arrow away
  return (T, from, to) => {
    if (ghost) {
      scene.remove(...ghost.objects)
      ghost.dispose()
      ghost = null
    }
    const a = parts.get(from)
    const b = typeof to === 'string' ? parts.get(to) : to && { x: to[0] * scale, z: to[1] * scale }
    if (a && b) {
      ghost = buildPath(T, kit, a, b)
      scene.add(...ghost.objects)
    }
  }
}
