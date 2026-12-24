// Why pure: the sentences and the quick check are tested on all problems without a browser

// how far ahead the busiest endpoint must be for "which is most" to have a clear answer (31-SYSCODE-PLAN.md section 4)
const CLEAR = 1.5

export const count = (n) => Number(n).toLocaleString('en-US')

// Why from the share numbers: the question needs no text of its own. null means it is not asked.
export function quickCheck(endpoints) {
  if (endpoints.length < 2) return null
  const shares = endpoints.map((e) => parseFloat(e.share))
  const answer = shares.indexOf(Math.max(...shares))
  const next = Math.max(...shares.filter((_, i) => i !== answer))
  return shares[answer] >= next * CLEAR ? { answer, options: endpoints.map((e) => e.title || e.key) } : null
}

// Why sentences: the reader needs the limits a design is judged on, in words
export function constraints({ rules, traffic, data, skew, targets, caps }) {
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
  if (caps) out.push(`One part may have at most ${count(caps.copies)} copies, ${count(caps.replicas)} read replicas, ${count(caps.nodes)} nodes and ${count(caps.shards)} shards. A design may have at most ${count(caps.parts)} parts.`)
  return out
}
