// Why this file: what a reader may have kept, said the same way on the profile and in the delete dialog
import { LLD_OPEN } from '../problem/mode.js'

// Why no code while LLD mode is hidden: readers cannot write any, so the word would only puzzle them
export const ownWork = (open = LLD_OPEN) => (open ? 'your drawings, code and notes' : 'your drawings and notes')

// Why a row that counts something stays: a reader who does have code must see that it is counted
export const shownKinds = (kinds, { current, file }, open = LLD_OPEN) => kinds.filter(([key]) => key !== 'code' || open || current.code > 0 || file.code > 0)
