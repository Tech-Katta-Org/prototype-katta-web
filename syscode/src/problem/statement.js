// Why pure: the sentences and the quick check are tested on all problems without a browser

// how far ahead the busiest endpoint must be for "which is most" to have a clear answer (31-SYSCODE-PLAN.md section 4)
const CLEAR = 1.5

export const count = (n) => Number(n).toLocaleString('en-US')

// Why these two numbers: the judge's backlog test sends 3 times the peak for 10 seconds (API, hld/tests/generic.yaml H-G17), then asks that
// all waiting work is done within the problem's limit. test/statements.test.mjs holds them against that file.
// Why "waiting work" and not "a queue": the reader chooses the parts
export const RUSH = { times: 3, seconds: 10 }
export const drainLine = (seconds) => `After a ${RUSH.seconds} s rush at ${RUSH.times} × the peak, waiting work is done within ${count(seconds)} s`

// Why "room to grow" and "rush hour", as LLD's list says them: one asks only that nothing fills up, the other also for the time targets,
// and two unnamed multiples of the peak read as a contradiction
export function holdLines(holds) {
  if (!holds) return []
  const lost = [holds.part && 'one copy of any part (the whole part if it has one)', holds.zone && 'any one zone'].filter(Boolean)
  return [
    holds.headroom && `Room to grow: nothing may fill up below ${holds.headroom} × the peak.`,
    holds.rush && `Rush hour, a separate check: at ${holds.rush} × the peak nothing may be over 100 % busy and time targets still hold.`,
    lost.length > 0 && `The design must survive losing ${lost.join(', and losing ')}.`,
  ].filter(Boolean)
}

// Why words: a reader must not decode a regular expression. The limits come from renovate's file, which its site shows too, so they are changed here only.
// `said`: a description with these words has told it already
export const PATTERNS = {
  '^[A-Za-z0-9]+$': { words: 'letters and digits only' },
  '^https?://[^/\\s]+': { words: 'starts with http:// or https:// and a host', said: 'http:// or https://' },
}

// Why separators: "1000000" is miscounted at a glance
const grouped = (limit) => limit.replace(/\d{4,}/g, (n) => count(n))

// Why whole words, without case and commas: "0 to 10,000" says "0 to 10000", but "110 to 300" does not say "10 to 30"
const plain = (text) => text.toLowerCase().replaceAll(',', '')
const says = (description, limit) =>
  new RegExp(`(?<![\\w.-])${plain(limit).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\w-]|\\.\\d)`).test(plain(description))

// One field's note: its description, then its limits as a sentence of their own
export function fieldNote({ description, limits }) {
  const words = limits.flatMap((limit) => {
    const pattern = limit.startsWith('pattern ')
    const known = pattern && PATTERNS[limit.slice('pattern '.length)]
    // Why a pattern is never changed: its digits are part of the expression, not an amount
    if (!known) return pattern ? [limit] : says(description, limit) ? [] : [grouped(limit)]
    return known.said && description.includes(known.said) ? [] : [known.words]
  })
  const sentence = words.join(', ')
  return [description.replace(/\.$/, ''), sentence && sentence[0].toUpperCase() + sentence.slice(1)].filter(Boolean).join('. ')
}

// Why from the share numbers: the question needs no text of its own. null means it is not asked.
export function quickCheck(endpoints) {
  if (endpoints.length < 2) return null
  const shares = endpoints.map((e) => parseFloat(e.share))
  const answer = shares.indexOf(Math.max(...shares))
  const next = Math.max(...shares.filter((_, i) => i !== answer))
  return shares[answer] >= next * CLEAR ? { answer, options: endpoints.map((e) => e.title || e.key) } : null
}

// Why sentences: the reader needs the limits a design is judged on, in words
// Why the same line for every problem: a solver could not tell whether input outside a stated limit has to be answered, when no error is listed for it
export const INSIDE_LIMITS = 'Requests stay inside these limits unless the API lists an error or a rule for it.'

// Why a number of its own: the LLD judge's simulator refuses more worker processes than this (the API's runtime/katta/parts/worker.py), while the HLD
// judge takes up to the problem's copies, so a design above it passes HLD and can never pass LLD
export const WORKER_MAX = 1000

export function constraints({ rules, traffic, data, skew, targets, caps, holds }) {
  const out = [...rules]
  if (traffic.peakRps) out.push(`At the peak there are ${count(traffic.peakRps)} requests a second.`)
  if (traffic.note) out.push(traffic.note)
  for (const e of data.entities) {
    const growth = e.growthPerDay ? `, and ${count(e.growthPerDay)} more each day` : ''
    out.push(`Data \`${e.name}\`: ${count(e.initialRecords)} records of about ${count(e.recordBytes)} bytes at the start${growth}.`)
    if (e.note) out.push(e.note)
  }
  if (data.horizonDays) out.push(`The data must still fit after ${count(data.horizonDays)} days.`)
  // an even spread has nothing hot to say
  if (skew && !skew.even) out.push(`The busiest ${skew.topPercent} of records get ${skew.shareText} of the traffic.`)
  if (skew?.note) out.push(skew.note)
  if (targets) out.push(`While something is broken, at most ${targets.maxErrorPercent} of requests may fail, and the system must recover within ${count(targets.recoverWithinS)} seconds.`)
  if (targets?.queueDrainWithinS) out.push(`${drainLine(targets.queueDrainWithinS)}.`)
  out.push(...holdLines(holds), INSIDE_LIMITS)
  // Why "in Limits per part": which parts count which number is listed there once (sheet.js capLines)
  if (caps) out.push(`One part may have at most ${count(caps.copies)} copies${caps.copies > WORKER_MAX ? ` (a background worker ${count(WORKER_MAX)})` : ''}, ${count(caps.replicas)} replicas, ${count(caps.nodes)} nodes and ${count(caps.shards)} shards or partitions (see Limits per part). A design may have at most ${count(caps.parts)} parts.`)
  return out
}
