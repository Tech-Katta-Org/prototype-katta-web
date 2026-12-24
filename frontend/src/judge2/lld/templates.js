// templates: what a new file starts from, by the kind of its part (21-JUDGE-REWRITE.md section 4; formats in 24-FORMATS.md). Pure.
// What differs for a part drawn as a cloud service comes in as `cloud` (the API's drawingNotes(..).start, from judge2/lld/cloud/starter.js): no cloud is
// named here, so another cloud needs no change in this file.
// Why every template builds as it is: a reader's first Run must report their own work, never a mistake in our starting text
// (test/unit/lld-code-templates.test.mjs builds each one with the real judge).

// The call a code file makes for each kind of part it has an arrow to (the clients of katta); a kind not listed is called over HTTP
const CLIENT = { 'sql-database': 'sql', 'wide-column-database': 'cql', cache: 'redis', queue: 'queue', 'event-stream': 'stream', pubsub: 'topic', 'key-value-store': 'kv', 'document-database': 'docs', 'object-storage': 'blob', 'search-engine': 'search' }
// What code may call with http() (clients/http.py HTTP_KINDS: a function is reached through a gateway, never by name), and what a front part may send on to
const CALLABLE = new Set(['server', 'load-balancer', 'api-gateway', 'cdn', 'waf', 'external-service'])
const FORWARD = new Set([...CALLABLE, 'function'])
const COMPUTE = new Set(['server', 'function'])

// The name a call uses for the thing inside a part (a table, a topic, a bucket): the part's own name. Why a bucket differs: real bucket names are 3 to 63
// letters, digits and hyphens, never `_`, and the judge refuses any other
export const innerName = (p) => {
  // Why the longer name: a key-value table's name is 3 characters or more
  if (p.block === 'key-value-store' && p.stem.length < 3) return `${p.stem}_table`
  if (p.block !== 'object-storage') return p.stem
  const name = p.stem.replace(/_/g, '-')
  return name.length < 3 ? `${name}-files` : name
}

// The client of one connected part by the generic katta client, or null when code cannot call it
const generic = (p) => {
  const call = CLIENT[p.block] || (CALLABLE.has(p.block) ? 'http' : null)
  // Why docs picks the collection: docs("x") is the database when a part is called x, and only its collection x has the calls (api notes.js)
  return call && { module: 'katta', names: [call], line: `${p.stem} = ${call}("${p.name}")${call === 'docs' ? `["${p.name}"]` : ''}` }
}

// One client per connected part: its cloud library's where it has one, else katta's. Why the variable is the part's name: one glance ties each call to a
// box on the canvas
const clients = (outgoing, cloud) => outgoing.map((p) => cloud?.clients[p.stem] ?? generic(p)).filter(Boolean)

// `from X import a, b`, one line a module, katta's first. Why merged: a file may call generic and cloud parts
const imports = (made, katta = []) => {
  const modules = new Map([['katta', [...katta]]])
  for (const { module, names } of made) modules.set(module, [...(modules.get(module) || []), ...names])
  return [...modules].filter(([, names]) => names.length).map(([module, names]) => `from ${module} import ${[...new Set(names)].join(', ')}`)
}

const PY_TYPE = { string: 'str', integer: 'int', number: 'float', boolean: 'bool', object: 'dict', list: 'list' }
const typed = (name, shape) => `${name}: ${PY_TYPE[shape?.type] || 'str'}${shape?.optional ? ' | None = None' : ''}`
// "Open a link" -> "open_a_link", a Python name for the handler
const handlerName = (e) => String(e.title || `${e.method} ${e.path}`).toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').replace(/^(\d)/, '_$1')
// "CreateLinkBody" for the request body of "Create a link"
const modelName = (e) => `${handlerName(e).split('_').filter(Boolean).map((w) => w[0].toUpperCase() + w.slice(1)).join('')}Body`

// A JSON value as Python writes it, on one line. Why cut: a page of rows as an example hides the function under it; the whole example is on the Problem tab
const EXAMPLE_MAX = 160
const python = (v) => {
  if (v === null || v === undefined) return 'None'
  if (v === true) return 'True'
  if (v === false) return 'False'
  if (Array.isArray(v)) return `[${v.map(python).join(', ')}]`
  if (typeof v === 'object') return `{${Object.entries(v).map(([k, x]) => `${JSON.stringify(k)}: ${python(x)}`).join(', ')}}`
  return JSON.stringify(v)
}
const example = (v) => {
  const text = python(v)
  return text.length > EXAMPLE_MAX ? `${text.slice(0, EXAMPLE_MAX)} ...` : text
}
// Why: the words come from problem.yaml, and a quote or a backslash in them must not end the docstring or change its text
const inDocstring = (line) => line.replace(/\\/g, '\\\\').replace(/"""/g, "'''")

// What a handler takes, gives back and refuses, inside it as a docstring: what LeetCode puts beside its signature. Why the first success example: it shows the
// shape of both sides at a glance
// `refuse` writes an error as this file's kind of code makes it
const docstring = (e, refuse = (x) => `fail(${x.status}, "${x.code}")`) => {
  const shown = (e.examples || []).find((x) => x.response?.status < 300)
  const lines = [`${e.title || `${e.method} ${e.path}`}.`]
  if (shown) {
    const { path = {}, query = {}, body } = shown.request || {}
    const given = [...Object.entries({ ...path, ...query }).map(([n, v]) => `${n} = ${example(v)}`), ...(body === undefined ? [] : [`body = ${example(body)}`])]
    lines.push('', 'Example', `  Input:  ${given.join(', ') || 'nothing'}`, `  Return: ${example(shown.response.body)}`)
  }
  if ((e.errors || []).length) lines.push('', 'Errors', ...e.errors.map((x) => `  ${refuse(x)}${x.when ? `  when ${x.when}` : ''}`))
  if (lines.length === 1) return [`    """${inDocstring(lines[0])}"""`]
  return [`    """${inDocstring(lines[0])}`, ...lines.slice(1).map((l) => (l ? `    ${inDocstring(l)}` : '')), '    """']
}

// Why: a field of the description may be called `from`, which no parameter or class field can be; such a file would not compile. Why ASCII only: the
// description's names are, and reading any other one by its text works too
const PY_WORDS = new Set('False None True and as assert async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield'.split(' '))
const isName = (n) => /^[A-Za-z_]\w*$/.test(n) && !PY_WORDS.has(n)
const why = (n) => (PY_WORDS.has(n) ? `"${n}" is a word of Python` : `"${n}" is not a name Python allows`)

// The fields of an object body that a class cannot declare: [{ name, optional }]
const unnameable = (e) => (e.request?.body?.type === 'object' ? Object.entries(e.request.body.fields || {}).filter(([n]) => !isName(n)).map(([name, s]) => ({ name, optional: Boolean(s?.optional) })) : [])
// Path and query values that cannot be parameters: [{ name, where (the request's attribute), optional }]
const fromRequest = (e) => [['path_params', e.request?.path_params], ['query_params', e.request?.query]].flatMap(
  ([where, all]) => Object.entries(all || {}).filter(([n]) => !isName(n)).map(([name, s]) => ({ name, where, optional: Boolean(s?.optional) })),
)

// Why .get for an optional one: [] would fail a valid request that leaves it out
const readAs = ({ name, optional }) => (optional ? `.get(${JSON.stringify(name)})` : `[${JSON.stringify(name)}]`)

// One empty route handler, with the parameters main.py will have checked. Why `pass`: an empty handler is "not written", never a wrong answer
const route = (e) => {
  const request = e.request || {}
  const named = ([n]) => isName(n)
  const params = Object.entries(request.path_params || {}).filter(named).map(([n, s]) => typed(n, s))
  // Why a plain dict then: the class cannot declare the field
  const odd = unnameable(e)
  const body = request.body?.type === 'object' && !odd.length ? modelName(e) : request.body ? 'dict' : null
  if (body) params.push(`body: ${body}`)
  const asked = fromRequest(e)
  // Why query values last: a parameter with a default may not stand before one without
  const query = [...(asked.length ? ['request: Request'] : []), ...Object.entries(request.query || {}).filter(named).map(([n, s]) => typed(n, s))]
  query.sort((a, b) => Number(a.includes('=')) - Number(b.includes('=')))
  params.push(...query)
  const status = e.response?.status && e.response.status !== 200 ? `, status_code=${e.response.status}` : ''
  // Why said in the file: the reader sees a value of the description that is missing from the signature, and must learn where it is
  const notes = [
    ...odd.map((x) => `# ${why(x.name)}, so the body comes as a dict: read it as body${readAs(x)}.`),
    ...asked.map((x) => `# ${why(x.name)}, so it is no parameter: read it as request.${x.where}${readAs(x)}.`),
  ]
  return [
    ...notes,
    `@router.${e.method.toLowerCase()}("${e.path}"${status})`,
    `def ${handlerName(e)}(${params.join(', ')})${e.response?.body?.type === 'object' ? ' -> dict' : ''}:`,
    ...docstring(e),
    '    pass',
  ].join('\n')
}

// The body as a class, checked before the handler runs. Why only for object bodies: other bodies arrive as a plain dict
const bodyModel = (e) => {
  const body = e.request?.body
  if (body?.type !== 'object' || !body.fields || unnameable(e).length) return null
  const fields = Object.entries(body.fields).sort(([, a], [, b]) => Number(Boolean(a.optional)) - Number(Boolean(b.optional)))
  return [`# The body of ${e.method} ${e.path}, checked before your code runs.`, `class ${modelName(e)}(BaseModel):`, ...fields.map(([n, s]) => `    ${typed(n, s)}`)].join('\n')
}

const server = ({ stem, outgoing, serves, problem, cloud }) => {
  const endpoints = (problem.endpoints || []).filter((e) => serves.includes(`${e.method} ${e.path}`))
  const made = clients(outgoing, cloud)
  const models = endpoints.map(bodyModel).filter(Boolean)
  const head = [
    `# ${stem}.py: the handlers this server runs. Copies are set on the canvas.`,
    ...imports(made, ['APIRouter', ...(models.length ? ['BaseModel'] : []), 'HTTPException', ...(endpoints.some((e) => fromRequest(e).length) ? ['Request'] : [])]),
    '',
    'router = APIRouter()',
    ...made.map((c) => c.line),
  ].join('\n')
  // Why made for the reader: every refusal of the description has this one body, and the line that raises it is long to remember
  const fail = endpoints.some((e) => (e.errors || []).length) ? [['# Ends the request with an error of the description, e.g. fail(404, "not_found")', 'def fail(status, code):', '    raise HTTPException(status, detail={"error": code})'].join('\n')] : []
  const rest = [...fail, ...models, ...endpoints.map(route)]
  if (!endpoints.length) rest.push('# This server serves no endpoint yet (the Serves list on the canvas).')
  return `${[head, ...rest].join('\n\n\n')}\n`
}

// A function or a worker: one handler the runtime calls. Why the message class is imported: a worker reading a cloud queue is handed that library's
// message only when its file imports the library
const handlerFile = (first, signature) => ({ stem, outgoing, cloud }) => {
  const made = clients(outgoing, cloud)
  const message = cloud?.worker
  const lines = imports(message ? [...made, { module: message.module, names: [message.type] }] : made)
  const head = [`# ${stem}.py: ${first}`, ...lines, ...(made.length ? ['', ...made.map((c) => c.line)] : [])].join('\n')
  return `${head}\n\n\n${signature(message)}\n    pass\n`
}

// A function part drawn as a cloud's function app: one declared function per route and feed, the app as `cloud.app` says it
const appFile = ({ stem, outgoing, cloud }) => {
  const { app } = cloud
  const made = clients(outgoing, cloud)
  // Why the clients before the app: a part called "app" must not take the app's place
  const head = [`# ${stem}.py: the functions of this app. One runs for each route or feed it has.`, ...imports(made), app.imports, '', ...made.map((c) => c.line), app.setup].join('\n')
  const taken = new Set()
  // Why numbered: an app refuses two functions of one name
  const unique = (name) => {
    let out = name
    for (let n = 2; taken.has(out); n += 1) out = `${name}_${n}`
    taken.add(out)
    return out
  }
  // Why one shape for routes, feeds and the timer: the row says the decorator and what is handed, this writes the empty function
  const one = (f) => [
    f.decorator,
    `def ${unique(f.endpoint ? handlerName(f.endpoint) : f.name)}(${f.param})${f.returns ? ` -> ${f.returns}` : ''}:`,
    // Why the plain answer and not fail(): each cloud's functions answer with a response class of their own
    ...(f.endpoint ? docstring(f.endpoint, (x) => `answer ${x.status} with {"error": "${x.code}"}`) : []),
    '    pass',
  ].join('\n')
  const functions = [...app.routes, ...app.feeds, ...(app.timer ? [app.timer] : [])].map(one)
  if (!functions.length) functions.push('# Nothing calls this app yet: draw an arrow to it on the canvas.')
  return `${[head, ...functions].join('\n\n\n')}\n`
}

const yaml = (stem, first, lines) => `# ${stem}.yaml: ${first}\n${lines.join('\n')}\n`

// A stream job: the runtime hands `transform` each record and `write` each window of its rows. Why two functions already there: the file does not build
// without both
const pipeline = ({ stem, outgoing, cloud }) => {
  const made = clients(outgoing, cloud)
  const head = [`# ${stem}.py: a job that reads records. Copies are set on the canvas.`, ...imports(made), ...(made.length ? ['', ...made.map((c) => c.line)] : [])].join('\n')
  return `${head}\n\n\ndef transform(record):\n    pass\n\n\ndef write(window_start, rows):\n    pass\n`
}

// Why its own head: `#` is no comment in SQL or CQL, so a table file headed by it would not build
const TABLES = { 'sql-database': 'sql', 'wide-column-database': 'cql', 'data-warehouse': 'sql' }
const cloudSettings = ({ stem, block, cloud: { settings } }) => (TABLES[block] ? `-- ${stem}.${TABLES[block]}: ${settings.about}\n${settings.lines.join('\n')}\n` : yaml(stem, settings.about, settings.lines))

// How a settings file names a part it sends to. Why the queue's own name: a queue is looked up by it, and a part with a second queue has no other
const targetName = (p) => (p.block === 'queue' ? p.name : p.stem)

// The first connected part that serves the endpoint, else the first connected part
const targetFor = (parts, key, servesOf) => (parts.find((p) => servesOf(p.stem).includes(key)) || parts[0])?.stem
const behind = (outgoing) => {
  const compute = outgoing.filter((p) => COMPUTE.has(p.block))
  return compute.length ? compute : outgoing.filter((p) => FORWARD.has(p.block))
}

const balancer = ({ stem, outgoing, problem, servesOf }) => {
  const targets = behind(outgoing)
  if (!targets.length) {
    return yaml(stem, 'draw an arrow to a server, then add a rule that forwards to it.', ['load_balancer:', '  rules:', '    - fixed_response: { status: 503, body: "no server" }', '  target_groups: {}'])
  }
  const rules = []
  const used = new Set()
  if (targets.length > 1) {
    for (const e of problem.endpoints || []) {
      const to = targetFor(targets, `${e.method} ${e.path}`, servesOf)
      used.add(to)
      rules.push(`    - match: { method: ${e.method}, path: "${e.path.replace(/\{[^}]+\}/g, '*')}" }`, `      forward_to: ${to}`)
    }
  }
  used.add(targets[0].stem)
  rules.push(`    - forward_to: ${targets[0].stem}`)
  return yaml(stem, 'where the balancer sends each request. The first rule that matches wins.', ['load_balancer:', '  rules:', ...rules, '  target_groups:', ...[...used].map((t) => `    ${t}: {}`)])
}

const gateway = ({ stem, outgoing, problem, servesOf }) => {
  const targets = behind(outgoing)
  const routes = targets.length ? (problem.endpoints || []).flatMap((e) => [`    - route: "${e.method} ${e.path}"`, `      target: ${targetFor(targets, `${e.method} ${e.path}`, servesOf)}`]) : []
  return yaml(stem, 'which part each route goes to.', ['api_gateway:', ...(routes.length ? ['  routes:', ...routes] : ['  routes: []'])])
}

const KINDS = {
  server,
  function: handlerFile('this function runs once for each event. Its limits are set on the canvas.', () => 'def handler(event, context=None):'),
  'data-pipeline': pipeline,
  worker: handlerFile('called for each message. Return to delete it; raise to get it again.', (message) => `def on_message(msg${message ? `: ${message.type}` : ''}):`),
  'sql-database': ({ stem }) => [
    `-- ${stem}.sql: the tables of this database. Write CREATE TABLE and CREATE INDEX only.`,
    '-- Tables start empty. Replicas and shards are set on the canvas.',
    '-- Example:',
    '-- CREATE TABLE items (',
    '--     id          TEXT        PRIMARY KEY,',
    '--     created_at  TIMESTAMPTZ NOT NULL DEFAULT now()',
    '-- );',
  ].join('\n') + '\n',
  'wide-column-database': ({ stem }) => [
    `-- ${stem}.cql: the tables of this database. Write CREATE TABLE only.`,
    '-- Example:',
    '-- CREATE TABLE messages (room_id text, sent_at timestamp, body text, PRIMARY KEY (room_id, sent_at));',
  ].join('\n') + '\n',
  cache: ({ stem }) => yaml(stem, 'cache settings. Nodes are set on the canvas.', ['maxmemory: 1gb', '# allkeys-lru evicts any key; volatile-lru only keys that expire.', 'maxmemory-policy: allkeys-lru']),
  queue: ({ stem, name }) => yaml(stem, 'queue settings. The visibility timeout must be longer than your slowest handler.', ['queues:', `  ${name}:`, '    visibility_timeout_seconds: 30', '    dead_letter:', `      queue: ${name}_dlq`, '      max_receive_count: 3', `  ${name}_dlq: {}`]),
  pubsub: ({ stem, name, outgoing }) => {
    const to = outgoing.filter((p) => p.block === 'queue' || p.block === 'function')
    return yaml(stem, 'topics and who receives each message.', ['topics:', `  ${name}:`, ...(to.length ? ['    subscriptions:', ...to.map((p) => `      - to: ${targetName(p)}`)] : ['    subscriptions: []'])])
  },
  'event-stream': ({ stem, name }) => yaml(stem, 'stream topics. Partitions are set on the canvas.', ['topics:', `  ${name}:`, '    retention_hours: 24']),
  'key-value-store': ({ stem, name }) => yaml(stem, 'key-value tables. Partitions are set on the canvas.', ['tables:', `  ${name}:`, '    partition_key: {name: id, type: S}', '    # sort_key: {name: created_at, type: N}', '    # ttl_attribute: expires_at']),
  'document-database': ({ stem, name }) => yaml(stem, 'collections and their indexes.', ['collections:', `  ${name}: {}`, '  # items:', '  #   indexes:', '  #     - keys: {user: 1, created: -1}']),
  'object-storage': ({ stem, name }) => yaml(stem, 'buckets.', ['buckets:', `  ${name}:`, '    versioning: false']),
  'search-engine': ({ stem, name }) => yaml(stem, 'search indexes. Nodes and replicas are set on the canvas.', ['indexes:', `  ${name}:`, '    fields:', '      name: {type: text}']),
  scheduler: ({ stem, outgoing }) => yaml(stem, 'when to call what (cron, UTC).', [
    'schedules: {}', '# schedules:', '#   nightly:', '#     cron: "0 3 * * *"', `#     target: ${outgoing[0] ? targetName(outgoing[0]) : 'a_part_with_an_arrow'}`, '#     payload: {job: nightly}',
  ]),
  // Why the rate limit from the drawing: it is the one choice of the design this file has a setting for, so the file starts from it
  'external-service': ({ stem, props }) => yaml(stem, 'an outside service the judge plays. List the calls your code makes to it.', ['outside_service:', `  name: ${stem}`, '  endpoints:', '    - route: "GET /status"', '      success: { status: 200, body: { status: string } }', ...(props?.rateLimit > 0 ? [`  rate_limit: { requests_per_second: ${props.rateLimit} }`] : [])]),
  'load-balancer': balancer,
  'api-gateway': gateway,
  cdn: ({ stem, outgoing }) => {
    const to = behind(outgoing)[0]?.stem || outgoing[0]?.stem
    return yaml(stem, 'what the CDN keeps, and for how long. It keeps nothing until a behaviour says so.', ['cdn:', `  origin: ${to || 'none'}`, '  behaviors:', '    - path: "*"', '      cache: false'])
  },
  waf: ({ stem }) => yaml(stem, 'firewall rules, top to bottom.', ['waf:', '  mode: prevention', '  default_action: allow', '  rules: []']),
  dns: ({ stem, outgoing }) => {
    const to = outgoing[0]?.stem
    return yaml(stem, 'names that point to parts.', ['dns:', '  zone: example.test', ...(to ? ['  records:', '    - name: api', '      type: ALIAS', `      target: ${to}`, '      ttl_seconds: 60'] : ['  records: []'])])
  },
}

// ctx: { stem, name (what a call names inside it), block, problem (problem.yaml), serves, servesOf(stem), outgoing, incoming: [{ stem, block, name }],
// cloud (drawingNotes(..).start(stem), absent without the notes), props (the part's settings in the drawing) }
export const templateOf = (ctx) => {
  if (ctx.cloud?.app) return appFile(ctx)
  if (ctx.cloud?.settings) return cloudSettings(ctx)
  // Why the bare head: a kind with no template here gets its text from the API's notes; without them it must still be a file that builds
  return KINDS[ctx.block]?.(ctx) ?? `# ${ctx.stem}.yaml\n`
}
