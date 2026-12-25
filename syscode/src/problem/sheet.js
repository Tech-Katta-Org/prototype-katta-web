// Why pure: the short page's lines are made from the description's own values, so no number or field is typed twice, and Node tests them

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

const plural = (word) => (word.endsWith('y') ? `${word.slice(0, -1)}ies` : `${word}s`)
// Why the title's first word: "Open a link" and "Create a link" are told apart by it, and every endpoint has a title
const verb = (endpoint) => endpoint.title.split(' ')[0].toLowerCase()
const span = (days) => (days % 365 === 0 ? `${days / 365} years` : `${short(days)} days`)

// Why top level only: what comes back is said in a few words; nested fields are in the fold
export const returned = (endpoint) => endpoint.response.rows.map((row) => row.name).filter((name) => !/[.[]/.test(name))

// Why numbers only and the busiest first: a design is sized from these lines
export function numberLines({ endpoints, traffic, data, skew, targets }) {
  const busiest = [...endpoints].sort((a, b) => parseFloat(b.share) - parseFloat(a.share))
  const entities = data.entities
  const lines = [`${traffic.peakRps.toLocaleString('en-US')} requests/s at peak: ${busiest.map((e) => `${e.share} ${verb(e)}`).join(', ')}`]
  // Why one line: how much there is, how fast it grows and for how long it must fit are one sizing
  const years = data.horizonDays ? `, for ${span(data.horizonDays)}` : ''
  for (const e of entities) lines.push(`${short(e.initialRecords)} ${plural(e.name)} of ${short(e.recordBytes)} B${e.growthPerDay ? `, +${short(e.growthPerDay)} a day` : ''}${years}`)
  lines.push(`p99: ${busiest.filter((e) => e.p99Ms).map((e) => `${verb(e)} ${short(e.p99Ms)} ms`).join(', ')}`)
  if (skew && !skew.even) lines.push(`${skew.topPercent} of ${entities.length === 1 ? plural(entities[0].name) : 'records'} get ${skew.shareText} of traffic`)
  // Why "anything broken" and not "a machine or zone": the judge breaks other parts too
  if (targets) lines.push(`Anything broken: at most ${targets.maxErrorPercent} errors, back in ${short(targets.recoverWithinS)} s`)
  return lines
}

// Why kept: the description's own sentences on who calls when, what a record holds and what is hot are facts, though no numbers
export const noteLines = ({ traffic, data, skew }) => [traffic.note, ...data.entities.map((e) => e.note), skew?.note].filter(Boolean)

export const capLines = (caps) => [
  `Copies: ${short(caps.copies)}`,
  `Read replicas: ${short(caps.replicas)}`,
  `Nodes: ${short(caps.nodes)}`,
  `Shards: ${short(caps.shards)}`,
  `Parts in a design: ${short(caps.parts)}`,
]
