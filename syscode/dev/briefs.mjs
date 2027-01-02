// Why this file: the page's short words (content/briefs) are typed by hand, so the build holds every example against the description it stands for
import { existsSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

export const BRIEFS = fileURLToPath(new URL('../content/briefs', import.meta.url))
// Why four: the page shows one small story, not a test suite (S24)
const MOST_EXAMPLES = 4
// Why closed lists: a mistyped key would silently drop a sentence or a time step
const KEYS = { sheet: ['brief', 'examples', 'rules', 'company'], company: ['name', 'says', 'call'], example: ['given', 'setup', 'later_days', 'later_seconds', 'clock', 'request', 'response', 'why'] }

const said = (text) => typeof text === 'string' && text.trim() !== ''
const onlyKeys = (what, object, keys, bad) => {
  for (const key of Object.keys(object ?? {})) if (!keys.includes(key)) bad(`${what} has the unknown key "${key}"`)
}

// Why against the whole template: /entries/x and /folders/x/entries must not be taken for one another
export function endpointOf(spec, { method, path }) {
  const bare = String(path).split('?')[0]
  return spec.endpoints.find((e) => e.method === method && new RegExp(`^${e.path.replace(/\{\w+\}/g, '[^/]+')}$`).test(bare))
}

// The values a request sends, by the name of the field, with the shape the description gives each
function sent(endpoint, request) {
  const [path, query] = request.path.split('?')
  const shapes = endpoint.request ?? {}
  const given = path.split('/')
  const pathValues = Object.fromEntries(endpoint.path.split('/').flatMap((part, i) => (part.startsWith('{') ? [[part.slice(1, -1), given[i]]] : [])))
  return [
    ['path', shapes.path_params ?? {}, pathValues],
    ['query', shapes.query ?? {}, Object.fromEntries(new URLSearchParams(query))],
    ['body', shapes.body?.fields ?? {}, request.body ?? {}],
  ]
}

// Why the limits too: the judge's own matcher checks only fields and types, and an example must be a request the service accepts
function limitProblem(shape, value) {
  if (shape.enum && !shape.enum.includes(value)) return `is not one of ${shape.enum.join(', ')}`
  if (shape.pattern && !new RegExp(shape.pattern).test(value)) return 'does not match the pattern'
  if (value.length < shape.min_length || value.length > shape.max_length) return 'has the wrong length'
  if (value < shape.min || value > shape.max) return 'is out of range'
  return ''
}

// Why both directions: a response with a field the description lacks would teach a wrong answer
function unknownFields(shape, value, at, bad) {
  if (shape.type === 'list') value.forEach((item) => unknownFields(shape.items, item, at, bad))
  if (shape.type !== 'object') return
  for (const [name, part] of Object.entries(value)) {
    if (!shape.fields[name]) bad(`${at} has no field "${name}"`)
    else unknownFields(shape.fields[name], part, `${at}.${name}`, bad)
  }
}

// Why: `clock` names a time the service makes and how many seconds after the request it lies; the example test holds it to the judge's clock.
// A field the response does not have, or one that is no number, would never be checked
function checkClock({ clock, response }, at, bad) {
  for (const [name, seconds] of Object.entries(clock ?? {})) {
    if (!name.endsWith('_at') || typeof response?.body?.[name] !== 'number') bad(`${at}: "clock" names "${name}", which is no time of this response given as a number`)
    else if (!Number.isFinite(seconds)) bad(`${at}: "clock" of "${name}" is not a number of seconds`)
  }
}

function checkStep(spec, step, at, shapeProblems, bad) {
  const { request, response } = step
  checkClock(step, at, bad)
  const endpoint = request && endpointOf(spec, request)
  if (!endpoint) return bad(`${at}: no endpoint ${request?.method} ${request?.path}`)
  const status = response?.status
  const success = status === endpoint.response.status
  const errors = (endpoint.errors ?? []).filter((e) => e.status === status)
  if (!success && !errors.length) return bad(`${at}: ${endpoint.method} ${endpoint.path} answers no ${status}`)
  if (success) {
    for (const p of shapeProblems(endpoint.response.body, response.body)) bad(`${at}: response ${p.at} ${p.message}`)
    unknownFields(endpoint.response.body, response.body, `${at}: response body`, bad)
  } else if (!errors.some((e) => e.code === response.body?.error) || Object.keys(response.body).length !== 1) {
    bad(`${at}: a ${status} of this endpoint is {"error": ${errors.map((e) => e.code).join(' or ')}}`)
  }
  for (const [where, shapes, values] of sent(endpoint, request)) {
    for (const name of Object.keys(values)) if (!shapes[name]) bad(`${at}: the request's ${where} has no field "${name}"`)
    // Why not for a 400: that example is there to send what the service refuses
    if (status === 400) continue
    for (const [name, shape] of Object.entries(shapes)) {
      if (values[name] === undefined) {
        if (!shape.optional) bad(`${at}: the request's ${where} lacks "${name}"`)
        continue
      }
      // Why read as a number: path and query values arrive as text, and a number such as a called number is declared an integer
      const value = where !== 'body' && shape.type === 'integer' && /^-?\d+$/.test(values[name]) ? Number(values[name]) : values[name]
      const wrong = shapeProblems(shape, value, name)[0]?.message ?? limitProblem(shape, value)
      if (wrong) bad(`${at}: the request's ${name} ${wrong}`)
    }
  }
}

// Why every fault at once: a writer mends the file in one go
export function checkBrief(slug, sheet, spec, shapeProblems) {
  const faults = []
  const bad = (what) => void faults.push(what)
  onlyKeys('the file', sheet, KEYS.sheet, bad)
  if (!said(sheet?.brief)) bad('brief is empty')
  if (!Array.isArray(sheet?.rules) || !sheet.rules.length || !sheet.rules.every(said)) bad('rules is empty, or holds an empty rule')
  // Why all three: an address without what it answers, or the other way round, is what readers had to guess
  if (sheet?.company) {
    onlyKeys('company', sheet.company, KEYS.company, bad)
    const { name, says, call } = sheet.company
    if (![name, call].every(said) || !Array.isArray(says) || !says.every(said)) bad('company needs a name, what it says and a call')
  }
  const examples = sheet?.examples
  if (!Array.isArray(examples) || !examples.length || examples.length > MOST_EXAMPLES) bad(`examples must be 1 to ${MOST_EXAMPLES}`)
  else {
    examples.forEach((example, i) => {
      const at = `example ${i + 1}`
      onlyKeys(at, example, KEYS.example, bad)
      for (const step of example.setup ?? []) checkStep(spec, step, `${at}, setup`, shapeProblems, bad)
      // Why: a set-up that the page does not tell of would be a hidden step of the story
      if (Boolean(example.setup) !== said(example.given)) bad(`${at}: "setup" and "given" go together`)
      checkStep(spec, example, at, shapeProblems, bad)
    })
  }
  if (faults.length) throw new Error(`content/briefs/${slug}.yaml:\n${faults.join('\n')}`)
  return sheet
}

// Why undefined without a file: that problem keeps the page it had
export function briefOf({ apiDir, slug, problemYaml, parseYaml, dir = BRIEFS }) {
  const file = join(dir, `${slug}.yaml`)
  if (!existsSync(file)) return undefined
  // Why the API's matcher: it is how the judge itself reads a description's shapes
  const { shapeProblems } = createRequire(join(apiDir, 'backend/package.json'))('./judge2/lld/contract/payload.js')
  return checkBrief(slug, parseYaml(readFileSync(file, 'utf8'), `content/briefs/${slug}.yaml`), parseYaml(problemYaml, `${slug}/problem.yaml`), shapeProblems)
}
