// Why this file: the canvas and the code screen become the one drawing the judge engine takes. Pure, so it is tested in Node
import { parse } from 'yaml'
import { counts, isPassed, partOf, runsCode } from './parts.js'

export const NAME = /^[A-Za-z][A-Za-z0-9_]{0,29}$/
// What the judge's code already means, so a part must not be called so
const TAKEN = new Set(['web', 'router', 'fail', 'now', 'call', 'together', 'True', 'False', 'None', 'Exception', 'TryAgain'])

// a label a reader typed as a name for code: "Short links" is ShortLinks
export const nameFrom = (label) =>
  String(label ?? '')
    .split(/[^A-Za-z0-9_]+/)
    .filter(Boolean)
    .map((word) => word[0].toUpperCase() + word.slice(1))
    .join('')
    .replace(/^[^A-Za-z]+/, '')
    .slice(0, 30)

// node id -> its name in code, for the parts the engine runs; two parts never share one
export function namesOf(doc, catalog) {
  const names = new Map()
  const used = new Set(TAKEN)
  for (const node of doc.nodes) {
    const part = partOf(catalog, node.component)
    if (!part) continue
    const wanted = nameFrom(node.label) || part.name
    let name = wanted
    for (let n = 2; used.has(name); n++) name = `${wanted}${n}`
    used.add(name)
    names.set(node.id, name)
  }
  return names
}

// the parts a part reaches; one that only passes requests on is looked through
function targetsOf(doc, catalog, id, seen = new Set()) {
  return doc.edges
    .filter((edge) => edge.from === id && !seen.has(edge.to))
    .flatMap(({ to }) => {
      seen.add(to)
      const node = doc.nodes.find((n) => n.id === to)
      return !node ? [] : isPassed(catalog, node.component) ? targetsOf(doc, catalog, to, seen) : [to]
    })
}

const settingsOf = (part, given, names) =>
  Object.fromEntries(
    part.settings
      .filter((setting) => counts(setting, given))
      .map(({ key, kind }) => [key, kind === 'part' ? names.get(given?.[key]) : given?.[key]])
      .filter(([, value]) => value !== undefined && value !== null && value !== ''),
  )

// Why asked: with nothing drawn, the last verdict and its parts' names belong to a design that is not there
export const isEmptyDesign = (doc, catalog) => doc.nodes.every((node) => isPassed(catalog, node.component))

// Why here: the judge takes one of each and said so only later, after the second was added, named and wired. Per part type:
// [what the page says, what the judge says of the same drawing, which must not be said twice]
const ONE_ONLY = {
  load_balancer: ['load balancer', 'Load balancer'],
  cache: ['cache', 'cache part'],
  cdn: ['CDN', 'cache part'],
  sql_database: ['SQL database', 'sql_database part'],
  document_database: ['document database', 'document_database part'],
}

// { drawing, problems: [{ id, line, words }] }; `id` is the part a problem belongs to, null for the whole drawing
export function toDrawing({ doc, bench, catalog }) {
  const names = namesOf(doc, catalog)
  const problems = []
  const boxes = {}
  const arrows = {}
  const code = {}
  const own = doc.nodes.filter((node) => !isPassed(catalog, node.component))
  const balancer = own.find((node) => partOf(catalog, node.component)?.type === 'load_balancer')
  const had = new Set()
  for (const node of own) {
    const part = partOf(catalog, node.component)
    const one = ONE_ONLY[part?.type]
    if (one && had.has(part.type)) problems.push({ id: node.id, line: 0, words: `Only one ${one[0]} is supported yet. Delete this one.`, instead: `Only one ${one[1]} is supported yet` })
    had.add(part?.type)
    if (!part) {
      problems.push({ id: node.id, line: 0, words: `The judge can't run ${catalog.byId.get(node.component)?.title ?? 'this part'} yet. Use another part here.` })
      continue
    }
    const name = names.get(node.id)
    const box = { type: part.type, ...settingsOf(part, bench.settings[node.id], names) }
    let to = targetsOf(doc, catalog, node.id).filter((id) => names.has(id))
    const text = bench.code[node.id] ?? ''
    if (runsCode(part)) code[name] = text
    if (part.file) {
      let value = null
      try {
        value = parse(text, { version: '1.2' })
      } catch (error) {
        problems.push({ id: node.id, line: error.linePos?.[0]?.line ?? 1, words: String(error.message).split(' at line')[0] })
      }
      if (part.file === 'tables' && value) box.tables = value
      if (part.file === 'rules') {
        const files = to.filter((id) => boxesType(doc, catalog, id) === 's3')
        const web = balancer ? names.get(balancer.id) : 'web'
        const rules = Array.isArray(value) ? value : []
        arrows[name] = rules.map((rule) => ({ to: web, ...rule }))
        for (const id of files) if (!rules.some((rule) => rule?.to === names.get(id))) arrows[name].push({ to: names.get(id), path: `/${names.get(id).toLowerCase()}/*` })
        if (!rules.some((rule) => rule?.path === '/*')) arrows[name].push({ to: web, path: '/*' })
      }
    }
    boxes[name] = box
    // Why none from these: a balancer finds the web servers itself, a CDN's are its rules, and a store calls nobody
    if (part.type === 'load_balancer' || part.type === 'cdn') continue
    // an arrow to the balancer or to the CDN's front door says nothing the engine needs, except where code clears the CDN's copies
    to = to.filter((id) => boxesType(doc, catalog, id) !== 'load_balancer')
    // functions reached over the web are called by customers, not by each other
    if (runsCode(part)) to = to.filter((id) => !['lambda', 'server'].includes(boxesType(doc, catalog, id)))
    if (to.length) arrows[name] = to.map((id) => names.get(id))
  }
  return { drawing: { boxes, arrows, code }, names, problems }
}
const boxesType = (doc, catalog, id) => partOf(catalog, doc.nodes.find((n) => n.id === id)?.component)?.type

// the browser's findings first, then the judge's, without those the browser already said in its own words
export const withJudge = (own, found) => [...own, ...found.filter((one) => !own.some((mine) => mine.instead === one.words.replace(/\.$/, '')))]

// What the judge says about a drawing ("Api line 12 (together): words") by the part it speaks of
export function placeOf(text, names) {
  const [, place, line, words] = /^([^:]*?)(?: line (\d+))?(?: \([^)]*\))?: ([\s\S]*)$/.exec(text) ?? [null, '', '', text]
  const first = place.split(/[ .]/)[0]
  const id = [...names].find(([, name]) => name === first)?.[0] ?? null
  const said = id ? words : place && !/^(drawing|boxes|arrows|steps|code)$/.test(place) ? `${place}: ${words}` : words
  // the canvas calls them parts
  // Why the list's name: "a load_balancer part" named a thing that nobody finds in the list of parts
  const plain = said.replace(/\bbox(es)?\b/g, (_, many) => (many ? 'parts' : 'part')).replace(/\bload_balancer (?:part|box)\b/g, 'Load balancer')
  return { id, line: Number(line) || 0, words: plain.slice(0, 1).toUpperCase() + plain.slice(1) }
}

// Why the line, or with none the whole code: a finding is about the text it was made for
const textAt = (made, { id, line }) => {
  const code = made.drawing.code?.[made.names.get(id)]
  return line ? code?.split('\n')[line - 1] : code
}
// the parts, their settings and tables, and the arrows: what every file is read against
const shapeOf = ({ drawing }) => JSON.stringify([drawing.boxes, drawing.arrows])
// a finding of the judge with what it was made for
export const madeFor = (one, made) => ({ ...one, was: textAt(made, one), shape: shapeOf(made) })

// The findings that may stay until the judge answers again. Why none after a change of a part, a table or an arrow:
// the repair may be in another file than the one the finding names, and an error that was put right must not stay
export function stillTrue(found, made) {
  const shape = shapeOf(made)
  return found.filter((one) => one.shape === shape && textAt(made, one) === one.was).map(({ was, shape: _, ...one }) => one)
}

// New names in every file. Why only whole words that are used as a part: "Orders" in a text stays. `names` maps old to new, all at once
export function renamed(code, names) {
  if (!names.size) return code
  const words = new RegExp(`(?<![\\w."'])(${[...names.keys()].join('|')})(?=\\s*\\.)`, 'g')
  // a settings file names another part only as its second queue
  const second = new RegExp(`(?<=^then:[ ]*)(${[...names.keys()].join('|')})(?=[ ]*(?:#|$))`, 'gm')
  const next = (word) => names.get(word)
  return Object.fromEntries(Object.entries(code).map(([id, text]) => [id, text.replace(words, next).replace(second, next)]))
}
