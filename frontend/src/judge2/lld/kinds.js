// kinds: what the API says about the kinds of part it simulates (notes.js pageKinds), added to the page's own tables. Why a module of its own that imports
// nothing: the model, the templates and the send panel all read it, and their tests run without the API. Why mutable: the tables are filled once, when the
// code screen loads (useLld.js)

// The canvas block -> the file's extension. Why a closed table: a block with no simulator has no file and is left out of a Run, with its name shown.
// The rows here are the kinds whose starting file templates.js writes; a kind added since comes from the API
export const BLOCKS = {
  server: 'py',
  function: 'py',
  worker: 'py',
  scheduler: 'yaml',
  'sql-database': 'sql',
  'wide-column-database': 'cql',
  'key-value-store': 'yaml',
  'document-database': 'yaml',
  'object-storage': 'yaml',
  'search-engine': 'yaml',
  cache: 'yaml',
  queue: 'yaml',
  pubsub: 'yaml',
  'event-stream': 'yaml',
  'load-balancer': 'yaml',
  'api-gateway': 'yaml',
  cdn: 'yaml',
  waf: 'yaml',
  dns: 'yaml',
  'external-service': 'yaml',
}

// The extension of a part's file in the draft's language. Why from the Python one: which kinds hold code is one list
export const extOf = (block, language) => (language === 'cpp' && BLOCKS[block] === 'py' ? 'cpp' : BLOCKS[block])

// What the page knows about C++ (vendor/lld-cpp-page.js), set once a reader has chosen it. Why not imported: a Python reader must download none of it
export const CPP = { tools: null }

// The API's client names: a part's file may not take one, as the calling file imports it
export const CALLS = new Set()
// The blocks a caller only holds an open connection to: its requests enter by its other arrow
export const SOCKETS = new Set()
// A trace's operation name -> the words a reader reads; a name not listed is shown as it is
export const WORDS = new Map()

// Takes pageKinds()'s answer. Why the page's own row wins: its starting file is the one templates.js writes
export const addKinds = ({ blocks, calls, sockets, words }) => {
  for (const [block, ext] of Object.entries(blocks)) BLOCKS[block] ??= ext
  for (const name of calls) CALLS.add(name)
  for (const block of sockets) SOCKETS.add(block)
  for (const [operation, text] of Object.entries(words)) WORDS.set(operation, text)
}
