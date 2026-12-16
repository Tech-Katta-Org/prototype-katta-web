// local: the browser copy of a problem's workspace (API-DESIGN 3.3: every edit goes to localStorage first, so nothing
// typed is lost to a closed tab, a dead connection or a keepalive that did not fit). One key per problem holds both halves
// and the server versions they were last known at.

const key = (slug) => `tk:problem:${slug}`

// storage can throw (private mode, quota, disabled); the page must keep working with the copy in memory
const store = () => {
  try {
    return window.localStorage
  } catch {
    return null
  }
}

// Reads and checks the record; anything that is not what we wrote is treated as "no draft" instead of crashing the page.
export const readLocal = (slug) => {
  try {
    const raw = store()?.getItem(key(slug))
    if (!raw) return null
    const r = JSON.parse(raw)
    if (!r || r.v !== 1) return null
    return {
      user: typeof r.user === 'string' ? r.user : null,
      canvas: r.canvas && typeof r.canvas === 'object' ? r.canvas : null,
      answer: typeof r.answer === 'string' ? r.answer : null,
      canvasVersion: Number.isInteger(r.canvasVersion) ? r.canvasVersion : 0,
      answerVersion: Number.isInteger(r.answerVersion) ? r.answerVersion : 0,
      canvasBase: typeof r.canvasBase === 'string' ? r.canvasBase : '',
      answerBase: typeof r.answerBase === 'string' ? r.answerBase : '',
    }
  } catch {
    return null
  }
}

export const writeLocal = (slug, record) => {
  try {
    store()?.setItem(key(slug), JSON.stringify({ v: 1, ...record }))
  } catch {
    // a full or blocked storage only loses the offline copy; the server save still works
  }
}

export const clearLocal = (slug) => {
  try {
    store()?.removeItem(key(slug))
  } catch {
    // nothing to clear if storage is unavailable
  }
}
