// Why this file: the Build pages' designs and results live in this browser only, and storage is untrusted
import { CACHE, read, readText, remove, write, writeText } from './store.js'

// the judge takes 100 KB with everything around it; no honest design comes near this
export const LONGEST = 60_000
export const readDesignText = (slug) => readText(`build.design.${slug}`, (v) => v.length <= LONGEST, null)
export const saveText = (slug, text) => writeText(`build.design.${slug}`, text)

const isLast = (v) => v !== null && typeof v === 'object' && typeof v.text === 'string' && typeof v.result?.ending === 'string' && Array.isArray(v.result.tests)
// Why one place for `inside` and not with each problem's result: it holds every request of a run, up to 1.5 MB, and a few of them
// would fill this browser's storage, so that drawings could no longer be saved. Only the latest run keeps it
const isInside = (v) => v !== null && typeof v === 'object' && typeof v.slug === 'string' && typeof v.text === 'string' && Array.isArray(v.inside)

// { text, result }: the last design that got a result
export function readLast(slug) {
  const last = read(`build.last.${slug}`, (v) => v === null || isLast(v), null)
  const kept = last && read(CACHE, isInside, null)
  return kept?.slug === slug && kept.text === last.text ? { ...last, result: { ...last.result, inside: kept.inside } } : last
}
// Why the answer is about the result only: without `inside` after a reload nothing is lost that the reader was promised
export function saveLast(slug, last) {
  const { inside, ...result } = last.result
  // Why first: the old insides make room, and must not be shown with this result
  remove(CACHE)
  const saved = write(`build.last.${slug}`, { ...last, result })
  if (inside) write(CACHE, { slug, text: last.text, inside })
  return saved
}

const isOpen = (v) => v !== null && typeof v === 'object' && typeof v.text === 'string' && /^[\w-]{1,64}$/.test(v.id)
// { id, text }: a run whose result is not here yet, so a reload can go on waiting for it
export const readOpen = (slug) => read(`build.open.${slug}`, (v) => v === null || isOpen(v), null)
export const saveOpen = (slug, open) => write(`build.open.${slug}`, open)

// { part id: when it was added } of the drawing as it was left (engine/belongs.js); kept so a reload does not make a new part an old one
export const readBorn = (slug) => read(`build.born.${slug}`, (v) => v !== null && typeof v === 'object', {})
export const saveBorn = (slug, born) => write(`build.born.${slug}`, born)

export const readPassed = () => read('build.passed', (v) => Array.isArray(v) && v.every((s) => typeof s === 'string'), [])
export const addPassed = (slug) => write('build.passed', [...new Set([...readPassed(), slug])])
export const allPassed = (result) => result.ending === 'judged' && result.tests.length > 0 && result.tests.every((t) => t.passed)
