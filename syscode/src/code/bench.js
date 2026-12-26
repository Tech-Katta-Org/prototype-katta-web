// Why this file: what opening LLD loads, by language, free of React so it is tested in Node. Nothing of C++ is fetched for a reader of Python
import { chosenLanguage } from '../backend/languages.js'
import { loadLld } from './data.js'

const holdsCode = ({ doc }) => Object.keys(doc?.files ?? {}).length > 0

// The language a problem opens in. Why Python beside a draft of it: a choice made on another problem must not hide the code written here
const languageOf = (wanted, { own, last }, python) => wanted ?? own ?? (last === 'cpp' && !holdsCode(python) ? 'cpp' : 'python')

// `wanted` is what the reader pressed on this visit, if anything; `compiler` is null where C++ is not offered at all (no API, a contest).
// Answers { data, workspace, language, cpp }, where `cpp` is cpp.js for a design in C++
export async function openBench({ slug, wanted, compiler, backend, load = loadLld, tools = () => import('./cpp.js') }) {
  const choice = chosenLanguage(slug)
  const [data, python] = await Promise.all([load(slug), backend.getFiles(slug)])
  const plain = { data, workspace: python, language: 'python' }
  // Why asked for only then: a reader who has only ever used Python must not wait for an answer about C++
  if (!compiler || !data.cpp || languageOf(wanted, choice, python) !== 'cpp') return plain
  if (!(await compiler.languages()).includes('cpp')) return plain
  const [cpp, own] = await Promise.all([tools(), backend.getFiles(slug, 'cpp')])
  return { data, workspace: own.doc ? own : { ...own, doc: cpp.firstDraft(python.doc) }, language: 'cpp', cpp }
}
