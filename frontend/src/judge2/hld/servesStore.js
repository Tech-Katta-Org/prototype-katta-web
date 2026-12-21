// servesStore: the reader's Serves lists (which endpoints each server or function serves), kept in this browser. Pure rules over an injected storage, as notes.js is.
// Why this browser and not the canvas document: the API's canvas validator refuses a field it does not know (models/Canvas.js NODE_KEYS), so a `serves` field on a
// part would make every autosave a 400. Until the API's canvas format carries the list, it lives here, per account and problem, and is lost only with the browser's
// data. Why per account: two readers on one browser must not see each other's lists (the signed-out draft has its own key, as the workspace's drafts do).

// Why one key per account and problem: a list is read and written alone, and another problem's lists are never loaded
export const servesKey = (slug, userId) => `tk-hld-serves:${slug}:${userId || 'anon'}`

// A stored value as { nodeId: [endpoint keys] }, keeping only text lists: a hand-edited or corrupt value reads as nothing instead of breaking the card.
const clean = (raw) => {
  const out = {}
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out
  for (const [id, list] of Object.entries(raw)) {
    if (Array.isArray(list) && list.every((k) => typeof k === 'string')) out[id] = [...new Set(list)]
  }
  return out
}

// storage can throw (blocked, full) and holds text that may not be JSON; a reader without storage simply starts from the filled-in lists
export const readServes = (storage, slug, userId) => {
  try {
    return clean(JSON.parse(storage.getItem(servesKey(slug, userId)) || 'null'))
  } catch {
    return {}
  }
}

// Only parts that are still on the canvas are kept (`liveIds`), so deleted parts leave nothing behind. An empty map removes the key. Returns false when storage refused.
export const writeServes = (storage, slug, userId, serves, liveIds) => {
  try {
    const kept = {}
    for (const [id, list] of Object.entries(serves)) if (liveIds.has(id)) kept[id] = list
    if (Object.keys(kept).length === 0) storage.removeItem(servesKey(slug, userId))
    else storage.setItem(servesKey(slug, userId), JSON.stringify(kept))
    return true
  } catch {
    return false
  }
}
