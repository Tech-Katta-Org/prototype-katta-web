// Why this file: the words and the model of each part, the same for 3D and 2D
import { modelOf, titleOf } from '@renovate/canvas/scene3d.js'
import { partNames } from '@renovate/problem/names.js'
import { CODE_BLOCKS, SIZE_PROPS, defaultServes } from '@renovate/judge2/hld/design.js'
import { kindOf } from '../scene/kinds.js'
import { shortName } from './names.js'

// how each size reads on a label; a size of one (or no replica) says nothing
const SIZE_WORDS = {
  copies: (n) => n > 1 && `x${n}`,
  nodes: (n) => n > 1 && `x${n}`,
  replicas: (n) => n > 0 && `+${n} ${n === 1 ? 'replica' : 'replicas'}`,
  shards: (n) => n > 1 && `${n} shards`,
  partitions: (n) => n > 1 && `${n} partitions`,
}

// the same words as headings in the part card
export const SIZE_NAMES = { copies: 'Copies', nodes: 'Nodes', replicas: 'Replicas', shards: 'Shards', partitions: 'Partitions' }
export const sizeName = (prop, size) => SIZE_NAMES[prop] ?? SIZE_NAMES[size]

function sizesText(node, catalog) {
  const words = Object.entries(SIZE_PROPS[catalog.blockOf(node.component)] ?? {}).map(([prop, size]) => {
    const value = node.props?.[prop] ?? catalog.propsOf(node.component).find((p) => p.key === prop)?.default
    // the setting's own word first: the judge calls a stream's partitions shards, the reader does not
    return (SIZE_WORDS[prop] ?? SIZE_WORDS[size])?.(value)
  })
  return words.filter(Boolean).join(', ')
}

// Why made once per drawing: the starting Serves lists walk the whole drawing, so they are not redone for every part
// `plain` leaves the sizes out: on the new judge's page they are settings of its own
export function describer(doc, { catalog, callers = [], endpoints = [], plain: unsized = false }) {
  const roles = new Map(callers.map((c) => [c.id, c.name]))
  const code = new Set(doc.nodes.filter((n) => CODE_BLOCKS.includes(catalog.blockOf(n.component))).map((n) => n.id))
  // with one server there is nothing to tell apart
  const starting = code.size > 1 && endpoints.length ? defaultServes(doc, catalog, endpoints) : null
  // Why numbered: two parts with one name read "App server 1" and "App server 2", on the drawing and to the judge
  const names = partNames(doc, catalog, roles)
  return (node) => {
    const shape = modelOf(node, catalog)
    const served = starting && code.has(node.id) ? (node.serves ?? starting.get(node.id) ?? []).length : null
    // a service looks like the plain part it fills
    const block = catalog.blockOf(node.component)
    const part = catalog.byId.get(node.component)
    const plain = titleOf(node, catalog, roles)
    const title = names.get(node.id) ?? plain
    return {
      ...kindOf(block, catalog.byId.get(block)?.category),
      // database discs and stream logs follow the sizes, as on renovate
      layers: shape.layers,
      partitions: shape.partitions,
      title,
      // what the drawing writes: the reader's own label is never cut down
      // a service's short name takes the same number as its title
      short: part?.provider && !node.label ? shortName(part) + title.slice(plain.length) : title,
      sizes: unsized ? '' : sizesText(node, catalog),
      serves: served === null ? '' : `Serves ${served} of ${endpoints.length}`,
    }
  }
}
