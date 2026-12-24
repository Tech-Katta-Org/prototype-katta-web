// Why this file: the judge writes ids ("n4") and huge percentages, and the reader knows parts by the names on the drawing
import { nameTable, plainText } from '@renovate/problem/names.js'

// Why the same ceiling as view.js `percent`: "over 999 %" says as much as "100,000 %" and can be read
const capped = (text) => text.replace(/\d[\d,]*(?:\.\d+)?\s?%/g, (found) => (parseFloat(found.replace(/,/g, '')) > 999 ? 'over 999 %' : found))

// Why `sent`, the drawing as it was judged, is what is read: a result from an earlier drawing still names a part deleted since
export function sayer(sent, callers = []) {
  const names = new Map(JSON.parse(sent).parts.map((part) => [part.id, part.name ?? part.id]))
  // Why only ids that are not plain words: a caller called `user` or `app` would rewrite the judge's own sentence
  const roles = callers.filter((c) => /[\d_]/.test(c.id)).map((c) => [c.id, c.name])
  const table = nameTable(names, roles)
  return {
    nameOf: (id) => names.get(id) ?? id,
    // percentages first, so a name the reader typed is never changed
    say: (text) => (typeof text === 'string' ? plainText(capped(text), table) : text),
  }
}
