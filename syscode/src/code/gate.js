// Why this file: whether LLD may open is one small rule, tested in Node apart from the screen
import { DESIGN_CHANGED, FINISH_HLD } from '@renovate/judge2/lld/gate.js'

const WORDS = { no_record: FINISH_HLD, design_changed: DESIGN_CHANGED }

// { open: true } or { open: false, message }. `ask` is backend.askLldGate
export async function checkGate(ask, slug, drawing) {
  try {
    const { open, reason, message } = await ask(slug, drawing)
    return open ? { open: true } : { open: false, message: WORDS[reason] ?? message ?? DESIGN_CHANGED }
  } catch (error) {
    // Why open when nobody answered (no connection, a server fault): a false "your design changed" would lock a reader out,
    // while opening costs nothing, as Submit checks the drawing again. A refusal that was answered is shown in the server's words
    if (!error?.status || error.status >= 500) return { open: true }
    return { open: false, message: error.message }
  }
}
