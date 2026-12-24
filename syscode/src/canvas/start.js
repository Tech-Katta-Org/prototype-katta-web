// Why this file: what the editor opens with, whatever the backend holds
import { normalise, toSaveable } from '@renovate/canvas/doc.js'

// parts are 6 by 3 document units, so this leaves a part's width between two clients
const GAP = 6

// Why one Client per caller (decided): the judge routes each caller's requests from its own client
export function startingDoc(callers) {
  const nodes = callers.map((caller, i) => ({ id: `n${i + 1}`, component: 'client', pos: [0, 0, Math.round((i - (callers.length - 1) / 2) * GAP)], app: caller.id }))
  return { v: 1, nodes, groups: [], edges: [] }
}

// Why: the saved document is untrusted; a wrong shape or an unknown format gives the starting drawing, never a blank or broken page
export function opened(saved, callers, catalog) {
  const shaped = saved && saved.v === 1 && ['nodes', 'groups', 'edges'].every((key) => Array.isArray(saved[key]))
  if (!shaped) return startingDoc(callers)
  try {
    return toSaveable(normalise(saved), catalog)
  } catch {
    return startingDoc(callers)
  }
}
