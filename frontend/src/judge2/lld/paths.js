// paths: how a part's file is named in the workspace. Its own small module because the problem page needs it too (the conflict question, a removed part's
// files), without loading the code screen.
// A part's file is saved through the usual workspace save, in the folder the server keeps for this judge: `lld/<node>/<file name>`, for example
// `lld/n5/links_db.sql` (models/Workspace.js LLD_PATH_REGEX). The folder says which part it belongs to, the name is what the reader calls it, so renaming
// a part changes neither. A removed part's file moves to `lld/old_<node>_<n>/<file name>`.

const LIVE = /^lld\/([a-z0-9]{1,14})\/([a-z][a-z0-9_]{0,40})\.(py|yaml|sql|cql)$/
const RETIRED = /^lld\/old_([a-z0-9]{1,14})_[0-9]{1,3}\/([a-z][a-z0-9_]{0,40})\.(py|yaml|sql|cql)$/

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

// The folder name that stands for a canvas node. Why no `_`: `old_<node>_<n>` marks a removed part's folder
export const nodeKey = (id) => (/^[a-z0-9]{1,14}$/.test(id) ? id : `h${hashText(String(id))}`)

// What a stored path says, or null for a path that is not one of this screen's (an old judge's file)
export const parsePath = (path) => {
  const live = LIVE.exec(path)
  const m = live || RETIRED.exec(path)
  return m ? { retired: !live, key: m[1], stem: m[2], ext: m[3], name: `${m[2]}.${m[3]}` } : null
}

// The name a reader sees for a stored path: `links_db.sql` for a part's file, the path itself for an old file
export const displayName = (path) => parsePath(path)?.name ?? path

// Moves the files of the given node ids out of the way (to `lld/old_...`, shown under Unused files). Why: the canvas gives a removed part's id to the next
// part added, and that new part must get a fresh file, not the removed one's code. The same object when there is nothing to move.
export const retireFiles = (files, ids) => {
  const keys = new Set(ids.map(nodeKey))
  const moving = Object.keys(files.files).filter((path) => {
    const p = parsePath(path)
    return p && !p.retired && keys.has(p.key)
  })
  if (!moving.length) return files
  const next = { ...files.files }
  for (const path of moving) {
    const p = parsePath(path)
    let n = 1
    let to
    do {
      to = `lld/old_${p.key}_${n}/${p.name}`
      n += 1
    } while (Object.hasOwn(next, to))
    next[to] = next[path]
    delete next[path]
  }
  return { ...files, files: next }
}
