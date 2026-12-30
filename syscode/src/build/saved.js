// Why this file: the reader's designs and results live in this browser only, and storage is untrusted
import { read, readText, write, writeText } from '../backend/store.js'

// the judge takes 100 KB with everything around it; no honest design comes near this
export const LONGEST = 60_000
export const readDesignText = (slug) => readText(`build.design.${slug}`, (v) => v.length <= LONGEST, null)
export const saveText = (slug, text) => writeText(`build.design.${slug}`, text)

const isLast = (v) => v !== null && typeof v === 'object' && typeof v.text === 'string' && typeof v.result?.ending === 'string' && Array.isArray(v.result.tests)
// { text, result }: the last design that got a result
export const readLast = (slug) => read(`build.last.${slug}`, (v) => v === null || isLast(v), null)
export const saveLast = (slug, last) => write(`build.last.${slug}`, last)

const isOpen = (v) => v !== null && typeof v === 'object' && typeof v.text === 'string' && /^[\w-]{1,64}$/.test(v.id)
// { id, text }: a run whose result is not here yet, so a reload can go on waiting for it
export const readOpen = (slug) => read(`build.open.${slug}`, (v) => v === null || isOpen(v), null)
export const saveOpen = (slug, open) => write(`build.open.${slug}`, open)

export const readPassed = () => read('build.passed', (v) => Array.isArray(v) && v.every((s) => typeof s === 'string'), [])
export const addPassed = (slug) => write('build.passed', [...new Set([...readPassed(), slug])])
export const allPassed = (result) => result.ending === 'judged' && result.tests.length > 0 && result.tests.every((t) => t.passed)
