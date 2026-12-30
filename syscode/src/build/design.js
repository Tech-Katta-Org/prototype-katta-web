// Why this file: a design is text (YAML, the judge engine's drawing format); this reads it and finds the picture in it. Pure, so it is tested in Node
import { LineCounter, isMap, parseDocument } from 'yaml'

const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value)
const PARTS = ['boxes', 'arrows', 'steps']

// text -> { drawing } or { error: { line, message } }. Only what stops the text from being read: the judge says what is wrong with the design itself
export function readDesign(text) {
  const lines = new LineCounter()
  const doc = parseDocument(text, { lineCounter: lines, prettyErrors: false })
  const fail = (message, at = 0) => ({ error: { line: lines.linePos(at).line || 1, message } })
  const [bad] = doc.errors
  // Why this hint: the braces of a path open a map in YAML, and the parser's own words don't say so
  if (bad) {
    const { line } = lines.linePos(bad.pos[0])
    const hint = /:\s*[A-Z]+ \/[^"']*\{/.test(text.split('\n')[line - 1] ?? '') ? ' Put a path with {...} in quotes: "GET /{code}".' : ''
    return { error: { line, message: `${bad.message.replace(/\.$/, '')}.${hint}` } }
  }
  if (!isMap(doc.contents)) return fail('A design needs three parts: boxes, arrows and steps.')
  let drawing
  try {
    drawing = doc.toJS({ maxAliasCount: 0 })
  } catch {
    return fail('Aliases (*name) can not be used here.')
  }
  const odd = doc.contents.items.find((pair) => !PARTS.includes(pair.key?.value))
  if (odd) return fail(`"${odd.key?.value}" is not a part of a design: boxes, arrows and steps are.`, odd.key?.range?.[0])
  if (!isObject(drawing.boxes) || !Object.keys(drawing.boxes).length) return fail('Name at least one box under "boxes".')
  return { drawing }
}

// what each type is called on the picture, and the colour family it shares with the site's other drawings
export const TYPES = {
  lambda: ['Lambda', 'compute'],
  server: ['Server', 'compute'],
  workflow: ['Step Functions', 'compute'],
  dynamodb: ['DynamoDB', 'durable'],
  sql_database: ['SQL database', 'durable'],
  document_database: ['DocumentDB', 'durable'],
  wide_column: ['Keyspaces', 'durable'],
  s3: ['S3', 'durable'],
  search: ['OpenSearch', 'durable'],
  cache: ['Cache', 'fast'],
  cdn: ['CDN', 'fast'],
  sqs: ['SQS queue', 'message'],
  sns: ['SNS topic', 'message'],
  event_bus: ['Event bus', 'message'],
  stream: ['Stream', 'message'],
  delivery: ['Delivery', 'message'],
  mail: ['Mail', 'message'],
  text_messages: ['Text messages', 'message'],
  load_balancer: ['Load balancer', 'traffic'],
  schedule: ['Schedule', 'operations'],
}
const WEB = /^[A-Z]+ \//
export const CUSTOMERS = ' customers'

// drawing -> { nodes: [{ id, name, what, family, column, row }], edges: [{ from, to }], columns, rows }
export function pictureOf(drawing) {
  const boxes = Object.entries(drawing.boxes).filter(([, box]) => isObject(box))
  const known = new Set(boxes.map(([name]) => name))
  const edges = new Map()
  const link = (from, to) => (known.has(from) || from === CUSTOMERS) && known.has(to) && from !== to && edges.set(`${from}>${to}`, { from, to })
  // a CDN or a load balancer stands before the web functions
  const fronts = boxes.filter(([, box]) => box.type === 'cdn' || box.type === 'load_balancer').map(([name]) => name)
  const door = fronts.find((name) => drawing.boxes[name].type === 'cdn') ?? fronts[0]
  const behind = fronts.find((name) => name !== door) ?? door
  if (door) link(CUSTOMERS, door)
  if (behind !== door) link(door, behind)
  for (const [name, box] of boxes) {
    if (typeof box.starts !== 'string') continue
    link(WEB.test(box.starts) ? (behind ?? CUSTOMERS) : box.starts, name)
  }
  for (const [from, list] of Object.entries(isObject(drawing.arrows) ? drawing.arrows : {})) for (const to of [list].flat()) link(from, isObject(to) ? to.to : to)
  // where a message goes after its last try
  for (const [name, box] of boxes) link(name, box.then)

  // the column is how many arrows a request has passed; what nothing reaches starts a line of its own
  const all = [...edges.values()]
  const column = new Map([[CUSTOMERS, 0]])
  const walk = (from) => {
    const line = [from]
    for (const at of line)
      for (const { from: a, to } of all)
        if (a === at && !column.has(to)) {
          column.set(to, column.get(at) + 1)
          line.push(to)
        }
  }
  walk(CUSTOMERS)
  // Why the ones without an arrow into them first: a schedule or a forgotten box is a beginning
  for (const [name] of [...boxes].sort((a, b) => all.some((e) => e.to === a[0]) - all.some((e) => e.to === b[0])))
    if (!column.has(name)) {
      column.set(name, 1)
      walk(name)
    }

  const nodes = [
    { id: CUSTOMERS, name: 'Customers', what: '', family: 'client' },
    ...boxes.map(([name, box]) => {
      const [what, family] = TYPES[box.type] ?? [String(box.type ?? 'no type'), 'client']
      return { id: name, name, what: WEB.test(box.starts) ? box.starts : what, family }
    }),
  ]
  const columns = []
  for (const node of nodes) (columns[column.get(node.id)] ??= []).push(node)
  // each column in the order of what leads to it, so that fewer arrows cross
  const place = new Map([[CUSTOMERS, 0]])
  columns.forEach((list, c) => {
    const middle = (node) => {
      const from = all.filter((e) => e.to === node.id && column.get(e.from) < c).map((e) => place.get(e.from))
      return from.length ? from.reduce((a, b) => a + b, 0) / from.length : 0
    }
    const order = new Map(list.map((node) => [node, middle(node)]))
    list.sort((a, b) => order.get(a) - order.get(b))
    list.forEach((node, r) => {
      place.set(node.id, r - (list.length - 1) / 2)
      Object.assign(node, { column: c, row: place.get(node.id) })
    })
  })
  return { nodes, edges: all, columns: columns.length, rows: Math.max(...columns.map((list) => list.length)) }
}
