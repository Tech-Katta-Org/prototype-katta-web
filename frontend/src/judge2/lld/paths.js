// paths: how a part's file is named in the workspace. Its own small module because the problem page needs it too (the conflict question, a removed part's
// files), without loading the code screen.
// A part's file is saved through the usual workspace save, in the folder the server keeps for this judge: `lld/<node>/<file name>`, for example
// `lld/n5/links_db.sql` (models/Workspace.js LLD_PATH_REGEX). The folder says which part it belongs to, the name is what the reader calls it, so renaming
// a part changes neither. A removed part's file stays where it is, and its id is not given to another part (doc.js keepIds).

const PART_FILE = /^lld\/([a-z0-9]{1,14})\/([a-z][a-z0-9_]{0,40})\.(py|cpp|h|yaml|sql|cql)$/

// Where the reader's own files live: helper modules that belong to no part. It fits the path rule above, so the server saves them like any other
export const OWN_DIR = 'lld/own/'

// A short stable hash (cyrb53) as base 36. Why here: node ids the folder name cannot hold, and the remembered "HLD passed" drawings (gate.js)
export const hashText = (text) => {
  let a = 0xdeadbeef
  let b = 0x41c6ce57
  for (let i = 0; i < text.length; i += 1) {
    const c = text.charCodeAt(i)
    a = Math.imul(a ^ c, 2654435761)
    b = Math.imul(b ^ c, 1597334677)
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909)
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909)
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36)
}

// The folder name that stands for a canvas node. Why a hash for the rest: the server's folder names are short lower case letters and digits. Why `own` is
// hashed too: a part with that id would otherwise take the reader's own files as its file
export const nodeKey = (id) => (/^[a-z0-9]{1,14}$/.test(id) && `lld/${id}/` !== OWN_DIR ? id : `h${hashText(String(id))}`)

// What a stored path says, or null for a path that is not one of this screen's (an old judge's file)
export const parsePath = (path) => {
  const m = PART_FILE.exec(path)
  return m ? { key: m[1], stem: m[2], ext: m[3], name: `${m[2]}.${m[3]}` } : null
}

// What a reader's own file is in each language: a module that a part's code imports, or a header that it includes
const OWN_EXT = Object.freeze({ python: 'py', cpp: 'h' })

// Whether a path is one of the reader's own files
export const isOwnFile = (path) => path.startsWith(OWN_DIR) && Object.values(OWN_EXT).includes(parsePath(path)?.ext)

// The stored path of the reader's own file of that name
export const ownPath = (stem, language = 'python') => `${OWN_DIR}${stem}.${OWN_EXT[language]}`

// The name a reader sees for a stored path: `links_db.sql` for a part's file, the path itself for an old file
export const displayName = (path) => parsePath(path)?.name ?? path

// The node ids that have saved code, on the canvas or not: what keepIds is given. Why own files are left out: their folder is no node's
export const codeIds = (files) => new Set(Object.keys(files.files).filter((path) => !isOwnFile(path)).map((path) => parsePath(path)?.key).filter(Boolean))
