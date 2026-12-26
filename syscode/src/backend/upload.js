// Why this file: moving this browser's work to the account, with one rule: what the account already has is never overwritten
import { checkFiles, normaliseFiles } from '@renovate/problem/files.js'
import { NOTE_MAX, canonical } from './remote.js'

const wait = (seconds) => new Promise((done) => setTimeout(done, seconds * 1000))
// Why a limit: a server that answers 429 for ever must not hold the dialog for ever
const TRIES = 4

// `items` are local.js's listWork(); answers the items that were added, skipped, too long, kept and failed.
// `before` is what an earlier try added: a drawing in it is the account's own, however the server wrote it down.
// `kept` is code whose drawing is not the account's: it stays in this browser
export async function uploadWork({ items, remote, before = [], onProgress = () => {}, sleep = wait }) {
  const out = { added: [], skipped: [], long: [], kept: [], failed: [] }
  const has = (list, slug) => list.some((other) => other.kind === 'drawing' && other.slug === slug)
  // Why read once: one request answers for every note
  let notes = null
  // Why one function per kind: each says where the item went
  const move = {
    async drawing({ slug, doc }) {
      const account = await remote.serverWorkspace(slug)
      if (account.doc !== null) return 'skipped'
      await remote.putCanvas(slug, doc, account.version)
      return 'added'
    },
    // Why this rule: files belong to the parts of a drawing, so code goes only beside the same drawing, and never over code the account has
    async code({ slug, doc, canvas }) {
      // Why failed and not kept: "Try again" must take the code with its drawing
      if (has(out.failed, slug)) return 'failed'
      const account = await remote.serverHalves(slug)
      // the C++ of a problem is another piece of work than its Python
      const theirs = doc.language === 'cpp' ? account.filesCpp : account.files
      const held = theirs.doc
      if (held && (Object.keys(held.files).length || Object.keys(held.notes).length)) return 'skipped'
      const same = has([...before, ...out.added], slug) || (Boolean(canvas) && canonical(account.canvas.doc) === canonical(canvas))
      if (!same) return 'kept'
      const files = normaliseFiles(doc)
      // never cut: it stays in the browser whole
      if (checkFiles(files)) return 'long'
      await remote.putFiles(slug, files, theirs.version)
      return 'added'
    },
    // adding a bookmark twice changes nothing
    async mark({ slug }) {
      await remote.setMark(slug, true)
      return 'added'
    },
    async note({ slug, text }) {
      notes ??= await remote.accountNotes()
      if (Object.hasOwn(notes, slug)) return 'skipped'
      // never cut: it stays in the browser whole
      if (text.length > NOTE_MAX) return 'long'
      await remote.putNote(slug, text)
      return 'added'
    },
  }
  // Why sorted here too, not only by listWork: the code's rule reads what happened to the drawing
  const ordered = [...items].sort((a, b) => (b.kind === 'drawing') - (a.kind === 'drawing'))
  for (const [i, item] of ordered.entries()) {
    onProgress(i)
    for (let attempt = 1; ; attempt++) {
      try {
        out[await move[item.kind](item)].push(item)
      } catch (error) {
        if (error.status === 429 && attempt < TRIES) {
          await sleep(error.retryAfter ?? 60)
          // Why read again: after a wait another device may have written a note
          notes = null
          continue
        }
        // a drawing saved meanwhile by another tab: that one stays
        ;(error.status === 409 ? out.skipped : out.failed).push(item)
      }
      break
    }
  }
  return out
}
