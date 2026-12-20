// callGuide: the text of the "How to call" box on the code screen and of the "Code reference" in the Problem sidebar (first-user test, pain 1).
// Why this file: a reader who has never seen the `katta` SDK could not tell how to reach another part, and learned it by making calls fail on purpose. The
// examples are written from the canvas's own arrows (the same rule as the "can call" line), so the box can never offer a call the judge would refuse.
// Pure (no React, no window), so every rule is a unit test.
import { SDK_NAMES } from './completions.js'
import { stemOf } from './files.js'
import { canCall } from './lldLayout.js'
import { definedFunctions } from './python-check.js'
import { reach } from './wiring.js'

// The tables a store file declares: `class Links(Table):` gives "Links". Why a plain line match: the tables file is a short declaration file, and the judge
// is the one that checks it; this only has to name what the reader already wrote.
export const tableNames = (text) => {
  const out = []
  for (const m of String(text || '').matchAll(/^class[ \t]+([A-Za-z_][A-Za-z0-9_]*)[ \t]*\([ \t]*Table[ \t]*\)/gm)) if (!out.includes(m[1])) out.push(m[1])
  return out
}

// The files that belong to a part's name: its folder's files (links_db/tables.py) or the flat file links_db.py.
const filesOfStem = (files, stem) => Object.keys(files).filter((p) => stemOf(p) === stem).sort()

// The table names of every store the canvas has, by the name code uses for it: { links_db: ['Links'] }. A store with no table written yet is left out.
export const tablesByStore = (layout, files) => {
  const out = {}
  for (const [stem, nodes] of layout.byStem) {
    if (!nodes.some((n) => n.kind === 'schema')) continue
    const names = []
    for (const p of filesOfStem(files, stem)) for (const t of tableNames(files[p])) if (!names.includes(t)) names.push(t)
    if (names.length) out[stem] = names
  }
  return out
}

// The word shown for each kind of part
const KIND_WORD = { schema: 'store', cache: 'cache', service: 'service', topic: 'topic' }

// What every file may use without an arrow: the clock, new ids and the two ways to say "this request failed on purpose".
export const ALWAYS = Object.freeze([
  { code: 'now()', note: 'the time now, as the judge counts it' },
  { code: 'new_id()', note: 'a fresh unique id' },
  { code: 'UserError("code")', note: 'the request failed for a reason the caller can fix' },
  { code: 'HTTPException(status, "code")', note: 'the same, with an HTTP status such as 404' },
])

// The calls this file may write: one entry per part reached over an arrow, in name order, each with the exact lines to write for its kind.
// `files` is the plain map of path to text; `externals` is the judge's list of outside services ({ name }).
// Why the table names come from the reader's own tables file: db("links_db").Links.get(key) is only right with the name they wrote; until they write one it
// says <Table>, which cannot be mistaken for a real name.
export const callExamples = ({ layout, path, files, externals = [] }) => {
  const tables = tablesByStore(layout, files)
  const out = []
  for (const stem of canCall(layout, path)) {
    const kind = (layout.byStem.get(stem) || [])[0]?.kind
    let lines = []
    if (kind === 'schema') lines = (tables[stem] || ['<Table>']).map((t) => `db("${stem}").${t}.get(key)`)
    else if (kind === 'cache') lines = [`cache("${stem}").get(key)`, `cache("${stem}").set(key, value)`]
    else if (kind === 'service') {
      // the first function the service defines, so the line can be pasted; "function" when it has none yet
      const fn = filesOfStem(files, stem).flatMap((p) => definedFunctions(files[p] || '')).find((n) => !n.startsWith('_')) || 'function'
      lines = [`call("${stem}", "${fn}", ...)`]
    } else if (kind === 'topic') lines = [`publish("${stem}", message)`]
    else continue
    out.push({ name: stem, kind: KIND_WORD[kind], lines })
  }
  // outside services have no file, so they are reached through the sink parts: one arrow to any of them lets the file call them all
  const mine = layout.byStem.get(stemOf(path)) || []
  const reached = mine.length ? layout.sinks.some((s) => mine.some((m) => reach(layout, m.id).has(s.id))) : false
  if (reached) for (const e of externals) out.push({ name: e.name, kind: 'outside service', lines: [`external("${e.name}").function(...)`] })
  return out
}

// ---- the Code reference ----

// One line for each SDK name, in the groups the sidebar shows. Why every name is a key of SDK_NAMES: the editor offers those names, so the reference must
// not teach a name the editor does not know (a test checks both ways).
export const CODE_REFERENCE = Object.freeze([
  { title: 'Reach other parts', items: [
    { name: 'db', line: 'db("store").Table.get(key): read or write a table of a database.' },
    { name: 'cache', line: 'cache("name").get(key) and .set(key, value): keep a copy for later.' },
    { name: 'call', line: 'call("service", "function", ...): run a function of another service.' },
    { name: 'publish', line: 'publish("topic", message): put a message on a queue or stream.' },
    { name: 'external', line: 'external("name").function(...): call an outside service.' },
  ] },
  { title: 'Answer and fail', items: [
    { name: 'app', line: '@app.get("/path"), @app.post(...): the endpoint a function answers.' },
    { name: 'on', line: '@on("topic"): run this function for each message of a topic.' },
    { name: 'UserError', line: 'raise UserError("code"): the caller did something wrong.' },
    { name: 'HTTPException', line: 'raise HTTPException(404, "code"): the same, with a status.' },
  ] },
  { title: 'Small helpers', items: [
    { name: 'now', line: 'now(): the time now.' },
    { name: 'new_id', line: 'new_id(): a fresh unique id.' },
  ] },
  { title: 'Declare a part', items: [
    { name: 'Table', line: 'class Links(Table): a table in a database file.' },
    { name: 'key', line: 'id: str = key(): the field that names a row.' },
    { name: 'index', line: 'index(): make finds on this field quick.' },
    { name: 'unique', line: 'unique(): no two rows may share this field.' },
    { name: 'Cache', line: 'Cache(ttl_seconds=300, max_items=...): how long and how much a cache keeps.' },
    { name: 'Topic', line: 'Topic(delivery="at_least_once"): how a queue hands out messages.' },
    { name: 'Every', line: 'Every(minutes=5, call=("service", "function")): run a function on a timer.' },
  ] },
])

// The reference's names that the editor does not offer (none, when the two lists agree)
export const referenceNamesOutsideSdk = () => CODE_REFERENCE.flatMap((g) => g.items.map((i) => i.name)).filter((n) => !SDK_NAMES.includes(n))
