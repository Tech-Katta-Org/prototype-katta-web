// Why this file: results saved before every machine was a part of its own (2027-01-02) must still open. It turns one look of them into
// today's form: a part's `machines` become parts, and the words are today's. Nothing else of the site knows the older form

const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value)
const list = (value) => (Array.isArray(value) ? value : [])
const text = (value) => (typeof value === 'string' ? value : '')

// Why: the page no longer calls a machine or a run a copy, and a saved result must not either
const WORDS = [
  [/\bwait(s|ing) for a new copy\b/g, 'wait$1 for a cold start'],
  [/\bnew copies\b/g, 'cold starts'],
  [/\bcopies at (once|one moment)\b/g, 'runs at $1'],
  [/\bfewer copies\b/g, 'fewer runs'],
  [/\bkeeping a copy of what rarely changes\b/g, 'keeping what rarely changes in a cache'],
  [/\bfrom a copy (?=\d)/g, 'from its cache, '],
  [/\bfrom a copy\b/g, 'from its cache'],
  [/\b([Rr])ead copies\b/g, '$1ead replicas'],
  [/\bProcesses in a copy\b/g, 'Processes'],
  [/^Copies$/, 'Machines'],
  [/(?<![\w/.'"=-])copies(?! the | a )(?![\w/.'"=-]*[/='"])/g, 'machines'],
  [/(?<![\w/.'"=-])copy(?![\w/.'"=-]*[/='"])/g, 'machine'],
]
// Why not behind these: that is what the reader's own code wrote
const THEIRS = / prints: | fails with an error: | ends: | is stopped: |stopped at second [\d.,]+: | the records? /
function plain(value) {
  if (typeof value !== 'string' || !/cop(y|ies)/i.test(value)) return value
  const at = value.search(THEIRS)
  const ours = at < 0 ? value : value.slice(0, at)
  return WORDS.reduce((said, [from, to]) => said.replace(from, to), ours) + value.slice(ours.length)
}

const inWords = (part) => ({
  ...part,
  says: plain(part.says),
  first: plain(part.first),
  measures: list(part.measures).filter(isObject).map((one) => ({ ...one, name: plain(one.name), one: plain(one.one) })),
  facts: list(part.facts).filter(isObject).map((one) => ({ ...one, rows: list(one.rows).map((row) => (Array.isArray(row) ? [plain(row[0]), ...row.slice(1)] : row)) })),
  log: list(part.log).map((line) => (Array.isArray(line) ? [line[0], plain(line[1]), line[2]] : line)),
})

// Why these are none: the cloud's own workers in a function or a stream, of which the reader drew no machine
const isInner = (machine) => /^(Shard|The other) /.test(text(machine.name)) || list(machine.measures).some((one) => one?.name === 'seconds at work')

// Why cut: a machine's panel tells of itself only
const aboutItself = (says) => text(says).replace(/\. [^.]+ went on with the work$/, '').replace(/; (the standby|read copy \d+|the read copy) took over after [\d.]+ s/, '').replace(': the main machine was lost', '')

const ORDER = ['full', 'failed', 'slow', 'stopped', 'near', 'fine', 'ended', 'idle']
const rank = (part) => (ORDER.includes(part.state) ? ORDER.indexOf(part.state) : ORDER.length)

export function asNow(look) {
  const parts = []
  const boxes = []
  // old place of a part -> the new places of its machines, or its own new place
  const places = list(look.parts).map((part) => {
    if (!isObject(part)) return [parts.push(null) - 1]
    const { machines, ...own } = part
    const mine = list(machines)
    const first = parts.length
    if (mine.length > 1 && mine.every(isObject) && !mine.some(isInner))
      mine.forEach((one, i) => parts.push(inWords({ ...one, name: `${text(part.name)} ${i + 1}`, box: part.name, says: `${text(part.name)} ${i + 1}: ${aboutItself(one.says)}` })))
    else {
      // Why only its own: a part's page told the trouble of every other part too
      const trouble = list(look.trouble).filter((one) => text(one?.words).split(' was away')[0].split(/, | and /).includes(part.name))
      parts.push(inWords({ ...own, trouble }))
    }
    const found = parts.slice(first).map((_, i) => first + i)
    boxes.push([part.name, part.state, found.reduce((best, place) => (rank(parts[place]) < rank(parts[best]) ? place : best))])
    return found
  })
  // Why: of a call to a table the older judge did not say which machine made it; the one that had the request did
  const had = new Map()
  for (const visit of list(look.visits)) if (Array.isArray(visit) && visit.length > 6) had.set(`${visit[0]} ${visit[1]}`, visit[6])
  const visits = list(look.visits).map((visit) => {
    if (!Array.isArray(visit)) return visit
    const mine = places[visit[1]] ?? []
    return [visit[0], mine[mine.length > 1 ? (visit[6] ?? had.get(`${visit[0]} ${visit[1]}`) ?? 0) : 0] ?? null, ...visit.slice(2, 6)]
  })
  return { ...look, parts, boxes, visits, whats: list(look.whats).map(plain) }
}
