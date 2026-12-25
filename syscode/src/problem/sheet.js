// Why pure: the short page's lines are made from the description's own values, so no number or field is typed twice, and Node tests them

import { unitLine } from '@renovate/judge2/hld/unitText.js'
import { WORKER_MAX, drainLine, holdLines } from './statement.js'

// Why spaces and one line: an example is read, not copied, and must take as little height as it can
export function oneLine(value) {
  if (Array.isArray(value)) return `[${value.map(oneLine).join(', ')}]`
  if (value && typeof value === 'object') return `{${Object.entries(value).map(([key, part]) => `${JSON.stringify(key)}: ${oneLine(part)}`).join(', ')}}`
  return JSON.stringify(value)
}

// Why short forms: a limit is compared at a glance, not read
export function short(n) {
  if (n >= 1e9) return `${n / 1e9} billion`
  if (n >= 1e6) return `${n / 1e6} M`
  if (n >= 1e4) return `${n / 1e3} K`
  return Number(n).toLocaleString('en-US')
}

// Why words: a data set is named in code, such as `stock_row`, and a line must read as words
const words = (name) => name.replaceAll('_', ' ')

// Why the two exceptions: `person` has its own word, and only a consonant before the y turns it to "ies" (page day, page days)
const plural = (name) => {
  const word = words(name)
  if (word === 'person') return 'people'
  return /[^aeiou]y$/.test(word) ? `${word.slice(0, -1)}ies` : `${word}s`
}

// Why apart from short(): "16 K B" is no unit, and a size under 10,000 is read best exactly
const size = (bytes) => {
  if (bytes >= 1e6) return `${bytes / 1e6} MB`
  if (bytes >= 1e4) return `${bytes / 1e3} KB`
  return `${Number(bytes).toLocaleString('en-US')} B`
}
// Why the title's first word: "Open a link" and "Create a link" are told apart by it, and every endpoint has a title.
// Why else the whole title: "Show the average" and "Show the reviews" share that word, and "A product was looked at" starts with none
// Why this set: these first words do not tell what a call does
const VAGUE = new Set(['a', 'the', 'is', 'does', 'who', 'how', 'where', 'say', 'current', 'status', 'free'])
function labels(endpoints) {
  const first = endpoints.map((e) => e.title.split(' ')[0].toLowerCase())
  const clear = new Set(first).size === first.length && !first.some((word) => VAGUE.has(word))
  return new Map(endpoints.map((e, i) => [e, clear ? first[i] : e.title[0].toLowerCase() + e.title.slice(1)]))
}
const span = (days) => (days % 365 === 0 ? `${days / 365} years` : `${short(days)} days`)

// Why top level only: what comes back is said in a few words; nested fields are in the fold
export const returned = (endpoint) => endpoint.response.rows.map((row) => row.name).filter((name) => !/[.[]/.test(name))

// Why numbers only and the busiest first: a design is sized from these lines
export function numberLines({ endpoints, traffic, data, skew, targets, holds }) {
  const busiest = [...endpoints].sort((a, b) => parseFloat(b.share) - parseFloat(a.share))
  const entities = data.entities
  const label = labels(endpoints)
  const lines = [`${traffic.peakRps.toLocaleString('en-US')} requests/s at peak: ${busiest.map((e) => `${e.share} ${label.get(e)}`).join(', ')}`]
  // Why one line: how much there is, how fast it grows and for how long it must fit are one sizing
  const years = data.horizonDays ? `, for ${span(data.horizonDays)}` : ''
  for (const e of entities) lines.push(`${short(e.initialRecords)} ${plural(e.name)} of about ${size(e.recordBytes)}${e.growthPerDay ? `, +${short(e.growthPerDay)} a day` : ''}${years}`)
  lines.push(`p99: ${busiest.filter((e) => e.p99Ms).map((e) => `${label.get(e)} ${short(e.p99Ms)} ms`).join(', ')}`)
  // Why its note on the same line: it says which records those are, and must not be read apart from the share
  if (skew && !skew.even) lines.push([`The busiest ${skew.topPercent} of ${entities.length === 1 ? plural(entities[0].name) : 'records'} get ${skew.shareText} of the traffic.`, skew.note].filter(Boolean).join(' '))
  // Why "something" and not "a machine or zone": the judge breaks other parts too
  if (targets) lines.push(`While something is broken: at most ${targets.maxErrorPercent} errors; back to normal in ${short(targets.recoverWithinS)} s`)
  if (targets?.queueDrainWithinS) lines.push(drainLine(targets.queueDrainWithinS))
  lines.push(...holdLines(holds))
  return lines
}

// Why kept: the description's own sentences on who calls when, what a record holds and what is hot are facts, though no numbers
// Why a label: each sentence alone does not say what it describes. Why compared without it: one sentence must not stand twice on the page
export function noteLines({ traffic, data, skew }) {
  // Why started with the skew note: the share line of numberLines already says it, unless the spread is even and has no such line
  const seen = new Set(skew && !skew.even ? [skew.note] : [])
  const notes = [['At the peak', traffic.note], ...data.entities.map((e) => [`One ${words(e.name)}`, e.note]), ['Popular data', skew?.note]]
  return notes.filter(([, note]) => note && !seen.has(note) && seen.add(note)).map(([label, note]) => `${label}: ${note}`)
}

// Why each line names its parts: the judge counts a wide-column store's or a search index's "Nodes" as shards, so "Nodes: 42" beside a panel that
// allowed 1,000 of them looked wrong. The words are the settings panel's own
export const capLines = (caps) => [
  `Copies (app server, worker, function, CDN): ${short(caps.copies)}`,
  ...(caps.copies > WORKER_MAX ? [`Copies of a background worker: ${short(WORKER_MAX)}`] : []),
  `Replicas (databases, search index): ${short(caps.replicas)}`,
  `Nodes (load balancer, cache and the other parts, except the two below): ${short(caps.nodes)}`,
  `Shards (SQL, document), Partitions (key-value, event stream), Nodes (wide-column, search index): ${short(caps.shards)}`,
  `Parts in a design: ${short(caps.parts)}`,
]

// What one unit of each part can do, from the judge's own rates in the words of the part's card. Why every part with a rate: the side bar offers
// every part in every problem, and a design is sized before its parts are on the canvas. `titleOf` gives a block's name in the side bar
export const rateLines = (rates, titleOf) =>
  Object.entries(rates ?? {}).flatMap(([block, list]) => {
    const line = unitLine(block, list)
    return line ? [`${titleOf(block)}. ${line}`] : []
  })
