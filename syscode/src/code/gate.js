// Why this file: whether LLD may open is one small rule, tested in Node apart from the screen
import { DESIGN_CHANGED, drawingHash, FINISH_HLD } from '@renovate/judge2/lld/gate.js'

const WORDS = { no_record: FINISH_HLD, design_changed: DESIGN_CHANGED }

// after "Copy LLD Solution", when the copied drawing has not passed: the one thing left to do
export const COPIED = 'Copied. Press Submit HLD to open your code.'

// Why both checks: the words are only true of the drawing that was copied, and only when passing HLD is what is missing
// (never for a refused request or an ended sign-in)
export const afterCopy = (gate, copied, drawing) => (copied && gate?.unpassed && drawingHash(drawing) === copied ? { ...gate, message: COPIED, copied: true } : gate)

// { open: true } or { open: false, message, unpassed }, `unpassed` when the server says this drawing has not passed HLD. `ask` is backend.askLldGate
export async function checkGate(ask, slug, drawing) {
  try {
    const { open, reason, message } = await ask(slug, drawing)
    return open ? { open: true } : { open: false, message: WORDS[reason] ?? message ?? DESIGN_CHANGED, ...(reason in WORDS ? { unpassed: true } : {}) }
  } catch (error) {
    // Why open when nobody answered (no connection, a server fault): a false "your design changed" would lock a reader out,
    // while opening costs nothing, as Submit checks the drawing again. A refusal that was answered is shown in the server's words
    if (!error?.status || error.status >= 500) return { open: true }
    return { open: false, message: error.message }
  }
}
