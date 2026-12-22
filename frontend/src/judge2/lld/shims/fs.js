// What the LLD judge's `require('fs')` gets in the browser bundle: the two data files its modules read when they load (capacity.yaml and tests/generic.yaml,
// from the judge's generated browserData.js) and nothing else.
// Why a shim and not a change to the judge: the server and the browser must run the same files, so only the way they are read differs.
import data from '@katta/lld-judge/browserData.js'

const nameOf = (path) => Object.keys(data).find((name) => String(path).endsWith(`/${name}`))

// Why it throws for anything else: a new file read by the judge must fail loudly here, not judge with an empty text
export const readFileSync = (path) => {
  const name = nameOf(path)
  if (!name) throw new Error(`the browser's judge has no file ${path}`)
  return data[name]
}
export const existsSync = (path) => Boolean(nameOf(path))
export const readdirSync = () => []
export default { readFileSync, existsSync, readdirSync }
