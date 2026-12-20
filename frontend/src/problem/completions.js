// completions: what the editor offers while typing (FRONTEND.md 6.3): the `katta` SDK names, the problem's contract types and
// functions, Python's words, and, inside db("..."), call("..."), cache("..."), publish("..."), @on("...") and external("..."),
// the names of the other parts' files (and the outside services). Pure: it reads a context with matchBefore() like CodeMirror's
// and returns CodeMirror's result shape, so every rule is a test without a browser.

import { stemOf } from './files.js'

// the SDK of JUDGE.md 4, one list so the templates, the editor and the tests agree on the names
export const SDK_NAMES = ['call', 'db', 'cache', 'publish', 'external', 'on', 'new_id', 'now', 'UserError', 'Table', 'key', 'index', 'unique', 'Cache', 'Topic', 'Every', 'app', 'HTTPException']
const KEYWORDS = ['def', 'class', 'return', 'if', 'elif', 'else', 'for', 'while', 'in', 'not', 'and', 'or', 'is', 'None', 'True', 'False', 'import', 'from', 'as', 'try', 'except', 'finally', 'raise', 'with', 'pass', 'break', 'continue', 'lambda', 'yield', 'async', 'await']
const BUILTINS = ['len', 'range', 'str', 'int', 'float', 'bool', 'list', 'dict', 'set', 'tuple', 'sorted', 'min', 'max', 'sum', 'enumerate', 'zip', 'isinstance', 'print']

// which file kind each naming call takes
const KIND_OF_OP = { call: 'service', db: 'schema', cache: 'cache', publish: 'topic', on: 'topic' }

// Builds the lookup lists the source reads, from the judge file and the canvas. `parts` come from partsWithFiles.
export const completionInfo = ({ judge, parts, defined, tables = {} }) => {
  const stems = { service: [], schema: [], cache: [], topic: [] }
  for (const p of parts) {
    if (!p.path) continue
    // the name code uses for the part: its folder (links_db/tables.py is db("links_db")), or a flat file's name without .py
    const stem = stemOf(p.path)
    if (stems[p.kind] && !stems[p.kind].includes(stem)) stems[p.kind].push(stem)
  }
  return {
    stems,
    types: judge ? Object.keys(judge.types || {}) : [],
    functions: judge && Array.isArray(judge.functions) ? judge.functions.map((f) => f.name) : [],
    externals: judge && Array.isArray(judge.externals) ? judge.externals : [],
    defined,
    // the table names each store's file declares (callGuide.tablesByStore), so db("links_db"). offers them
    tables,
  }
}

// what comes after the call that names a part: a table's operations (the union of the store families) and a cache's. Why a fixed list: these are the SDK's own
// methods; the judge names the exact ones of a store in its error when one is wrong.
const TABLE_OPS = ['get', 'insert', 'update', 'delete', 'find', 'find_one', 'put', 'update_if']
const CACHE_OPS = ['get', 'set', 'delete']

const opt = (label, type, detail) => (detail ? { label, type, detail } : { label, type })

// context: { matchBefore(regexp) -> { from, to, text } | null, explicit }
export const completionSource = (info, context) => {
  // db("store"). offers the store's tables; db("store").Table. its operations; cache("name"). get, set and delete. Why before the word rule: after a dot the
  // plain word list (SDK names, Python) would be wrong, and an empty answer shows "No suggestions".
  const afterTable = context.matchBefore(/\bdb\(\s*["'][A-Za-z0-9_]+["']\s*\)\.[A-Za-z_][A-Za-z0-9_]*\.[A-Za-z0-9_]*$/)
  if (afterTable) {
    const typed = afterTable.text.match(/[A-Za-z0-9_]*$/)[0]
    return { from: afterTable.to - typed.length, options: TABLE_OPS.map((n) => opt(n, 'function')), validFor: /^[A-Za-z0-9_]*$/ }
  }
  const afterStore = context.matchBefore(/\bdb\(\s*["']([A-Za-z0-9_]+)["']\s*\)\.[A-Za-z0-9_]*$/)
  if (afterStore) {
    const store = afterStore.text.match(/db\(\s*["']([A-Za-z0-9_]+)["']/)[1]
    const typed = afterStore.text.match(/[A-Za-z0-9_]*$/)[0]
    return { from: afterStore.to - typed.length, options: (info.tables[store] || []).map((n) => opt(n, 'class', 'table')), validFor: /^[A-Za-z0-9_]*$/ }
  }
  const afterCache = context.matchBefore(/\bcache\(\s*["'][A-Za-z0-9_]+["']\s*\)\.[A-Za-z0-9_]*$/)
  if (afterCache) {
    const typed = afterCache.text.match(/[A-Za-z0-9_]*$/)[0]
    return { from: afterCache.to - typed.length, options: CACHE_OPS.map((n) => opt(n, 'function')), validFor: /^[A-Za-z0-9_]*$/ }
  }
  // the second name of call("service", "function")
  const second = context.matchBefore(/\bcall\(\s*["'][A-Za-z0-9_]+["']\s*,\s*["'][A-Za-z0-9_]*$/)
  if (second) {
    const typed = second.text.match(/[A-Za-z0-9_]*$/)[0]
    return { from: second.to - typed.length, options: [...new Set([...info.functions, ...info.defined])].map((n) => opt(n, 'function')), validFor: /^[A-Za-z0-9_]*$/ }
  }
  // the first name: which parts exist depends on the call (db wants a schema file, and so on)
  const first = context.matchBefore(/\b(call|db|cache|publish|external|on)\(\s*["'][A-Za-z0-9_]*$/)
  if (first) {
    const op = first.text.slice(0, first.text.indexOf('('))
    const typed = first.text.match(/[A-Za-z0-9_]*$/)[0]
    const options = op === 'external' ? info.externals.map((e) => opt(e.name, 'variable', e.doc)) : (info.stems[KIND_OF_OP[op]] || []).map((s) => opt(s, 'variable', `${s}.py`))
    return { from: first.to - typed.length, options, validFor: /^[A-Za-z0-9_]*$/ }
  }
  const word = context.matchBefore(/[A-Za-z_][A-Za-z0-9_]*/)
  if (!word || (word.from === word.to && !context.explicit)) return null
  const seen = new Set()
  const options = []
  const add = (label, type, detail) => {
    if (seen.has(label)) return
    seen.add(label)
    options.push(opt(label, type, detail))
  }
  for (const n of SDK_NAMES) add(n, n[0] === n[0].toUpperCase() ? 'class' : 'function', 'katta')
  for (const n of info.types) add(n, 'class', 'contract type')
  for (const n of info.functions) add(n, 'function', 'contract function')
  for (const n of info.defined) add(n, 'function')
  for (const n of KEYWORDS) add(n, 'keyword')
  for (const n of BUILTINS) add(n, 'function')
  return { from: word.from, options, validFor: /^[A-Za-z0-9_]*$/ }
}
