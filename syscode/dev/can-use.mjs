// Why this file: the code screen says what Python and SQL the judge takes before the first Run, read from the judge's own source so the lists cannot drift
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

const RUNTIME = 'backend/judge2/lld/runtime/katta'
// a double-quoted Python string
const QUOTED = '"(?:[^"\\\\\\n]|\\\\.)*"'

// Why adjacent strings joined: the judge writes a long sentence as several strings on several lines
const textOf = (source) => [...source.matchAll(new RegExp(QUOTED, 'g'))].map(([s]) => s.slice(1, -1).replaceAll('\\"', '"')).join('')

// Why a build error: a source that changed its shape must stop the build, never show an empty or short list
function must(found, what) {
  if (!found || found.length === 0) throw new Error(`can-use: the judge's source no longer has ${what}`)
  return found
}

// the modules a part's file may import: each facade the sandbox builds. `katta` has its own notes, and __future__ is no library
export function importsOf(imports) {
  const names = [...imports.matchAll(/mods\["([\w.]+)"\]\s*=/g)].map((m) => m[1]).filter((name) => name !== 'katta' && name !== '__future__')
  return [...new Set(must(names, 'mods["name"] = facades'))].sort()
}

// The refusals of the SQL subset, in the judge's own sentences: its table of words, its row locks, its date functions and every fixed "not available" refusal
export function sqlRefusals({ lex, schema, statement }) {
  const all = `${lex}\n${schema}\n${statement}`
  const table = must(/_REFUSED_WORDS = \{\n([\s\S]*?)\n\}/.exec(lex), '_REFUSED_WORDS')[1]
  const words = must([...table.matchAll(new RegExp(`${QUOTED}\\s*:\\s*(${QUOTED})`, 'g'))].map((m) => textOf(m[1])), 'refused words')

  const tuple = must(/up == "FOR" and nxt_up in \(([^)]*)\)/.exec(lex), 'the FOR lock words')[1]
  // Why mapped: the tuple holds only each lock's first word. A new word must be named here, so it stops the build
  const LOCKS = { UPDATE: null, SHARE: 'FOR SHARE', NO: 'FOR NO KEY UPDATE', KEY: 'FOR KEY SHARE' }
  const locks = [...tuple.matchAll(/"(\w+)"/g)].map(([, word]) => {
    if (!(word in LOCKS)) throw new Error(`can-use: unknown row lock FOR ${word}`)
    return LOCKS[word]
  })

  const dates = must(/_SQLITE_DATE_FUNCS = frozenset\(\{([^}]*)\}\)/.exec(lex), '_SQLITE_DATE_FUNCS')[1]
  const instead = must(/_DATE_FUNC_MESSAGE = \(([\s\S]*?)\)\n/.exec(lex), '_DATE_FUNC_MESSAGE')[1]
  const functions = [...dates.matchAll(/"(\w+)"/g)].map((m) => `${m[1].toLowerCase()}()`)

  // f-strings are left out by the pattern: they name what the reader wrote
  const fixed = [...all.matchAll(new RegExp(`Refused\\(\\s*((?:${QUOTED}\\s*)+)`, 'g'))].map((m) => textOf(m[1]))
  const named = ['_ISOLATION_MESSAGE', '_SAVEPOINT_MESSAGE'].map((name) => textOf(must(new RegExp(`${name} = \\(([\\s\\S]*?")\\)\\n`).exec(statement), name)[1]))
  const lines = [
    ...words,
    `${locks.filter(Boolean).join(', ')} are not available; to lock rows write SELECT ... FOR UPDATE`,
    `${functions.join(', ')} are not available; use${textOf(instead).split('; use')[1]}`,
    ...fixed.filter((text) => /not available|is not PostgreSQL/.test(text)),
    ...named,
  ]
  // Why by the words before the advice: two places of the judge refuse the same thing, one with advice and one without
  const once = new Map()
  for (const line of lines) {
    const key = line.split(';')[0]
    if ((once.get(key)?.length ?? 0) < line.length) once.set(key, line)
  }
  return [...once.values()]
}

// What UpdateItem can give back, from the simulator's own table, so a reader can count without a second read
export function returnsOf(part) {
  const list = must(/"UpdateItem": \{([^}]*)\}/.exec(part), 'what UpdateItem returns')[1]
  return [...list.matchAll(/"(\w+)"/g)].map((m) => m[1]).filter((word) => word !== 'NONE')
}

// What one `kv(name)` table does: its calls, the calls it refuses with the judge's reason, and the size of an item
export function kvLimits({ client, values }) {
  const table = must(/_METHOD = \{([^}]*)\}/.exec(client), '_METHOD')[1]
  const calls = must([...table.matchAll(/:\s*"(\w+)"/g)].map((m) => m[1]), 'the kv calls')
  const refused = [...client.matchAll(new RegExp(`raise _refused\\(${QUOTED},\\s*(${QUOTED})\\)`, 'g'))].map((m) => textOf(m[1]))
  const size = must(/^MAX_ITEM_BYTES = (\d+) \* 1024$/m.exec(values), 'MAX_ITEM_BYTES')
  return { calls, refused, itemKb: Number(size[1]), transactions: calls.some((c) => c.startsWith('transact')) }
}

// the three lists from a checkout of the API
export function canUse(apiDir) {
  const read = (file) => readFileSync(join(apiDir, RUNTIME, file), 'utf8')
  return {
    imports: importsOf(read('sandbox/imports.py')),
    sql: sqlRefusals({ lex: read('parts/sql_lex.py'), schema: read('parts/sql_schema.py'), statement: read('parts/sql_statement.py') }),
    kv: { ...kvLimits({ client: read('clients/kv.py'), values: read('parts/kv_values.py') }), returns: returnsOf(read('parts/kv.py')) },
  }
}
