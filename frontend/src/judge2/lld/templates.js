// templates: what a new file starts from, by the kind of its part (21-JUDGE-REWRITE.md section 4; formats in 24-FORMATS.md). Pure.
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

// The imports and one client per connected part. Why the variable is the part's name: one glance ties each call to a box on the canvas
const clients = (outgoing) => {
  const made = outgoing
    .map((p) => ({ stem: p.stem, name: innerName(p), call: CLIENT[p.block] || (CALLABLE.has(p.block) ? 'http' : null) }))
    .filter((p) => p.call)
  // Why docs picks the collection: docs("x") is the database when a part is called x, and only its collection x has the calls (api notes.js)
  return { names: [...new Set(made.map((p) => p.call))], lines: made.map((p) => `${p.stem} = ${p.call}("${p.name}")${p.call === 'docs' ? `["${p.name}"]` : ''}`) }
}

const PY_TYPE = { string: 'str', integer: 'int', number: 'float', boolean: 'bool', object: 'dict', list: 'list' }
const typed = (name, shape) => `${name}: ${PY_TYPE[shape?.type] || 'str'}${shape?.optional ? ' | None = None' : ''}`
// "Open a link" -> "open_a_link", a Python name for the handler
const handlerName = (e) => String(e.title || `${e.method} ${e.path}`).toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').replace(/^(\d)/, '_$1')
// "CreateLinkBody" for the request body of "Create a link"
const modelName = (e) => `${handlerName(e).split('_').filter(Boolean).map((w) => w[0].toUpperCase() + w.slice(1)).join('')}Body`

// One empty route handler, with the parameters main.py will have checked. Why `pass`: an empty handler is "not written", never a wrong answer
const route = (e) => {
  const request = e.request || {}
  const params = Object.entries(request.path_params || {}).map(([n, s]) => typed(n, s))
  const body = request.body?.type === 'object' ? modelName(e) : request.body ? 'dict' : null
  if (body) params.push(`body: ${body}`)
  // Why query values last: a parameter with a default may not stand before one without
  const query = Object.entries(request.query || {}).map(([n, s]) => typed(n, s))
  query.sort((a, b) => Number(a.includes('=')) - Number(b.includes('=')))
  params.push(...query)
  const status = e.response?.status && e.response.status !== 200 ? `, status_code=${e.response.status}` : ''
  const errors = (e.errors || []).map((x) => `${x.status} ${x.code}`).join(', ')
  return [
    `# ${e.method} ${e.path}: answers ${e.response?.status ?? 200}${errors ? `, or ${errors}` : ''}.`,
    `@router.${e.method.toLowerCase()}("${e.path}"${status})`,
    `def ${handlerName(e)}(${params.join(', ')}):`,
    '    pass',
  ].join('\n')
}

// The body as a class, checked before the handler runs. Why only for object bodies: other bodies arrive as a plain dict
const bodyModel = (e) => {
  const body = e.request?.body
  if (body?.type !== 'object' || !body.fields) return null
  const fields = Object.entries(body.fields).sort(([, a], [, b]) => Number(Boolean(a.optional)) - Number(Boolean(b.optional)))
  return [`# The body of ${e.method} ${e.path}, checked before your code runs.`, `class ${modelName(e)}(BaseModel):`, ...fields.map(([n, s]) => `    ${typed(n, s)}`)].join('\n')
}

const server = ({ stem, outgoing, serves, problem }) => {
  const endpoints = (problem.endpoints || []).filter((e) => serves.includes(`${e.method} ${e.path}`))
  const { names, lines } = clients(outgoing)
  const models = endpoints.map(bodyModel).filter(Boolean)
  const imports = ['APIRouter', ...(models.length ? ['BaseModel'] : []), 'HTTPException', ...names]
  const head = [
    `# ${stem}.py: the handlers this server runs. Copies are set on the canvas.`,
    '# A refusal is: raise HTTPException(404, detail={"error": "not_found"})',
    `from katta import ${imports.join(', ')}`,
    '',
    'router = APIRouter()',
    ...lines,
  ].join('\n')
  const rest = [...models, ...endpoints.map(route)]
  if (!endpoints.length) rest.push('# This server serves no endpoint yet (the Serves list on the canvas).')
  return `${[head, ...rest].join('\n\n\n')}\n`
}

// A function or a worker: one handler the runtime calls
const handlerFile = (first, signature) => ({ stem, outgoing }) => {
  const { names, lines } = clients(outgoing)
  const head = [`# ${stem}.py: ${first}`, ...(names.length ? [`from katta import ${names.join(', ')}`, '', ...lines] : [])].join('\n')
  return `${head}\n\n\n${signature}\n    pass\n`
}

const yaml = (stem, first, lines) => `# ${stem}.yaml: ${first}\n${lines.join('\n')}\n`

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
  function: handlerFile('this function runs once for each event. Its limits are set on the canvas.', 'def handler(event, context=None):'),
  worker: handlerFile('called for each message. Return to delete it; raise to get it again.', 'def on_message(msg):'),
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
  queue: ({ stem }) => yaml(stem, 'queue settings. The visibility timeout must be longer than your slowest handler.', ['queues:', `  ${stem}:`, '    visibility_timeout_seconds: 30', '    dead_letter:', `      queue: ${stem}_dlq`, '      max_receive_count: 3', `  ${stem}_dlq: {}`]),
  pubsub: ({ stem, outgoing }) => {
    const to = outgoing.filter((p) => p.block === 'queue' || p.block === 'function')
    return yaml(stem, 'topics and who receives each message.', ['topics:', `  ${stem}:`, ...(to.length ? ['    subscriptions:', ...to.map((p) => `      - to: ${p.stem}`)] : ['    subscriptions: []'])])
  },
  'event-stream': ({ stem }) => yaml(stem, 'stream topics. Partitions are set on the canvas.', ['topics:', `  ${stem}:`, '    retention_hours: 24']),
  'key-value-store': ({ stem }) => yaml(stem, 'key-value tables. Partitions are set on the canvas.', ['tables:', `  ${innerName({ stem, block: 'key-value-store' })}:`, '    partition_key: {name: id, type: S}', '    # sort_key: {name: created_at, type: N}', '    # ttl_attribute: expires_at']),
  'document-database': ({ stem }) => yaml(stem, 'collections and their indexes.', ['collections:', `  ${stem}: {}`, '  # items:', '  #   indexes:', '  #     - keys: {user: 1, created: -1}']),
  'object-storage': ({ stem }) => yaml(stem, 'buckets.', ['buckets:', `  ${innerName({ stem, block: 'object-storage' })}:`, '    versioning: false']),
  'search-engine': ({ stem }) => yaml(stem, 'search indexes. Nodes and replicas are set on the canvas.', ['indexes:', `  ${stem}:`, '    fields:', '      name: {type: text}']),
  scheduler: ({ stem, outgoing }) => yaml(stem, 'when to call what (cron, UTC).', [
    'schedules: {}', '# schedules:', '#   nightly:', '#     cron: "0 3 * * *"', `#     target: ${outgoing[0]?.stem || 'a_part_with_an_arrow'}`, '#     payload: {job: nightly}',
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

// ctx: { stem, block, problem (problem.yaml), serves, servesOf(stem), outgoing, incoming: [{ stem, block }], props (the part's settings in the drawing) }
export const templateOf = (ctx) => KINDS[ctx.block](ctx)
