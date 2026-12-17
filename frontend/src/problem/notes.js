// notes: "My notes" (FRONTEND.md 12 question 7): one private note per problem, kept only in this browser's localStorage and never sent to the server. Pure rules over an
// injected storage, so the key, the limit and the failure handling are unit-tested. The per-part descriptions (the files half's notes map) are a different thing and are saved.

// Why a prefix per problem: one key each, so a note is read and written alone and a long note on one problem never slows another
export const noteKey = (slug) => `tk-note:${slug}`
// Why 20,000 characters: a page of working notes, far under localStorage's ~5 MB per site, so a reader pasting a book cannot fill the space the workspace drafts need
export const NOTE_LIMIT = 20000

export const clampNote = (text) => String(text ?? '').slice(0, NOTE_LIMIT)

// storage can throw (blocked, full); a reader without storage simply has no notes
export const readNote = (storage, slug) => {
  try {
    return clampNote(storage.getItem(noteKey(slug)))
  } catch {
    return ''
  }
}

// An emptied note removes its key (nothing stays behind). Returns false when storage refused, so the dialog can say the note is only held for now.
export const writeNote = (storage, slug, text) => {
  try {
    const t = clampNote(text)
    if (t.trim() === '') storage.removeItem(noteKey(slug))
    else storage.setItem(noteKey(slug), t)
    return true
  } catch {
    return false
  }
}

export const hasNote = (storage, slug) => readNote(storage, slug).trim() !== ''
