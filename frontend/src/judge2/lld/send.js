// send: the pure rules of the "Send a request" panel (21-JUDGE-REWRITE.md section 5): the request the reader edits, the request main.py gets, and what
// a reply shows. SendPanel.jsx only draws; useLldSend.js holds the state.
import { WORDS } from './kinds.js'

// What the reader typed into the request box: { args } for a JSON object, else { error } in plain words. Why checked here: a typo must not start Python
export const parseArgs = (text) => {
  let v
  try {
    v = JSON.parse(text)
  } catch {
    return { error: 'The request is not valid JSON. Write it like {"path": {"code": "abc"}}.' }
  }
  if (v === null || typeof v !== 'object' || Array.isArray(v)) return { error: 'The request must be an object, like {"path": {"code": "abc"}}.' }
  return { args: v }
}

// The colour class of a status: 2xx good, 3xx plain, 4xx a warning (the reader's request or the problem's own error), 5xx bad. The number is shown too,
// so nothing is told by colour alone
export const statusTone = (status) => (status >= 500 ? 'bad' : status >= 400 ? 'warn' : status >= 300 ? 'info' : status >= 200 ? 'ok' : 'muted')

// How an endpoint is named everywhere: the description's method and path
export const endpointKey = (e) => `${e.method} ${e.path}`

// The request a reader starts from: the description's example that succeeds, else its first one, as text they can edit
export const exampleRequest = (endpoint) => {
  const examples = endpoint.examples || []
  const chosen = examples.find((x) => x.response?.status === endpoint.response?.status) || examples[0]
  return JSON.stringify(chosen?.request || {}, null, 2)
}

const PARTS = ['path', 'query', 'body', 'headers']
const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v)

// The edited text as the request main.py gets: { send } or { error }. Why the first caller is named: the request must come in where that app's arrow
// points. The types are not checked here: main.py refuses a wrong one, which is part of what the reader tries out
export const buildSend = (endpoint, text) => {
  const { args, error } = parseArgs(text)
  if (error) return { error }
  const unknown = Object.keys(args).find((k) => !PARTS.includes(k))
  if (unknown) return { error: `"${unknown}" is not part of a request. Use path, query, body and headers.` }
  const bad = ['path', 'query', 'headers'].find((k) => args[k] !== undefined && !isObject(args[k]))
  if (bad) return { error: `"${bad}" must be an object, like {"name": "value"}.` }
  let path = endpoint.path
  const given = args.path || {}
  const names = [...endpoint.path.matchAll(/\{([^}]+)\}/g)].map((m) => m[1])
  for (const name of names) {
    const value = given[name]
    if (value === undefined || value === null || value === '') return { error: `Give a value for "${name}" under "path".` }
    path = path.replace(`{${name}}`, encodeURIComponent(String(value)))
  }
  const extra = Object.keys(given).find((k) => !names.includes(k))
  if (extra) return { error: `The path of this request has no "${extra}".` }
  const send = { method: endpoint.method, path, caller: endpoint.called_by?.[0] }
  if (args.query) send.query = args.query
  if (args.headers) send.headers = args.headers
  if (args.body !== undefined) send.body = args.body
  return { send }
}

// The parts one request went through, in order, one row each. Why main.py has no copy number: there is one front door
export const pathRows = (trace) =>
  (trace?.hops || []).map((hop) => ({
    part: hop.part === 'main.py' ? hop.part : `${hop.part}#${hop.copy}`,
    operation: WORDS.get(hop.operation) ?? hop.operation,
    outcome: hop.outcome,
    sql: hop.detail?.sql || null,
    failed: Boolean(trace.error) && hop.outcome === trace.error.kind,
  }))

// A body as readable text, cut. Why cut: a response may be 1 MB, which the page must not try to draw
export const prettyBody = (body, limit = 4000) => {
  if (body === undefined || body === null || body === '') return '(empty)'
  const text = typeof body === 'string' ? body : JSON.stringify(body, null, 2)
  return text.length > limit ? `${text.slice(0, limit)}\n… (cut)` : text
}

// What a reply says about the data it met. Why said: the reader must never read an answer from an empty system as one about the data they sent before.
// `before`: a successful send stands in the kept world; `changed`: the files or drawing differ from it; `reset`: the reader asked for empty data.
export const freshNote = ({ rebuilt, before, changed, reset }) => {
  if (!rebuilt) return null
  if (reset) return 'Data was reset: this request met an empty system.'
  if (!before) return null
  return changed
    ? 'Your files or drawing changed, so this started a fresh system. Data from earlier sends is gone.'
    : 'Python was restarted, so this started a fresh system. Data from earlier sends is gone.'
}
