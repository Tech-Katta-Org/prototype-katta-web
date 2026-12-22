// describe: turns a parsed problems2 `problem.yaml` (21-JUDGE-REWRITE.md section 3) into what the problem page draws: the story as blocks, the callers, the
// traffic, and every endpoint with its request, response, errors and examples as plain rows and texts. Pure, so it is unit-tested without a browser, and it is
// run once per problem (load.js keeps the result), never per render. It reads the description only: neither judge's own files come near it.

// Why a small reader and not a markdown library: the story uses paragraphs, `- ` bullets (a bullet may wrap onto indented lines), numbered items and the three
// inline marks that Blocks already draws; the content is plain text by decision (Blocks.jsx), so nothing is ever injected as HTML.
export const storyBlocks = (text) => {
  const blocks = []
  let para = []
  let list = null
  const flushPara = () => {
    if (para.length) blocks.push({ t: 'p', x: para.join(' ') })
    para = []
  }
  const flushList = () => {
    if (list) blocks.push({ t: 'list', ordered: list.ordered, items: list.items })
    list = null
  }
  for (const raw of String(text || '').split('\n')) {
    const line = raw.trimEnd()
    const item = /^(?:[-*]|\d+[.)])\s+(.*)$/.exec(line)
    if (!line.trim()) {
      flushPara()
      flushList()
    } else if (item) {
      flushPara()
      const ordered = /^\d/.test(line)
      // a bullet of the other kind starts a new list instead of joining this one
      if (list && list.ordered !== ordered) flushList()
      list = list || { ordered, items: [] }
      list.items.push(item[1])
    } else if (list && /^\s/.test(raw)) {
      // an indented line continues the bullet above it
      list.items[list.items.length - 1] += ` ${line.trim()}`
    } else {
      flushList()
      para.push(line.trim())
    }
  }
  flushPara()
  flushList()
  return blocks
}

// "4 to 16 characters", "at most 2048 characters", "1 to 365", "one of a, b": the limits of one shape in words.
// Why words: the reader must not decode a regular expression to know the limit, though the pattern is still shown for the exact rule.
const span = (min, max, unit) => {
  const u = unit ? ` ${unit}` : ''
  if (min !== undefined && max !== undefined) return `${min} to ${max}${u}`
  if (min !== undefined) return `at least ${min}${u}`
  if (max !== undefined) return `at most ${max}${u}`
  return ''
}
export const limitsOf = (shape) => {
  const out = []
  const push = (t) => t && out.push(t)
  push(span(shape.min_length, shape.max_length, 'characters'))
  push(span(shape.min, shape.max, ''))
  push(span(shape.min_items, shape.max_items, 'items'))
  if (Array.isArray(shape.enum)) push(`one of ${shape.enum.join(', ')}`)
  if (shape.pattern) push(`pattern ${shape.pattern}`)
  return out
}

// The name of a shape's type for the table: a list says what it holds ("list of string")
const typeOf = (shape) => (shape.type === 'list' && shape.items ? `list of ${shape.items.type}` : shape.type)

// One shape as table rows, nested fields as dotted names (`address.city`, a list's items as `tags[]`). `where` is path, query or body.
// Why flat rows: a table reads on the narrow problem panel, and a deep shape stays one row per field.
export const shapeRows = (shape, where, name = '') => {
  if (!shape || typeof shape !== 'object') return []
  const rows = []
  const isWhole = name === ''
  // a body that is an object is shown as its fields; any other whole body gets one row
  if (!(isWhole && shape.type === 'object')) {
    rows.push({ where, name: name || '(whole body)', type: typeOf(shape), optional: shape.optional === true, limits: limitsOf(shape), description: shape.description || '' })
  }
  if (shape.type === 'object' && shape.fields) {
    for (const [key, sub] of Object.entries(shape.fields)) rows.push(...shapeRows(sub, where, name ? `${name}.${key}` : key))
  } else if (shape.type === 'list' && shape.items && shape.items.type === 'object' && shape.items.fields) {
    // Why the item's fields and not the item: "links: list of object" already says what it holds, so a second row for `links[]` would add nothing
    for (const [key, sub] of Object.entries(shape.items.fields)) rows.push(...shapeRows(sub, where, `${name || '(body)'}[].${key}`))
  }
  return rows
}

// The request of one endpoint as rows: path parameters, then query, then body. An empty list means the endpoint takes nothing.
export const requestRows = (request) => {
  const r = request || {}
  const rows = []
  for (const [where, group] of [['path', r.path_params], ['query', r.query]]) {
    for (const [name, shape] of Object.entries(group || {})) rows.push(...shapeRows(shape, where, name))
  }
  if (r.body) rows.push(...shapeRows(r.body, 'body'))
  return rows
}

// A JSON value as the page prints it: two-space indent, so a body reads as the example in the plan
const json = (v) => JSON.stringify(v, null, 2)

// One example as two texts: the request line (path parameters filled in, query added, the body below it) and the response (status, then the body).
// Why built here: the reader sees the call exactly as a client would write it, and the page does not rebuild the text on every render.
export const exampleTexts = (endpoint, example) => {
  const req = example.request || {}
  const path = endpoint.path.replace(/\{(\w+)\}/g, (whole, key) => (req.path && Object.hasOwn(req.path, key) ? encodeURIComponent(String(req.path[key])) : whole))
  const query = req.query && Object.keys(req.query).length ? `?${new URLSearchParams(Object.entries(req.query).map(([k, v]) => [k, String(v)])).toString()}` : ''
  const request = `${endpoint.method} ${path}${query}${req.body !== undefined ? `\n${json(req.body)}` : ''}`
  const res = example.response || {}
  const response = `${res.status}${res.body !== undefined ? `\n${json(res.body)}` : ''}`
  return { name: example.name || '', request, response }
}

// Requests a second at the peak for a share of the traffic: whole requests, never below one for an endpoint that has any share
const rate = (peak, share) => (share > 0 ? Math.max(1, Math.round(peak * share)) : 0)

// The share as a percentage that keeps one decimal only when it needs it ("99 %", "0.5 %"). Why two figures below 0.1 %: a few hot rows among crores must
// not read as "0 %"
const percent = (share) => {
  const v = share * 100
  return `${v > 0 && v < 0.1 ? Number(v.toPrecision(2)) : Number(v.toFixed(1))} %`
}

// One endpoint as the page needs it
const describeEndpoint = (ep, callerName, peak) => ({
  key: `${ep.method} ${ep.path}`,
  title: ep.title,
  method: ep.method,
  path: ep.path,
  calledBy: (ep.called_by || []).map((id) => callerName.get(id) || id),
  // Why the ids too: the page names callers for the reader, but the Serves list and the starting canvas need the problem's own caller ids (a client part's `app`)
  calledById: ep.called_by || [],
  share: percent(ep.traffic_share),
  rps: rate(peak, ep.traffic_share),
  p99Ms: ep.target && ep.target.p99_ms,
  safeToRetry: ep.safe_to_retry === true,
  request: requestRows(ep.request),
  response: { status: ep.response && ep.response.status, rows: shapeRows(ep.response && ep.response.body, 'body') },
  errors: (ep.errors || []).map((e) => ({ status: e.status, code: e.code, when: e.when })),
  examples: (ep.examples || []).map((x) => exampleTexts(ep, x)),
  rules: ep.rules || [],
  work: ep.work_per_request || [],
})

// The whole description. Why only these keys: the page shows what a reader needs to draw the design (21 section 2); the schema's other fields stay unread here.
export const describeProblem = (spec) => {
  const callerName = new Map((spec.callers || []).map((c) => [c.id, c.name]))
  const peak = spec.traffic && spec.traffic.peak_rps
  return {
    slug: spec.slug,
    title: spec.title,
    story: storyBlocks(spec.story),
    callers: (spec.callers || []).map((c) => ({ id: c.id, name: c.name, description: c.description || '' })),
    traffic: { peakRps: peak, note: (spec.traffic && spec.traffic.note) || '' },
    data: {
      horizonDays: spec.data && spec.data.horizon_days,
      entities: ((spec.data && spec.data.entities) || []).map((e) => ({ name: e.name, recordBytes: e.record_bytes, initialRecords: e.initial_records, growthPerDay: e.growth_per_day, note: e.note || '' })),
    },
    // `even`: the "popular" keys take no more than their own share, so there is nothing hot to say (100 % of keys taking 100 % is no skew)
    skew: spec.key_skew ? { topPercent: percent(spec.key_skew.top_fraction), shareText: percent(spec.key_skew.top_share), even: spec.key_skew.top_share <= spec.key_skew.top_fraction, note: spec.key_skew.note || '' } : null,
    targets: spec.targets ? { maxErrorPercent: percent(spec.targets.max_error_rate), recoverWithinS: spec.targets.recover_within_s } : null,
    caps: spec.caps || null,
    rules: spec.rules || [],
    endpoints: (spec.endpoints || []).map((ep) => describeEndpoint(ep, callerName, peak)),
  }
}

// The judge-file-shaped stand-in the page's starting canvas reads (problem/kit.js): one caller per entry of the description, each with its title. Why a stand-in and
// not a second kit: the kit lays one Client part per caller, set to that caller's id, and it only needs callers' ids and titles; `traffic` is present (and empty) so the
// Client card hides the old per-client request settings, which the new judge ignores (the traffic is the problem's). It has no `http` on a function, so the old code
// screen never offers itself, and no tests or externals, so nothing of the old judge is consulted.
// `sizeCaps` (the problem's caps in the judge's size names) and `unitRates` are for the part card; `caps` names the two the copy and replica buttons ask by.
export const callerFile = (description) => ({
  slug: description.slug,
  clients: description.callers.map((c) => ({ id: c.id, title: c.name })),
  functions: description.callers.map((c) => ({ name: c.id, client: c.id })),
  traffic: {},
  sizeCaps: description.caps || null,
  unitRates: description.unitRates || null,
  caps: description.caps ? { instances: description.caps.copies, replicas: description.caps.replicas } : null,
})
