// Why this file: which language a reader writes LLD in, and the one door to the server that compiles C++ (lld-compile.js). Both are of this
// device: the choice follows no account, and a build without an API has no compiler, so it offers Python alone
import { isObject } from './backup.js'
import { read, write } from './store.js'

// null, or lld-compile.js's { languages, known, compile }. Set once, before the first screen (account/start.js)
export let compiler = null
export const setCompiler = (made) => {
  compiler = made
}

const stored = () => {
  const { last, of } = read('language', isObject, {})
  return { last, of: isObject(of) ? of : {} }
}

// What this reader chose for a problem, or null; `last` is their newest choice anywhere, for a problem that has no code yet
export const chosenLanguage = (slug) => {
  const { last, of } = stored()
  return { own: Object.hasOwn(of, slug) ? of[slug] : null, last: last ?? null }
}

// Why silent when it is refused: a full storage only means that the next visit starts in Python
export const chooseLanguage = (slug, language) => write('language', { last: language, of: { ...stored().of, [slug]: language } })

export const LANGUAGE_NAMES = { python: 'Python', cpp: 'C++' }

// What the page says of "Copy LLD Solution" in one language; `copies` is { language: { note, undo } }, what each was last given.
// Why the other language is named: a copy, then a change of language, looked like code that was copied and is not there
export function copiedIn(copies, language) {
  if (copies[language]) return copies[language]
  const other = language === 'cpp' ? 'python' : 'cpp'
  return copies[other]?.undo ? { note: `Copied into your ${LANGUAGE_NAMES[other]} code only. Copy again for ${LANGUAGE_NAMES[language]}.` } : null
}
