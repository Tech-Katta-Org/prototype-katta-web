// Why this file: renovate's doc.js and design.js ask a catalog for byId, blockOf and propsOf; ours holds only the plain parts
import { CATALOG } from '../data/catalog.js'

// Why these roles: the parts that may carry code on the API; keeping their `file` means saving here never strips one written on renovate
const FILE_ROLES = ['compute', 'store', 'cache', 'queue', 'fanout']
const hasFile = (c) => (FILE_ROLES.includes(c.role) && c.id !== 'data-pipeline') || c.id === 'scheduler'

export function makeCatalog(components) {
  const byId = new Map(components.map((c) => [c.id, c]))
  return {
    byId,
    components,
    // every part here is a plain one, so it is its own block
    blockOf: (id) => (byId.has(id) ? id : null),
    // what addPart asks to decide the arrows of a new part
    roleOf: (id) => byId.get(id)?.role ?? null,
    propsOf: (id) => byId.get(id)?.props ?? [],
    fileKind: (id) => (byId.has(id) && hasFile(byId.get(id)) ? byId.get(id).role : null),
  }
}

export const catalog = makeCatalog(CATALOG)
