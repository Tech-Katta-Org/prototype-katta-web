// header: the locked lines above a part's file (owner, 2026-12-22): every setting the reader gave the part in the design, read from the part panel's own
// definition (catalog.propsOf), so a new setting appears by itself, and the sizes of the parts it is wired to. Made from the drawing each time and never
// saved, so it cannot go stale. Pure.
import { SIZE_PROPS, CODE_BLOCKS } from '../sizes.js'
import { sizeLine } from './model.js'

// A few plain words on what each setting does. Why a fallback to nothing: a new setting still appears, with its title and value
const EFFECT = Object.freeze({
  instances: 'more take more requests', copies: 'more take more requests', nodes: 'more hold and serve more', replicas: 'more serve more reads',
  shards: 'more take more writes', partitions: 'more take more writes and readers', readFromReplicas: 'replicas answer reads, a little behind',
  hitRatio: 'share of reads it answers', autoscale: 'adds instances under load', maxInstances: 'the most it grows to', maxConcurrency: 'runs at the same time',
  rateLimit: 'calls above it are refused', latencyMs: 'how long it takes to answer', jobsPerMinute: 'how often it fires', throughput: 'events it handles',
})

const valueOf = (node, def) => (node.props && Object.hasOwn(node.props, def.key) ? node.props[def.key] : def.default)

// "2", "on", "100 ms", "0.9 (assumed in the HLD)". Why the unit is left out when the title says it: "Nodes: 2 nodes" says it twice
const worded = (def, value) => {
  if (def.kind === 'bool') return value ? 'on' : 'off'
  if (def.key === 'hitRatio') return `${value} (assumed in the HLD; your code and cache settings decide the real one)`
  if (def.key === 'rateLimit' && value === 0) return 'none'
  const unit = def.unit && def.unit !== 'ratio' && !def.title.toLowerCase().includes(def.unit.toLowerCase()) ? ` ${def.unit}` : ''
  return `${value}${unit}`
}

// The label of the zone box a part sits in, or null. Bounded as design.js walks it: an in-memory drawing is only cleaned when saved
const zoneLabel = (doc, node) => {
  let id = node.parent
  for (let hops = 0; id !== undefined && hops < 8; hops += 1) {
    const g = doc.groups.find((x) => x.id === id)
    if (!g) return null
    if (g.kind === 'zone') return g.label || g.id
    id = g.parent
  }
  return null
}

// { summary, judged, other, wired }: `judged` are what Submit for HLD checked (a change needs a new one), `other` the rest of the part's choices, `wired` the
// parts it has arrows with and their sizes. part: one of planFiles' parts; drawing: the judge's drawing (useHld); plan: planFiles' answer.
export const headerOf = ({ part, plan, doc, drawing, catalog }) => {
  const { node, block } = part
  const sized = SIZE_PROPS[block] || {}
  const judged = []
  const other = []
  for (const def of catalog.propsOf(node.component)) {
    const effect = EFFECT[def.key]
    // Why: with autoscale off the most it grows to does nothing, and showing it reads as if it did
    if (def.key === 'maxInstances' && !(node.props?.autoscale)) continue
    // Why the drawing's own rate is not shown: the problem sets the service's rate, so "none" here would contradict the file below
    if (part.fixed && def.key === 'rateLimit') { other.push('Rate limit: set by the problem, see the file'); continue }
    const line = `${def.title}: ${worded(def, valueOf(node, def))}${effect ? `  - ${effect}` : ''}`
    if (Object.hasOwn(sized, def.key)) judged.push(line)
    else other.push(line)
  }
  const zone = zoneLabel(doc, node)
  if (zone) judged.push(`Zone: ${zone}  - lost when the zone is lost`)
  else if (doc.groups.some((g) => g.kind === 'zone')) judged.push('Zone: none  - counted as spread over all zones')
  const component = catalog.byId.get(node.component)
  if (component?.provider) judged.push(`Provider: ${catalog.providerTitle.get(component.provider) || component.provider} (${component.title})`)
  if (CODE_BLOCKS.includes(block)) {
    const serves = drawing.parts.find((p) => p.id === node.id)?.serves || []
    judged.push(`Serves: ${serves.join(', ') || 'no endpoint'}`)
  }
  const byId = new Map(plan.parts.filter((p) => p.stem).map((p) => [p.node.id, p]))
  const near = (p) => {
    const sizes = sizeLine(drawing, p.node.id).replace(/ · /g, ', ')
    return `${p.stem}: ${catalog.byId.get(p.node.component)?.title || p.block}${sizes ? `, ${sizes}` : ''}`
  }
  const ends = (mine, theirs) => [...new Set(drawing.arrows.filter((a) => a[mine] === node.id && byId.has(a[theirs])).map((a) => a[theirs]))].map((id) => byId.get(id))
  const wired = [...ends('from', 'to').map((p) => `Arrow to ${near(p)}`), ...ends('to', 'from').map((p) => `Arrow from ${near(p)}`)]
  return { summary: sizeLine(drawing, node.id) || component?.title || block, judged, other, wired }
}

// Why said above the file: a reader who cannot type in it must know it is not broken, and what it is for
export const fromProblemLine = (part) => (part?.fixed ? 'From the problem, read only. Read it to see how to call the service.' : null)

// The one place a file and the design can disagree: an outside service's rate limit, which only the file sets for the code judge. One line, or null.
// `problemRate` is lld.yaml's outside_service.requests_per_second. Why silent then, or with the problem's own file: the judge takes the rate from the problem,
// so "uses the file" would send the reader to change something that changes nothing
export const limitLine = (part, text, catalog, problemRate) => {
  if (part.block !== 'external-service' || part.fixed || problemRate) return null
  const def = catalog.propsOf(part.node.component).find((d) => d.key === 'rateLimit')
  const designed = def ? valueOf(part.node, def) : 0
  if (!designed) return null
  const written = /^[^#\n]*requests_per_second:\s*(\d+)/m.exec(text)?.[1]
  if (Number(written) === designed) return null
  return `The design limits this service to ${designed} requests a second and this file ${written ? `says ${written}` : 'sets no limit'}. The code judge uses the file.`
}
