// gate: whether "Go for LLD" may open the code screen for the drawing on the canvas (21 section 2, step 10). The server decides (askGate): it holds the
// drawings that passed. The server's Submit for LLD checks the same thing itself (backend/judge2/lld/gate/hldGate.js).
// Why the page also remembers the passed drawings: when the server cannot be asked (offline, a limit, a Submit still in the line) the page falls back to
// what it saw pass in this browser, as a short hash of what the judge read (positions and labels are not part of it, as on the server).
import { hashText } from './paths.js'

export const DESIGN_CHANGED = 'Your design changed: Submit for HLD again'
export const FINISH_HLD = 'Finish the HLD first'
// Why bounded: the server keeps the newest 20 passed drawings of a problem (gates/hldPassed.js)
const KEEP = 20

const byText = (a, b) => (a < b ? -1 : a > b ? 1 : 0)
const SIZES = ['copies', 'replicas', 'nodes', 'shards']

// The same content the server hashes, in one order: parts with kind, zone, sizes, Serves list and caller, and the arrows
export const drawingHash = (drawing) => {
  const parts = drawing.parts
    .map((p) => JSON.stringify([p.id, p.kind, p.zone ?? null, SIZES.map((k) => p.sizes?.[k] ?? null), [...new Set(p.serves || [])].sort(byText), p.caller ?? null]))
    .sort(byText)
  const arrows = [...new Set(drawing.arrows.map((a) => JSON.stringify([a.from, a.to])))].sort(byText)
  return hashText(JSON.stringify([parts, arrows]))
}

const keyOf = (slug, userId) => `tk-hld-passed:${userId}:${slug}`

export const readPassed = (storage, slug, userId) => {
  try {
    const list = JSON.parse(storage.getItem(keyOf(slug, userId)))
    return Array.isArray(list) ? list.filter((x) => x && typeof x.h === 'string') : []
  } catch {
    // blocked or damaged storage: the page then knows nothing, and the server's own check still holds
    return []
  }
}

export const rememberPassed = (storage, slug, userId, { hash, submissionId }) => {
  const list = [...readPassed(storage, slug, userId).filter((x) => x.h !== hash), { h: hash, id: submissionId ?? null }].slice(-KEEP)
  try {
    storage.setItem(keyOf(slug, userId), JSON.stringify(list))
  } catch {
    /* quota or blocked: remembered for nothing, see readPassed */
  }
}

// For a reader whose HLD is done. `passed` is readPassed's list, `submission` their newest Submit for HLD. Null means open, else the sentence to show.
// Why it opens when the page cannot know (another device or browser): a false "your design changed" would lock a reader out, while opening costs nothing:
// Run is never saved, and Submit for LLD checks the drawing on the server.
export const designNote = ({ drawing, passed, submission }) => {
  const hash = drawingHash(drawing)
  if (passed.some((x) => x.h === hash)) return null
  if (submission?.passed && !passed.some((x) => x.id === submission.id)) return null
  return passed.length ? DESIGN_CHANGED : null
}

// Asks the server whether this drawing may open the code screen: { open: true }, { open: false, note }, or null when it could not say (offline, a limit).
// Why the server: it holds the drawings that passed Submit for HLD, from any device; asking queues and counts nothing. `post` is api.postLldGate.
export const askGate = async (post, slug, drawing) => {
  try {
    const answer = await post(slug, drawing)
    if (answer.open) return { open: true }
    return { open: false, note: answer.reason === 'no_record' ? FINISH_HLD : answer.reason === 'design_changed' ? DESIGN_CHANGED : answer.message || DESIGN_CHANGED }
  } catch {
    return null
  }
}
