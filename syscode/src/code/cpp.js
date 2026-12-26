// Why this file: what the code screen knows about C++ comes in one chunk, fetched when a reader chooses it. Importing it is what makes C++ known
// to the rules of the files (renovate's kinds.js CPP)
import { CPP } from '@renovate/judge2/lld/kinds.js'
import * as tools from '@renovate/judge2/lld/vendor/lld-cpp-page.js'
import { isOwnFile, parsePath } from '@renovate/judge2/lld/paths.js'

CPP.tools = tools

// what a file may include, for "What you can use"
export const CAN_INCLUDE = [...tools.HEADERS]
// Why grouped by the reason: three locks are refused in one sentence
export const CANNOT_INCLUDE = [...Map.groupBy(Object.entries(tools.REFUSED), ([, why]) => why)].map(([why, list]) => `${list.map(([name]) => `<${name}>`).join(', ')}: ${why}`)
// the words of the library, for autocomplete beside each part's calls
export const WORDS = ['Json', 'Response', 'HttpError', 'Router', 'Query', 'Message', 'UniqueViolation', 'field', 'redirect', 'not_written']

// The first C++ draft of a problem: the reader's own tables and settings, and no code, so every code file starts from its C++ template.
// Why copied and not shared: a table changed for one language must not change under the other
export function firstDraft(python) {
  const files = Object.fromEntries(Object.entries(python?.files ?? {}).filter(([path]) => parsePath(path) && !isOwnFile(path) && !path.endsWith('.py')))
  return { language: 'cpp', files, notes: {} }
}
