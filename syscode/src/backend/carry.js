// Why this file: brings a reader's browser work from the old address to the new one, once, without ever replacing anything here (context 34-SYSCODE-MERGE.md)
import { PREFIX } from './store.js'

// Why a mark: after the first good answer the old page is not opened again, so work deleted here does not come back
export const DONE = `${PREFIX}carried`
// Why a limit: a missing or blocked old page must not hold anything up; the next visit tries again
const WAIT = 5000

// Why pure and storage passed in: the rule "never replace, never half done" is tested without a browser. Answers what happened, for the message on screen
export function takeOver(entries, storage) {
  const out = { added: 0, kept: 0, full: false }
  // Why no mark: null means the old storage could not be read, so nothing is known yet
  if (!Array.isArray(entries)) return out
  for (const [key, value] of entries) {
    if (typeof key !== 'string' || typeof value !== 'string') continue
    if (storage.getItem(key) !== null) {
      out.kept++
      continue
    }
    try {
      storage.setItem(key, value)
      out.added++
    } catch {
      // Why go on: a small note may still fit where a drawing did not; without the mark the rest is tried again
      out.full = true
    }
  }
  if (!out.full) storage.setItem(DONE, '1')
  return out
}

// Why a hidden frame and not a redirect: the reader sees nothing, and the old address needs no server
export function askOldAddress(oldPage, wait = WAIT) {
  const origin = new URL(oldPage).origin
  return new Promise((done) => {
    const frame = document.createElement('iframe')
    frame.hidden = true
    const finish = (entries) => {
      clearTimeout(timer)
      removeEventListener('message', listen)
      frame.remove()
      done(entries)
    }
    const listen = (event) => {
      // Why both checks: any page can post a message, only our own frame at the old address is believed
      if (event.origin !== origin || event.source !== frame.contentWindow) return
      if (event.data === 'carry-ready') event.source.postMessage('carry', origin)
      else if (event.data && 'carry' in event.data) finish(event.data.carry)
    }
    const timer = setTimeout(() => finish(null), wait)
    addEventListener('message', listen)
    frame.src = oldPage
    document.body.append(frame)
  })
}
