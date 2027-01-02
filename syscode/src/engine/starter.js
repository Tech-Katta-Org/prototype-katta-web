// Why this file: nobody should face an empty file. Each address of the problem starts as a handler that can be run
import { isPassed, runsCode, partOf } from './parts.js'

const PLAIN = { string: 'text', integer: 'whole number', number: 'number', boolean: 'true or false' }
const typeOf = (type) => PLAIN[type] ?? type.replace(/^list of (\w+)$/, (_, one) => `list of ${PLAIN[one] ?? one}s`)

// Why said at the field: what comes in the address reaches the code as text, and `first < 0` failed every first Run.
// Why whole() and not int(): int() of a bad text is an error, so a caller's typo would answer 500
const AS_TEXT = { integer: (name) => `comes as text: whole(${name}) makes it a number, or None`, number: () => 'comes as text, not as a number', boolean: () => 'comes as the text "true" or "false"' }
const inAddress = (f) => (f.where === 'query' || f.where === 'path') && AS_TEXT[f.type]

// Python's own words can't be parameters: the judge reads from_ as from
const PYTHON = new Set('False None True and as assert async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield'.split(' '))
export const argument = (name) => (PYTHON.has(name) ? `${name}_` : name)

const handlerName = (e) => {
  const words = (e.title || e.key).toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').replace(/^(?=\d)/, 'do_')
  return PYTHON.has(words) ? `${words}_` : words
}

// Why cut: the editor does not wrap, and a rule half out of sight is not read
const noted = (text) => {
  const lines = ['']
  for (const word of text.split(' ')) {
    if (lines.at(-1).length + word.length > 74) lines.push('  ')
    lines[lines.length - 1] += `${lines.at(-1).trim() ? ' ' : ''}${word}`
  }
  return lines.map((line) => `    # ${line}`).join('\n')
}

// a rule that says which of two errors answers
const ORDER = /\bin (this )?order\b|is checked before|\bboth\b.+\bapply\b/i

// Why sorted by the rules: the comments listed the errors one way and a rule named another order of checks.
// Only the errors a rule names change places; `rules` are the ones of the whole problem
export function errorsInOrder(e, rules = []) {
  let errors = e.errors ?? []
  for (const rule of [...(e.rules ?? []), ...rules].filter((one) => ORDER.test(one))) {
    const at = (code) => rule.search(new RegExp(`(?<![a-z_])${code}(?![a-z_])`))
    // "if both apply, the answer is b": b is the one checked first, wherever it stands
    const wins = /the answer is `?([a-z_]+)/.exec(rule)?.[1]
    const place = (x) => (x.code === wins ? -1 : at(x.code))
    const named = errors.filter((x) => at(x.code) >= 0).sort((a, b) => place(a) - place(b))
    let next = 0
    errors = errors.map((x) => (at(x.code) >= 0 ? named[next++] : x))
  }
  return errors
}

// one address as a handler; what it takes, answers and refuses stands above the line to write
export function handler(e, rules) {
  const fields = e.request ?? []
  const names = [...new Set([...[...e.path.matchAll(/\{(\w+)\}/g)].map((m) => m[1]), ...fields.filter((f) => f.where !== 'header').map((f) => f.name.split('.')[0].replace('[]', ''))])]
  const notes = fields.filter((f) => f.where === 'body' || f.where === 'query' || inAddress(f)).map((f) => noted(`${f.name}: ${typeOf(f.type)}${f.optional ? ', may be missing (None)' : ''}${f.limits?.length ? `, ${f.limits.join(', ')}` : ''}${inAddress(f) ? `; ${AS_TEXT[f.type](argument(f.name))}` : ''}`))
  const answer = (e.response?.rows ?? []).filter((r) => r.where === 'body' && !/[.[]/.test(r.name)).map((r) => `"${r.name}": ...`)
  const status = e.response?.status ?? 200
  const lines = [
    `@router.${e.method.toLowerCase()}("${e.path}"${status === 200 ? '' : `, status_code=${status}`})`,
    `def ${handlerName(e)}(${names.map(argument).join(', ')}):`,
    ...notes,
    ...errorsInOrder(e, rules).map((x) => noted(`fail(${x.status}, "${x.code}") when ${x.when}`)),
    noted(`return {${answer.join(', ')}}`),
    '    fail(500, "not_written")',
  ]
  return lines.join('\n')
}

const QUEUED = `@on_message
def work(id):
    # Runs once for each message; its fields are the parameters.
    # A message can come twice. An error, or raise TryAgain, brings it back later.
    return
`
// Why its own: nothing said what a step of a workflow looks like, and a solver gave the part up
const STEP = `@on_message
def step(id):
    # One step of the workflow; the parameters are the fields that were sent to it.
    # When it ends, the next step runs. After an error the workflow ends, unless its
    # "Tries of a step" is more than 1: so many tries a step has, the first one too.
    return
`
// Why the number: "brings it back later" was read as for ever, and the work of a file was lost
const FILED = `@on_file
def take_it(key):
    # Runs for each file that is saved; key is its name. The same one can come twice.
    # An error is tried again twice, after 1 and 2 minutes, and then no more.
    return
`
const TIMED = `@on_timer
def every_few_minutes():
    return
`
const TABLES = `# Each table has columns (text, number, integer or bigint) and a key of one or two columns.
# If you need three, join two values into one column.
# integer is a whole number: one divided by another drops the rest, as in PostgreSQL.
# unique: no two rows may have the same; [a, b] is each of the two alone, [[a, b]] is the pair.
# index: fast to search by.
items:
  columns: {id: text, name: text, count: number}
  key: id
# votes:
#   columns: {poll: text, person: text, choice: text, ticket: text}
#   key: [poll, person]
#   unique: [ticket]
#   index: [[poll, choice]]
`
const RULES = `# Which paths the CDN answers itself, and for how many seconds. The first that fits is taken; all else goes to your code
# The query (?after=20) and cookies are left out of the copy's name, so all get one answer, unless key names them
# - {path: "/items/*", keep_for: 5}
# - {path: "/pages/*", keep_for: 5, key: [query]}
# To a bucket instead of your code, for every request with that path, also those that write:
# - {path: "/pictures/*", to: Files}
[]
`

const SENDERS = ['sqs', 'sns', 'stream', 'event_bus', 's3', 'workflow']
const feedsOf = ({ node, doc, catalog }) => doc.edges.filter((e) => e.to === node.id).map((e) => partOf(catalog, doc.nodes.find((n) => n.id === e.from)?.component)?.type)
// whether a text has the handler of an address
export const holds = (text, e) => text.includes(`@router.${e.method.toLowerCase()}("${e.path}"`)

// a starting text that nothing would run yet: every address has its code elsewhere, and no part sends messages here
export const isIdle = (given, text) => text === QUEUED && !feedsOf(given).some((type) => SENDERS.includes(type))

// parts a request from a caller goes through before it reaches code
const onTheWay = (catalog, component) => isPassed(catalog, component) || ['load_balancer', 'cdn'].includes(partOf(catalog, component)?.type)

// The callers that point at a part, straight or through a gateway, a balancer or a CDN: their ids
export function callersOf({ node, doc, catalog }) {
  const found = new Set()
  for (const client of doc.nodes.filter((n) => n.app)) {
    const seen = new Set([client.id])
    const visit = (id) => {
      for (const { from, to } of doc.edges) {
        if (from !== id || seen.has(to)) continue
        seen.add(to)
        if (to === node.id) found.add(client.app)
        else if (onTheWay(catalog, doc.nodes.find((n) => n.id === to)?.component)) visit(to)
      }
    }
    visit(client.id)
  }
  return found
}

// an address that one of these callers asks for
export const calledBy = (e, callers) => (e.calledById ?? []).some((id) => callers.has(id))

// Why before any text is made: the first function took every address, also the ones whose caller points at another.
// Address -> the first function that a caller of it points at and whose text is still ours to write
export function takersOf({ doc, catalog, endpoints, touched }) {
  const takers = new Map()
  for (const node of doc.nodes) {
    const given = { node, doc, catalog }
    if (touched[node.id] !== undefined || !runsCode(partOf(catalog, node.component)) || feedsOf(given).some((type) => type === 'schedule' || SENDERS.includes(type))) continue
    const callers = callersOf(given)
    for (const e of endpoints) if (!takers.has(e) && calledBy(e, callers)) takers.set(e, node.id)
  }
  return takers
}

// The first text of a part's file. `written` are the texts of the other files, so that no address is offered twice.
// `takers` holds the addresses that wait for a certain function; the others go to the first that asks
export function starterOf({ node, doc, catalog, endpoints, rules, written, takers = new Map() }) {
  const part = partOf(catalog, node.component)
  if (part?.file === 'tables') return TABLES
  if (part?.file === 'rules') return RULES
  if (!runsCode(part)) return ''
  const feeds = feedsOf({ node, doc, catalog })
  if (feeds.includes('schedule')) return TIMED
  // Why only alone: with a queue beside it one handler serves both, and the queue's text says more
  if (feeds.every((type) => !SENDERS.includes(type) || type === 'workflow') && feeds.includes('workflow')) return STEP
  if (feeds.every((type) => !SENDERS.includes(type) || type === 's3') && feeds.includes('s3')) return FILED
  if (feeds.some((type) => SENDERS.includes(type))) return QUEUED
  const all = written.join('\n')
  const open = endpoints.filter((e) => !holds(all, e) && (takers.get(e) ?? node.id) === node.id)
  return open.length ? `${open.map((e) => handler(e, rules)).join('\n\n\n')}\n` : QUEUED
}

// a file nobody has typed in may be made anew when the drawing changes
export const untouched = (text, start) => !text || text.trim() === start?.trim()
