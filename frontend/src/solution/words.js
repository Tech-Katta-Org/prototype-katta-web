// words: the Solution tab's sizes table and file order, as plain functions of the solution, so they are tested without a browser.

// The judge's size names as a reader says them: [one, many]
const SIZE_WORDS = { copies: ['copy', 'copies'], nodes: ['node', 'nodes'], shards: ['shard', 'shards'], replicas: ['replica', 'replicas'] }

// "2 nodes, 1 replica, zone a"; a dash for a part with nothing to size
export const sizeText = (part) => {
  const out = Object.entries(part.sizes || {}).map(([k, v]) => `${v} ${SIZE_WORDS[k]?.[v === 1 ? 0 : 1] ?? k}`)
  if (part.zone) out.push(`zone ${part.zone}`)
  return out.join(', ') || '—'
}

// One row per part of the design; the callers are not the reader's to size, so they are left out
export const sizeRows = (parts, catalog) =>
  parts
    .filter((p) => p.kind !== 'client')
    .map((p) => ({ id: p.id, what: catalog.byId.get(p.component || p.kind)?.title ?? p.kind, size: sizeText(p) }))

// The files in the order the parts are drawn (the code screen's order), then any file no part is named after
export const fileNames = (files, parts) => {
  const at = new Map(parts.map((p, i) => [p.id, i]))
  const rank = (name) => at.get(name.replace(/\.[a-z]+$/, '')) ?? parts.length
  return Object.keys(files).sort((a, b) => rank(a) - rank(b) || a.localeCompare(b))
}
