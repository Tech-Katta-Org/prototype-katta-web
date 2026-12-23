// names: the judge's ids in result texts turned into the names the reader sees (K2). The judge writes "draw an arrow from n2" and "comes from customer_app";
// the reader's canvas says "Customer app". Why at display time and not in the judge: the same judge runs on the server for Submit, stored results must read
// the same, and the canvas may have been renamed since. Pure, so the swap is unit-tested.
import { titleOf } from '../canvas/scene3d.js'

// A part's canvas name: its label, else its role's title for a Client, else its component's title. Without a catalog (a stored result read before it loads)
// it is the label or the id, which is what the page showed before.
const nameOfNode = (node, catalog, roles) => {
  if (catalog) return titleOf(node, catalog, roles)
  if (node.label) return node.label
  return node.app && roles && roles.has(node.app) ? roles.get(node.app) : node.id
}

// id -> name for every part. Two parts that share a name get " 1" and " 2" after it, in canvas order ("Server 1", "Server 2"). Why a number and not the id: the
// judge's ids ("n4") mean nothing to a reader, and two unnamed servers would otherwise both read "Server", so a message about one would not say which.
export const partNames = (doc, catalog, roles) => {
  const nodes = (doc && doc.nodes) || []
  const base = new Map(nodes.map((n) => [n.id, nameOfNode(n, catalog, roles)]))
  const count = new Map()
  for (const name of base.values()) count.set(name, (count.get(name) || 0) + 1)
  const seen = new Map()
  const out = new Map()
  for (const [id, name] of base) {
    if (count.get(name) > 1 && name !== id) {
      const k = (seen.get(name) || 0) + 1
      seen.set(name, k)
      out.set(id, `${name} ${k}`)
    } else out.set(id, name)
  }
  return out
}

const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

// The words to swap in one text: part ids that hold a digit (n1, api2: the editor's own ids and the solutions'), and every caller id from the judge file.
// Why only ids with a digit: a solution may name a part `store` or `db`, and swapping those would rewrite ordinary words of the judge's sentence ("to the
// store that keeps it"); a word id already reads as a word.
export const nameTable = (names, roles) => {
  const table = new Map()
  for (const [id, title] of roles || []) table.set(id, title)
  for (const [id, name] of names || []) if (/\d/.test(id) && name !== id) table.set(id, name)
  return table
}

// The text with every listed id swapped for its name. An id counts only as a whole word (n1 is not in n12 or fn1, customer_app not in my_customer_app),
// longest first so one id that starts another never cuts it. Anything that is not a string is returned as it is.
export const plainText = (text, table) => {
  if (typeof text !== 'string' || !table || table.size === 0) return text
  const ids = [...table.keys()].sort((a, b) => b.length - a.length)
  const re = new RegExp(`(?<![A-Za-z0-9_-])(${ids.map(escape).join('|')})(?![A-Za-z0-9_-])`, 'g')
  // a function replacer, so a name holding "$&" or "$1" is inserted as written
  return text.replace(re, (id) => table.get(id))
}

// The parts an error is about: `parts` or `part`, without blanks
export const partsOf = (e) => (e && Array.isArray(e.parts) ? e.parts : e && e.part ? [e.part] : []).filter(Boolean)
