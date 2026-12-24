// Why a test helper only: designs have no positions or zone boxes, and the site never needs to load one
import { SIZE_PROPS } from '../../frontend/src/judge2/hld/design.js'

export function toDoc(design, catalog) {
  const zones = [...new Set(design.parts.map((p) => p.zone).filter(Boolean))].sort()
  const groups = zones.map((zone, i) => ({ id: `g${i + 1}`, kind: 'zone', label: zone, pos: [0, 0, i * 20], size: [60, 16] }))
  const nodes = design.parts.map((part, i) => {
    const node = { id: part.id, component: part.kind, pos: [(i % 6) * 8, 0, Math.floor(i / 6) * 5] }
    if (part.caller) node.app = part.caller
    if (part.name) node.label = part.name
    if (part.zone) node.parent = groups[zones.indexOf(part.zone)].id
    if (part.serves) node.serves = part.serves
    for (const [size, value] of Object.entries(part.sizes ?? {})) {
      const prop = Object.entries(SIZE_PROPS[catalog.blockOf(part.kind)] ?? {}).find(([, s]) => s === size)?.[0]
      if (!prop) throw new Error(`${part.kind}.${size} has no canvas setting`)
      ;(node.props ??= {})[prop] = value
    }
    return node
  })
  return { v: 1, nodes, groups, edges: design.arrows.map(({ from, to }) => ({ from, to })) }
}
