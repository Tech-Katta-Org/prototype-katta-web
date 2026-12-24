// Why: zones, regions and other groups are boxes drawn on the floor under the parts, nested ones on top of their parents
import * as THREE from 'three'

export function makeZones(scene) {
  const zones = new Map()
  let T = null

  function drop(zone) {
    scene.remove(...zone.objects)
    zone.objects.forEach((o) => {
      o.geometry.dispose()
      o.material.dispose()
    })
  }

  // Why a fill and an edge: the fill shows what is inside, the edge where it ends
  function build(g, depth, scale) {
    const plane = new THREE.PlaneGeometry(g.size[0] * scale, g.size[1] * scale).rotateX(-Math.PI / 2)
    const fill = new THREE.Mesh(plane, new THREE.MeshBasicMaterial({ color: T('s-path'), transparent: true, opacity: 0.045, depthWrite: false }))
    const edge = new THREE.LineSegments(new THREE.EdgesGeometry(plane), new THREE.LineBasicMaterial({ color: T('s-path'), transparent: true, opacity: g.kind === 'zone' ? 0.65 : 0.35 }))
    const objects = [fill, edge]
    // deeper boxes sit a hair higher, so their fill is not lost in the parent's
    objects.forEach((o) => o.position.set(g.pos[0] * scale, 0.006 + depth * 0.001, g.pos[2] * scale))
    scene.add(...objects)
    return objects
  }

  function sync(groups, scale) {
    const byId = new Map(groups.map((g) => [g.id, g]))
    const seen = new Set()
    for (const g of groups) {
      seen.add(g.id)
      let depth = 0
      for (let up = g.parent; up && depth < 8; up = byId.get(up)?.parent) depth += 1
      const sig = `${g.kind} ${g.pos} ${g.size} ${depth}`
      const old = zones.get(g.id)
      const zone = old?.sig === sig ? old : { sig, objects: build(g, depth, scale) }
      if (old && old !== zone) drop(old)
      zone.name = g.label || g.kind[0].toUpperCase() + g.kind.slice(1)
      // the name sits at the box's near left corner
      zone.corner = [(g.pos[0] - g.size[0] / 2) * scale, (g.pos[2] + g.size[1] / 2) * scale]
      zone.box = { x: g.pos[0] * scale, z: g.pos[2] * scale, w: g.size[0] * scale, d: g.size[1] * scale }
      zones.set(g.id, zone)
    }
    for (const [id, zone] of zones) {
      if (seen.has(id)) continue
      drop(zone)
      zones.delete(id)
    }
  }

  const clear = () => {
    zones.forEach(drop)
    zones.clear()
  }
  const relook = (tokens) => {
    clear()
    T = tokens
  }
  return { all: zones, sync, relook, clear }
}
