// servesStore: the one-time move of an older Serves list from this browser onto the canvas. Until api #146 the canvas format could not carry a Serves list, so the first
// version of the HLD screens kept the reader's lists in localStorage, per account and problem. A list is now `node.serves` and is saved with the canvas (doc.js), so this
// file only reads what an earlier visit left, hands it to the canvas once, and clears it. Pure rules over an injected storage, as notes.js is.

import { CODE_BLOCKS } from './design.js'

// The key the old map was kept under. Why unchanged: it must find what the earlier version wrote, and one key per account and problem is what keeps two readers on one
// browser from seeing each other's lists (the signed-out draft has its own key, as the workspace's drafts do).
export const servesKey = (slug, userId) => `tk-hld-serves:${slug}:${userId || 'anon'}`

// A stored value as { nodeId: [endpoint keys] }, keeping only text lists: a hand-edited or corrupt value reads as nothing instead of breaking the move.
const clean = (raw) => {
  const out = {}
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out
  for (const [id, list] of Object.entries(raw)) {
    if (Array.isArray(list) && list.every((k) => typeof k === 'string')) out[id] = [...new Set(list)]
  }
  return out
}

// storage can throw (blocked, full) and holds text that may not be JSON; a reader without storage simply has nothing to move
export const readServes = (storage, slug, userId) => {
  try {
    return clean(JSON.parse(storage.getItem(servesKey(slug, userId)) || 'null'))
  } catch {
    return {}
  }
}

// Removes the old map once its lists are on the canvas, so a list the reader later unticks on the canvas is never brought back by a second move. Returns false when
// storage refused (the lists are then moved again next visit, which changes nothing: a part that already has its own list keeps it).
export const clearServes = (storage, slug, userId) => {
  try {
    storage.removeItem(servesKey(slug, userId))
    return true
  } catch {
    return false
  }
}

// The canvas with the old lists put on their parts. Why only code parts without a list of their own: a list already on the node is newer than the browser's copy and
// wins; a part that is gone, or is not a server or function, has nowhere to hold one. Returns the SAME document when nothing moves, so the page records no edit.
export const migrateServes = (doc, catalog, map) => {
  let moved = false
  // one pass over the parts, one copy of the node array: a long canvas is not copied once per list
  const nodes = doc.nodes.map((n) => {
    if (!Object.hasOwn(map, n.id) || Array.isArray(n.serves)) return n
    if (!catalog.byId.has(n.component) || !CODE_BLOCKS.includes(catalog.blockOf(n.component))) return n
    moved = true
    return { ...n, serves: [...map[n.id]] }
  })
  return moved ? { ...doc, nodes } : doc
}
