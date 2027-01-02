// Why this file: the other way round from drawing.js. A design of the judge (our solution) becomes a drawing on the canvas with its code
import { stringify } from 'yaml'
import { startingDoc } from '../canvas/start.js'
import { BY_SERVICE, PARTS } from './parts.js'

// Why turned round: two parts can be one type, and the first of the list is the one to draw
const COMPONENT = new Map([...Object.entries(PARTS), ...Object.entries(BY_SERVICE)].map(([component, part]) => [part.type, component]).reverse())
const partOfType = (type) => PARTS[COMPONENT.get(type)] ?? BY_SERVICE[COMPONENT.get(type)]
const ACROSS = 12
const DOWN = 7

// a column for each part: one more than the furthest part that calls it. A way back in a circle is not counted
function columnsOf(ids, edges) {
  const column = new Map()
  const place = (id, on) => {
    if (column.has(id)) return column.get(id)
    if (on.has(id)) return 0
    const callers = edges.filter((e) => e.to === id).map((e) => place(e.from, new Set([...on, id])))
    const at = callers.length ? Math.max(...callers) + 1 : 0
    if (!on.size) column.set(id, at)
    return at
  }
  ids.forEach((id) => place(id, new Set()))
  return column
}

const flow = (value) => stringify(value, { collectionStyle: 'flow', lineWidth: 0 }).trim()

// { doc, code, settings }: what the canvas opens and what the bench holds
export function fromDrawing({ boxes, arrows = {}, code = {} }, callers) {
  const start = startingDoc(callers)
  const names = Object.keys(boxes)
  const ids = new Map(names.map((name, i) => [name, `n${callers.length + 1 + i}`]))
  const types = (name) => boxes[name].type
  const edges = []
  const link = (from, to) => from && to && from !== to && !edges.some((e) => e.from === from && e.to === to) && edges.push({ from, to })
  for (const [name, targets] of Object.entries(arrows)) for (const one of targets) if ((one.to ?? one) !== 'web') link(ids.get(name), ids.get(one.to ?? one))
  // what customers reach: the CDN if there is one, then the balancer, then every part with a web address
  const cdn = names.find((name) => types(name) === 'cdn')
  const balancer = names.find((name) => types(name) === 'load_balancer')
  const web = names.filter((name) => /^@router\./m.test(code[name] ?? ''))
  if (balancer) web.filter((name) => types(name) === 'server').forEach((name) => link(ids.get(balancer), ids.get(name)))
  const doors = balancer ? [balancer, ...web.filter((name) => types(name) !== 'server')] : web
  if (cdn) doors.forEach((name) => link(ids.get(cdn), ids.get(name)))
  for (const client of start.nodes) for (const name of cdn ? [cdn] : doors) link(client.id, ids.get(name))

  const column = columnsOf([...start.nodes.map((n) => n.id), ...ids.values()], edges)
  const rows = new Map()
  for (const id of ids.values()) rows.set(column.get(id), [...(rows.get(column.get(id)) ?? []), id])
  const bench = { code: {}, settings: {} }
  const nodes = names.map((name) => {
    const id = ids.get(name)
    const { type, tables, ...settings } = boxes[name]
    const part = partOfType(type)
    const row = rows.get(column.get(id))
    if (settings.then) settings.then = ids.get(settings.then)
    if (Object.keys(settings).length) bench.settings[id] = settings
    if (name in code) bench.code[id] = code[name]
    if (part.file === 'tables') bench.code[id] = `${Object.entries(tables).map(([table, value]) => `${table}: ${flow(value)}`).join('\n')}\n`
    if (part.file === 'rules') bench.code[id] = `${(arrows[name] ?? []).filter((r) => r.path !== '/*' || r.keep_for).map((r) => `- ${flow(r)}`).join('\n') || '[]'}\n`
    return { id, component: COMPONENT.get(type), pos: [column.get(id) * ACROSS, 0, Math.round((row.indexOf(id) - (row.length - 1) / 2) * DOWN)], label: name }
  })
  return { doc: { ...start, nodes: [...start.nodes, ...nodes], edges }, ...bench }
}

// what a way is made of, by what the judge calls its parts. Why no balancer: it says nothing about how a way differs
const COMPUTE = { lambda: 'Functions', server: 'Servers' }
const KEPT = { dynamodb: ['one table', 'tables'], sql_database: ['an SQL database', 'SQL databases'], sqs: ['a queue', 'queues'], stream: ['a stream', 'streams'], cache: ['a cache', 'caches'], search: ['a search engine', 'search engines'], s3: ['a files box', 'files boxes'], cdn: ['a CDN', 'CDNs'] }

// Why from the parts: "First way" and "Second way" said nothing about what they were
export function wayName(boxes) {
  const types = Object.values(boxes).map((box) => box.type)
  const count = (type) => types.filter((one) => one === type).length
  const words = [
    ...Object.entries(COMPUTE).filter(([type]) => count(type)).map(([, word]) => word),
    ...Object.entries(KEPT).filter(([type]) => count(type)).map(([type, [one, more]]) => (count(type) > 1 ? `${count(type)} ${more}` : one)),
  ]
  const name = words.length > 1 ? `${words.slice(0, -1).join(', ')} and ${words.at(-1)}` : (words[0] ?? 'Parts')
  return capitalFirst(name)
}
const capitalFirst = (text) => text.slice(0, 1).toUpperCase() + text.slice(1)
