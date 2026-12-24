// Why this file: service titles are long, and a part's box holds few letters
import { normalise } from '@renovate/canvas/search.js'
import { catalog } from './catalog.js'

// the makers' names that open a title; the longer of the two Google ones is tried first
const PREFIXES = ['Amazon ', 'AWS ', 'Azure ', 'Google Cloud ', 'Google ']
// Why listed: unique today, but an everyday word that alone does not say which part it is
const VAGUE = new Set(['armor', 'batch', 'files', 'functions', 'machine learning', 'monitor'])

const shorter = (title) => PREFIXES.filter((p) => title.startsWith(p)).map((p) => title.slice(p.length))

// Why counted once: a short name is only good when no title and no other service's short name reads the same
const titles = new Set(catalog.components.map((c) => normalise(c.title)))
const claims = new Map()
for (const c of catalog.components) if (c.provider) for (const name of shorter(c.title)) claims.set(normalise(name), (claims.get(normalise(name)) ?? 0) + 1)
const clear = (name) => {
  const n = normalise(name)
  return claims.get(n) === 1 && !titles.has(n) && !VAGUE.has(n)
}

// the name written on the drawing; card, side bar and screen reader keep the full title
export const shortName = (service) => (service.provider && shorter(service.title).find(clear)) || service.title

// the most letters one line of a part's box shows
const FITS = 18

// Why two lines: a long name cut at the end lost what tells it apart. Only what two lines cannot hold is cut, and the hover title gives it whole.
export function wrap(text) {
  if (text.length <= FITS) return [text]
  // Why the words go first: several services open with them, and cut at the end they would all read the same
  const short = text.replace(/^Managed Service for /, '')
  if (short.length <= FITS) return [short]
  // Why set aside: the number tells two parts of one name apart, so it is never the part that is cut
  const [, name, number = ''] = short.match(/^(.*?)( \d+)?$/)
  const words = name.split(' ')
  // one long word is pressed to fit instead
  if (words.length < 2) return [short]
  const all = short.split(' ')
  // the break that keeps both lines in and makes the longer one shortest
  const fit = all
    .slice(1)
    .map((_, i) => [all.slice(0, i + 1).join(' '), all.slice(i + 1).join(' ')])
    .filter((pair) => pair.every((line) => line.length <= FITS && !/^\d+$/.test(line)))
    .sort((a, b) => Math.max(a[0].length, a[1].length) - Math.max(b[0].length, b[1].length))[0]
  if (fit) return fit
  let first = words[0]
  let i = 1
  while (i < words.length - 1 && `${first} ${words[i]}`.length <= FITS) first = `${first} ${words[i++]}`
  const rest = words.slice(i).join(' ')
  const room = FITS - number.length
  return [first, `${rest.length > room ? `${rest.slice(0, room - 1).trimEnd()}…` : rest}${number}`]
}
