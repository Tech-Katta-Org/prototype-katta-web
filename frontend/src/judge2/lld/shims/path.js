// What the LLD judge's `require('path')` gets in the browser bundle: join, resolve and friends over made-up folders.
// Why so small: the judge only builds names for the files shims/fs.js serves.
const normal = (text) => {
  const out = []
  for (const part of text.split('/')) {
    if (part === '..') out.pop()
    else if (part && part !== '.') out.push(part)
  }
  return `/${out.join('/')}`
}
export const join = (...parts) => normal(parts.join('/'))
export const resolve = join
export const dirname = (p) => normal(`${p}/..`)
export const basename = (p) => String(p).slice(String(p).lastIndexOf('/') + 1)
export const relative = (from, to) => String(to)
export const sep = '/'
export default { join, resolve, dirname, basename, relative, sep }
