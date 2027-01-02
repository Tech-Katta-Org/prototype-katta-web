// Why this file: which files the code screen shows for a drawing, and what is in them. Pure, so it is tested in Node
import { setNodeLabel } from '@renovate/canvas/doc.js'
import { namesOf, toDrawing } from './drawing.js'
import { BY_SERVICE, PARTS, fileOf, partOf } from './parts.js'
import { readSettings, settingsText } from './settingsFile.js'
import { calledBy, callersOf, holds, isIdle, starterOf, takersOf } from './starter.js'
import { BOX_WORDS } from './words.js'

// Why a label for every part: its name in the code and its name on the canvas are then the same word
export function labelled(doc, catalog) {
  if (!doc) return doc
  let next = doc
  for (const [id, name] of namesOf(doc, catalog)) next = setNodeLabel(next, id, name).doc
  return next
}
export const nameOf = (catalog) => (doc, id) => namesOf(doc, catalog).get(id) ?? doc.nodes.find((n) => n.id === id)?.label ?? ''

// The parts a part may use in its code: [{ name, type }]
export function reachOf(id, drawing, names) {
  const own = drawing.arrows[names.get(id)] ?? []
  return own.map((to) => ({ name: to.to ?? to, type: drawing.boxes[to.to ?? to]?.type })).filter((one) => one.type)
}

// The same with what its words depend on: a sorted table, a split counter, and each table of a SQL database on its own, as code writes it: Db.items.read(key)
export const usableOf = (id, drawing, names) =>
  reachOf(id, drawing, names).flatMap((one) => {
    const { tables, sort, split } = drawing.boxes[one.name]
    const listed = Object.entries(tables ?? {})
    if (listed.length) return [...listed.map(([name, table]) => ({ name: `${one.name}.${name}`, type: one.type, table })), { ...one, tables }]
    return [{ ...one, ...(sort && { sort }), ...(split && { split }) }]
  })

// how Python begins that a settings file, a list of tables or CDN rules never does
const PYTHON = /^\s*(?:@\w+[.(]|(?:async )?def \w+\(|import \w|from [\w.]+ import )/
// Why our own words: a beginner typed the function's code into a store's settings and was told "Implicit keys need to be on a single line"
function inWrongFile(problems, files) {
  const code = files.find((file) => file.kind === 'code')
  const typed = files.filter((file) => file.kind !== 'code' && file.touched && file.text.split('\n').some((line) => PYTHON.test(line)))
  const said = typed.map((file) => ({
    id: file.id,
    line: file.text.split('\n').findIndex((line) => PYTHON.test(line)) + 1,
    words: `This is Python, and ${file.label} holds only the ${file.kind} of ${file.name}. Write your code in ${code ? code.label : 'the file of a function or a server'}.`,
  }))
  return [...problems.filter((one) => !typed.some((file) => file.id === one.id)), ...said]
}

// { files: [{ id, name, label, title, kind, syntax, text, touched }], made, settings }. Every part the judge runs has a file, those with code first.
// `made` is toDrawing's answer with the starting texts filled in; `settings` is what holds now, typed in a file or chosen on a card
export function readBench({ doc, bench, catalog, endpoints, rules }) {
  const names = namesOf(doc, catalog)
  const nodes = doc.nodes.filter((node) => names.has(node.id))
  const others = nodes.map((node) => ({ id: node.id, name: names.get(node.id), block: catalog.blockOf(node.component) }))
  const written = nodes.map((node) => bench.code[node.id]).filter((text) => text !== undefined)
  const settings = { ...bench.settings }
  const wrong = []
  const takers = takersOf({ doc, catalog, endpoints, touched: bench.code })
  const files = nodes.map((node) => {
    const { id } = node
    const part = partOf(catalog, node.component)
    const kind = fileOf(part) ?? 'settings'
    const name = names.get(id)
    const title = catalog.byId.get(node.component).title
    const touched = bench.code[id] !== undefined
    let text = bench.code[id]
    if (kind === 'settings' && touched) {
      const read = readSettings({ id, part, text, others })
      settings[id] = read.settings
      wrong.push(...read.problems.map((one) => ({ id, ...one })))
    } else if (kind === 'settings') text = settingsText({ id, part, name, title, given: bench.settings[id], others })
    else if (!touched) {
      // Why `written` grows: a starting text offers only the addresses that no file has yet
      text = starterOf({ node, doc, catalog, endpoints, rules, written, takers })
      written.push(text)
    }
    return { id, name, title, label: `${name}.${kind === 'code' ? 'py' : 'yaml'}`, kind, syntax: kind === 'code' ? 'python' : 'yaml', text, touched, idle: !touched && isIdle({ node, doc, catalog }, text) }
  })
  // for a function that a caller points at and that got no address: which file has the addresses of that caller
  for (const file of files.filter((one) => one.idle)) {
    const callers = callersOf({ node: doc.nodes.find((n) => n.id === file.id), doc, catalog })
    file.held = files
      .filter((other) => other.kind === 'code' && other.id !== file.id)
      .map((other) => ({ label: other.label, addresses: endpoints.filter((e) => calledBy(e, callers) && holds(other.text, e)).map((e) => `${e.method} ${e.path}`) }))
      .filter((one) => one.addresses.length)
  }
  files.sort((a, b) => (b.kind === 'code') - (a.kind === 'code'))
  const code = Object.fromEntries(files.filter((file) => file.kind !== 'settings').map((file) => [file.id, file.text]))
  const made = toDrawing({ doc, bench: { code, settings }, catalog })
  const problems = inWrongFile([...made.problems, ...wrong], files)
  return { files, settings, made: problems.length ? { ...made, problems } : made }
}

// The file "Code" opens when the reader chose none: the code that answers a caller. Why: it opened the settings of a store, where a
// beginner then typed the function's code
export const firstFile = (files, doc, catalog) =>
  files.find((file) => file.kind === 'code' && callersOf({ node: doc.nodes.find((node) => node.id === file.id), doc, catalog }).size) ??
  files.find((file) => file.kind === 'code')

// Which file the code screen shows, pure so that it is tested. `peek`: a file without code, opened for this visit only. `active`: the code file
// picked last, which "Code" comes back to. Why apart: after "Clear drawing" a new store had the id of the old one, and "Code" opened its settings
export const pickedFile = (files, id) => (files.some((one) => one.id === id && one.kind !== 'code') ? { peek: id } : { peek: null, active: id })
// Why `active` only as code: a function picked before "Clear drawing" gave its id to a store, and a reader typed the function's code into its settings
export const shownFileOf = (files, { peek, active, first }) =>
  [peek, active, first].find((id) => files.some((one) => one.id === id && (id !== active || id === peek || one.kind === 'code')))

// Why two texts: a reader whose caller already points at the function needs no queue, but to know where its addresses are
// Why these kinds: each of them starts a function with code
const idleWords = ({ name, label, held }) => {
  if (!held.length) return `Nothing starts ${name} yet. Draw an arrow to it from a queue, a topic, a stream, object storage, an event bus, a workflow or a clock, or write one of the problem's addresses in its file.`
  const where = held.map((one) => `${one.label} already has ${one.addresses.join(' and ')}`).join(', and ')
  return `${name} has no address yet: ${where}. To answer here, move that code to ${label}.`
}

const STORES = '(?:read|save|change|add|take|delete|read_many|read_total|sql)'
// Why ours first and once: the judge says the same about that line, but has no button. A missing part it may also say
// for a later line, in the same words but for the full stop
export function withFound(missing, found) {
  const said = (words) => words.replace(/\.$/, '')
  return [...missing, ...found.filter((one) => !missing.some((own) => (own.id === one.id && own.line === one.line) || said(own.words) === said(one.words)))]
}

// Why: a deleted object storage part was offered back as "Add the table". Each kind with the words code may use on it
const KINDS = Object.entries({ ...PARTS, ...BY_SERVICE }).map(([component, part]) => ({
  component,
  name: part.name,
  words: new Set(part.type === 'sql_database' ? ['sql'] : (BOX_WORDS[part.type] ?? []).map(([word]) => word)),
}))

// The kind of a part that is not there, where the code tells it: by the words used on it, or among those that fit by
// the name a new part of that kind gets. Null where it can't be known
function kindOf(name, code) {
  // forget_after is a setting of a cache only, and no word of its own
  if (new RegExp(`(?<![\\w.])${name}\\.save\\(.*forget_after=`).test(code)) return 'cache'
  const used = [...code.matchAll(new RegExp(`(?<![\\w."'])${name}\\.(\\w+)\\(`, 'g'))].map(([, word]) => word)
  const fit = KINDS.filter((kind) => used.every((word) => kind.words.has(word)))
  return (fit.length === 1 ? fit[0] : fit.find((kind) => kind.name === name.replace(/\d+$/, '')))?.component ?? null
}

// What the code asks for and the drawing does not have yet: [{ id, line, words, fix }].
// `fix` is { arrow: [from, to] } or { part: name, from, kind? }, so that one press puts it right
export function wanted(files, drawing, names) {
  const ids = new Map([...names].map(([id, name]) => [name, id]))
  // every file, as another one may use the word that tells the kind
  const all = files.filter((file) => file.kind === 'code').map((file) => file.text.replace(/#.*$/gm, '')).join('\n')
  return files
    .filter((file) => file.kind === 'code')
    .flatMap((file) => {
      if (file.idle) return [{ id: file.id, line: 0, words: idleWords(file) }]
      const reach = new Set(reachOf(file.id, drawing, names).map((one) => one.name))
      const seen = new Set()
      return file.text.split('\n').flatMap((text, at) => {
        const code = text.replace(/#.*$/, '')
        return [...code.matchAll(new RegExp(`(?<![\\w."'])([A-Z]\\w*)(\\.\\w+)?\\.(\\w+)\\(`, 'g'))].flatMap(([, name, table, word]) => {
          if (seen.has(name) || reach.has(name)) return []
          const id = ids.get(name)
          // a name of the file's own, such as a list in capitals
          if (!id && (new RegExp(`^${name}\\s*=`, 'm').test(file.text) || !new RegExp(`^${STORES}$`).test(word))) return []
          if (id === file.id || (!id && table)) return []
          seen.add(name)
          return id
            ? [{ id: file.id, line: at + 1, words: `There is no arrow from ${file.name} to ${name}.`, fix: { arrow: [file.id, id] } }]
            : [{ id: file.id, line: at + 1, words: `Your design has no part called ${name}.`, fix: { part: name, from: file.id, ...(kindOf(name, all) && { kind: kindOf(name, all) }) } }]
        })
      })
    })
}

// Why said and never in the way: the judge sends the customers' requests to the code whatever the arrows show, so a design
// with none from them passed every test and nobody said so
export function unreached(files, doc, catalog) {
  const reached = new Set(doc.nodes.filter((node) => catalog.blockOf(node.component) === 'client').map((node) => node.id))
  // Why through any part: a gateway, a CDN, a balancer or a queue may all stand on the way
  for (const id of reached) for (const edge of doc.edges) if (edge.from === id) reached.add(edge.to)
  // Why only code with an address in it: that is what a customer asks; a worker behind a queue answers nobody
  return files
    .filter((file) => file.kind === 'code' && /^\s*@router\./m.test(file.text) && !reached.has(file.id))
    .map((file) => ({ id: file.id, line: 0, words: `No arrows lead from a customer to ${file.name}.` }))
}
