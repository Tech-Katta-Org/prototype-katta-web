// Why this file: what the file rail and the file header say, as pure functions tested in Node
import { displayName, isOwnFile, parsePath } from '@renovate/judge2/lld/paths.js'
import { MAIN } from '@renovate/judge2/lld/mainpy.js'
import { byteSize, FILE_LIMITS } from '@renovate/problem/files.js'
import { catalog } from '../canvas/catalog.js'
import { describer } from '../canvas/describe.js'

// Why a pending save is "Saving": "Not saved" is kept for a save that failed or a copy that must be chosen, so it is not on screen at every key
export const saveWords = ({ status, reason }) => (status === 'conflict' || reason ? 'Not saved' : status === 'saved' ? 'Saved' : 'Saving')

const SYNTAX = { py: 'python', cpp: 'cpp', h: 'cpp', yaml: 'yaml', sql: 'sql', cql: 'sql' }
// Why main.py by name: it is made here and has no stored path
export const syntaxOf = (path) => SYNTAX[path === MAIN ? 'py' : parsePath(path)?.ext] ?? 'python'

// Why in words and not a colour: a file that will be lost or refused must be heard and seen by every reader
export function fileState(path, { files, saved, status, reason }, marks) {
  const text = files.files[path]
  if (text !== undefined && byteSize(text) > FILE_LIMITS.fileBytes) return 'Too big to save'
  // Why only after a failure or a conflict: during ordinary typing the next save is 600 ms away
  if (text !== undefined && text !== saved.files[path] && (reason || status === 'conflict')) return 'Not saved'
  return marks.some((mark) => mark.path === path) ? 'Has an error' : ''
}

// The words and part colour of each drawn part, as the canvas shows them
export function partWords(doc, problem) {
  const describe = describer(doc, { catalog, callers: problem.description.callers, endpoints: problem.description.endpoints })
  return new Map(
    doc.nodes.map((node) => {
      const { title, sizes, colour } = describe(node)
      return [node.id, { title, words: sizes ? `${title}, ${sizes}` : title, colour }]
    }),
  )
}

// Why a sentence for each kind of file: a reader who cannot type in one must know it is not broken, and what it is for
export function aboutFile(path, part, words, language) {
  if (path === MAIN) return `The front door, made from your drawing. Read only.${language === 'cpp' ? ' It is Python in every design: it calls your C++.' : ''}`
  if (part?.fixed) return `${words}. From the problem, read only: it shows how to call the service.`
  if (part) return words
  if (isOwnFile(path)) return 'Your own file. Run and Submit include it.'
  return parsePath(path) ? 'Its part is not in the design. Kept, not run. Read only.' : 'Written for the old judge. Kept, not run. Read only.'
}

// a part's file by its own name, an old file by its whole path
export const nameOf = (path) => (path === MAIN ? MAIN : displayName(path))

// Why said by name: "a file differs" would make the reader hunt for which one they are about to lose
export const differWords = (paths) => (paths.length ? `Different: ${paths.map((p) => (p === 'descriptions' ? p : displayName(p))).join(', ')}.` : 'The two copies hold the same files.')
