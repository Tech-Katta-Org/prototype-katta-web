// Why this file: which files the code screen shows for a drawing, and what is in them. Pure, so it is tested in Node
import { setNodeLabel } from '@renovate/canvas/doc.js'
import { namesOf, toDrawing } from './drawing.js'
import { fileOf, partOf } from './parts.js'
import { starterOf } from './starter.js'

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

// The same with each table of a SQL database on its own, as code writes it: Db.items.read(key)
export const usableOf = (id, drawing, names) =>
  reachOf(id, drawing, names).flatMap((one) => {
    const tables = Object.keys(drawing.boxes[one.name].tables ?? {})
    return tables.length ? tables.map((table) => ({ name: `${one.name}.${table}`, type: one.type })) : [one]
  })

// { files: [{ id, name, label, kind, syntax, text, start, touched }], made }; `made` is toDrawing's answer with the starting texts filled in
export function readBench({ doc, bench, catalog, endpoints }) {
  const names = namesOf(doc, catalog)
  const nodes = doc.nodes.filter((node) => names.has(node.id) && fileOf(partOf(catalog, node.component)))
  const typed = nodes.filter((node) => bench.code[node.id] !== undefined)
  const written = typed.map((node) => bench.code[node.id])
  const starts = new Map()
  // Why the untouched ones last: a starting text offers only the addresses that no file has yet
  for (const node of nodes) {
    if (bench.code[node.id] !== undefined) continue
    const start = starterOf({ node, doc, catalog, endpoints, written })
    starts.set(node.id, start)
    written.push(start)
  }
  const files = nodes.map((node) => {
    const kind = fileOf(partOf(catalog, node.component))
    const name = names.get(node.id)
    const touched = bench.code[node.id] !== undefined
    const label = kind === 'code' ? `${name}.py` : `${name} ${kind}`
    return { id: node.id, name, label, kind, syntax: kind === 'code' ? 'python' : 'yaml', text: touched ? bench.code[node.id] : starts.get(node.id), touched }
  })
  const code = Object.fromEntries(files.map((file) => [file.id, file.text]))
  return { files, made: toDrawing({ doc, bench: { code, settings: bench.settings }, catalog }) }
}

const STORES = '(?:read|save|change|add|take|delete|read_many|read_total)'
// What the code asks for and the drawing does not have yet: [{ id, line, words, fix }].
// `fix` is { arrow: [from, to] } or { part: name, from }, so that one press puts it right
export function wanted(files, drawing, names) {
  const ids = new Map([...names].map(([id, name]) => [name, id]))
  return files
    .filter((file) => file.kind === 'code')
    .flatMap((file) => {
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
            : [{ id: file.id, line: at + 1, words: `Your design has no part called ${name}.`, fix: { part: name, from: file.id } }]
        })
      })
    })
}
