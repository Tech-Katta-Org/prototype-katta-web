// Why this file: renovate's doc.js and design.js ask a catalog for byId, blockOf and propsOf; ours holds the plain parts and the cloud services
import { CATALOG, SERVICES } from '../data/catalog.js'

// Why these roles: the parts that may carry code on the API; keeping their `file` means saving here never strips one written on renovate
const FILE_ROLES = ['compute', 'store', 'cache', 'queue', 'fanout']
const hasFile = (c) => (FILE_ROLES.includes(c.role) && c.id !== 'data-pipeline') || c.id === 'scheduler'

export function makeCatalog(plain, services = []) {
  // the plain parts stay first: renovate's one-click patterns take the first part without a provider that fills a block
  const components = [...plain, ...services]
  const byId = new Map(components.map((c) => [c.id, c]))
  // Why made once: a service has no role or settings of its own, so every question about it is answered by the plain part it fills
  const specs = new Map(components.map((c) => [c.id, c.provider ? byId.get(c.block) : c]))
  return {
    byId,
    components,
    blockOf: (id) => specs.get(id)?.id ?? null,
    // what addPart asks to decide the arrows of a new part
    roleOf: (id) => specs.get(id)?.role ?? null,
    propsOf: (id) => specs.get(id)?.props ?? [],
    fileKind: (id) => (specs.has(id) && hasFile(specs.get(id)) ? specs.get(id).role : null),
  }
}

export const catalog = makeCatalog(CATALOG, SERVICES)
