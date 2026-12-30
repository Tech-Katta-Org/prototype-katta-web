// Why this file: nobody should face an empty file. Each address of the problem starts as a handler that can be run
import { runsCode, partOf } from './parts.js'

const PLAIN = { string: 'text', integer: 'whole number', number: 'number', boolean: 'true or false' }
const typeOf = (type) => PLAIN[type] ?? type.replace(/^list of (\w+)$/, (_, one) => `list of ${PLAIN[one] ?? one}s`)

// Python's own words can't be parameters: the judge reads from_ as from
const PYTHON = new Set('from in is not and or if else for while class def return pass import as with try except finally global lambda None True False'.split(' '))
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

// one address as a handler; what it takes, answers and refuses stands above the line to write
export function handler(e) {
  const fields = e.request ?? []
  const names = [...new Set([...[...e.path.matchAll(/\{(\w+)\}/g)].map((m) => m[1]), ...fields.filter((f) => f.where !== 'header').map((f) => f.name.split('.')[0].replace('[]', ''))])]
  const notes = fields.filter((f) => f.where === 'body' || f.where === 'query').map((f) => noted(`${f.name}: ${typeOf(f.type)}${f.optional ? ', may be missing (None)' : ''}${f.limits?.length ? `, ${f.limits.join(', ')}` : ''}`))
  const answer = (e.response?.rows ?? []).filter((r) => r.where === 'body' && !/[.[]/.test(r.name)).map((r) => `"${r.name}": ...`)
  const status = e.response?.status ?? 200
  const lines = [
    `@router.${e.method.toLowerCase()}("${e.path}"${status === 200 ? '' : `, status_code=${status}`})`,
    `def ${handlerName(e)}(${names.map(argument).join(', ')}):`,
    ...notes,
    ...(e.errors ?? []).map((x) => noted(`fail(${x.status}, "${x.code}") when ${x.when}`)),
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
const TIMED = `@on_timer
def every_few_minutes():
    return
`
const TABLES = `# Each table has columns (text or number) and a key of one or two columns.
# unique: no two rows may have the same. index: fast to search by.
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
# - {path: "/items/*", keep_for: 5}
[]
`

const SENDERS = ['sqs', 'sns', 'stream', 'event_bus', 's3', 'workflow']
const feedsOf = ({ node, doc, catalog }) => doc.edges.filter((e) => e.to === node.id).map((e) => partOf(catalog, doc.nodes.find((n) => n.id === e.from)?.component)?.type)
// a starting text that nothing would run yet: every address has its code elsewhere, and no part sends messages here
export const isIdle = (given, text) => text === QUEUED && !feedsOf(given).some((type) => SENDERS.includes(type))

// The first text of a part's file. `written` are the texts of the other files, so that no address is offered twice
export function starterOf({ node, doc, catalog, endpoints, written }) {
  const part = partOf(catalog, node.component)
  if (part?.file === 'tables') return TABLES
  if (part?.file === 'rules') return RULES
  if (!runsCode(part)) return ''
  const feeds = feedsOf({ node, doc, catalog })
  if (feeds.includes('schedule')) return TIMED
  if (feeds.some((type) => SENDERS.includes(type))) return QUEUED
  const all = written.join('\n')
  const open = endpoints.filter((e) => !all.includes(`@router.${e.method.toLowerCase()}("${e.path}"`))
  return open.length ? `${open.map(handler).join('\n\n\n')}\n` : QUEUED
}

// a file nobody has typed in may be made anew when the drawing changes
export const untouched = (text, start) => !text || text.trim() === start?.trim()
