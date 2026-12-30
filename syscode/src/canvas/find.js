// Why this file: one box finds any of the 188 parts by its own name, its other names, its maker or the plain part it fills
import { normalise, queryWords, titleRank } from '@renovate/canvas/search.js'
import { CLOUDS } from '../flags.js'
import { catalog } from './catalog.js'
import { shortName } from './names.js'

// the words a reader may use for a maker
const MAKERS = { aws: 'aws amazon', azure: 'azure microsoft', gcp: 'gcp google cloud' }

// Why kept per set of details: built once before they arrive and once after, never per key press
const built = new Map()
function indexOf(details) {
  if (!built.has(details))
    built.set(
      details,
      catalog.components.filter((part) => !part.provider || CLOUDS.includes(part.provider)).map((part) => {
        // before the details arrive a service is known by its title alone
        const known = !part.provider || details
        const aliases = part.provider ? (details?.[part.id]?.aliases ?? []) : part.aliases
        const words = known ? [part.title, ...aliases, MAKERS[part.provider] ?? '', catalog.byId.get(catalog.blockOf(part.id)).title] : [part.title]
        return { part, title: normalise(part.title), short: shortName(part), text: normalise(words.join(' ')) }
      }),
    )
  return built.get(details)
}

// Every word must match. Title matches come first (the title or short name itself, then its start, then words inside it), and inside each
// step the chosen cloud, then the plain parts, then the rest. null for an empty query.
export function search(query, choice, details = null) {
  const words = queryWords(query)
  if (!words.length) return null
  const step = ({ part, title, short }) => {
    const rank = Math.min(titleRank(part.title, query), titleRank(short, query))
    return rank < 2 ? rank : words.every((w) => title.includes(w)) ? 2 : 3
  }
  const side = ({ part }) => (part.provider === (choice === 'plain' ? null : choice) ? 0 : part.provider ? 2 : 1)
  return indexOf(details)
    .filter((entry) => words.every((w) => entry.text.includes(w)))
    .map((entry) => ({ part: entry.part, at: step(entry) * 3 + side(entry) }))
    .sort((a, b) => a.at - b.at)
    .map((hit) => hit.part)
}
