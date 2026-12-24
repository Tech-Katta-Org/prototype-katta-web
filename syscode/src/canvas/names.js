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
