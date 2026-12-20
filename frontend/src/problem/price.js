// price (information only): a monthly price per component of the reader's design, from our own dated price table (prices.json), the judge file's numbers and the
// load the Estimate already measures. Pure: the table is passed in, so the sums are unit-tested against the real table. It never touches a verdict or a test.
// Rule: no price or size number is made up here. Where the judge file lacks a size, the smallest size is priced and the row says so.

// Why these two lines are exported: the page and the tests say the same words
export const UNKNOWN_SIZE = 'size not known: priced at the smallest size'
export const NOT_PRICED = 'not priced yet'
export const CLOUDS = [
  { id: 'aws', title: 'AWS' },
  { id: 'gcp', title: 'Google Cloud' },
  { id: 'azure', title: 'Azure' },
]

// Why block ids and not component ids: a provider's own part (an EC2 box) fills a generic block, and the price follows the block (catalog.blockOf)
const PRICED = new Set(['load-balancer', 'server', 'cache', 'sql-database'])
// callers and outside services have no price of ours to show; the Estimate leaves the same roles out
const SKIP_ROLES = new Set(['source', 'sink'])

// Google prices memory per GiB, and the judge file gives sizes in bytes
const GIB = 1024 ** 3
// a setting or size that is missing or not a number must never become a price
const num = (v) => typeof v === 'number' && Number.isFinite(v)
// sizes shown in the sum read like the problem text ("1,000,000 links")
const whole = (n) => Math.round(n).toLocaleString('en-US')

// "$221.19": cents with a thousands comma. Why two forms: a total is rounded to cents, a unit price keeps every digit the cloud published
export const dollars = (n) => `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
const unit = (n) => `$${n}`
const cents = (n) => Math.round(n * 100) / 100

// Rupees beside a dollar figure, only when the table has a rate. Why null without a rate: the rate was not read, and a guessed rate would be a made-up price
export const rupees = (usd, rate) => (num(usd) && num(rate) && rate > 0 ? `₹${Math.round(usd * rate).toLocaleString('en-IN')}` : null)

// ---- the parts of the design, as the pricing needs them ----

// Each part on the canvas that is not a caller or an outside service: its id and name, the block it fills, and its settings with the block's defaults filled in
// (the saved canvas drops a setting that equals its default, so a missing one means the default).
export const designParts = (doc, catalog, names) => {
  const out = []
  for (const n of (doc && doc.nodes) || []) {
    const role = catalog.roleOf(n.component)
    if (SKIP_ROLES.has(role)) continue
    const props = {}
    for (const p of catalog.propsOf(n.component)) props[p.key] = n.props && n.props[p.key] !== undefined ? n.props[p.key] : p.default
    const block = catalog.blockOf(n.component) || n.component
    out.push({ id: n.id, name: (names && names.get(n.id)) || n.label || n.id, block, kind: catalog.blockTitle(block), props })
  }
  return out
}

// ---- what the judge file says about size ----

// Items and bytes the problem keeps hot. Why optional fields: the judge file carries `workingSet` (how many items) but today no item size and no total data, so
// both are read only when a problem adds them (`itemBytes` on a function, `dataBytes` on the file) and are otherwise "not known".
const sizesOf = (judge) => {
  const fns = (judge && Array.isArray(judge.functions) && judge.functions) || []
  const sets = fns.filter((f) => num(f.workingSet) && f.workingSet > 0)
  const items = sets.reduce((s, f) => s + f.workingSet, 0)
  const bytes = sets.reduce((s, f) => s + (num(f.itemBytes) && f.itemBytes > 0 ? f.workingSet * f.itemBytes : NaN), 0)
  return {
    items: items > 0 ? items : null,
    cacheGib: items > 0 && Number.isFinite(bytes) ? bytes / GIB : null,
    dataGb: judge && num(judge.dataBytes) && judge.dataBytes > 0 ? judge.dataBytes / GIB : null,
  }
}

// ---- one cell: a cloud's monthly price for one part ----

// every cell keeps the sum behind its number, so a reader can check it; null means "no price", shown with the note
const cell = (usd, sum, product, note = null) => ({ usd: usd === null ? null : cents(usd), sum, product, note })
const none = (note, product = null) => cell(null, null, product, note)

// a server is priced as its copies on the canvas, each one 2 vCPU machine (the sizing rule of the price study)
const priceServer = (part, t, h) => {
  const n = Math.max(1, Math.round(part.props.instances || 1))
  const mk = (c) => cell(n * c.hourUsd * h, `${n} x ${unit(c.hourUsd)} x ${h} h = ${dollars(cents(n * c.hourUsd * h))}`, c.product)
  const autoscale = part.props.autoscale ? ` Autoscale is on: priced at the ${n} starting copies.` : ''
  return { size: `${n} ${n === 1 ? 'copy' : 'copies'}, each one 2 vCPU, 8 GiB machine.${autoscale}`, aws: mk(t.aws), gcp: mk(t.gcp) }
}

// Why the capacity charge is left out: it needs the size of one capacity unit and the bytes per request, and neither is in the price table or the judge file.
// The row says so and shows the measured load, so the missing part is plain.
const priceBalancer = (part, t, h, load) => {
  const mk = (c) => cell(c.hourUsd * h, `1 x ${unit(c.hourUsd)} x ${h} h = ${dollars(cents(c.hourUsd * h))}`, c.product)
  const seen = load && num(load.rps) ? ` Measured load about ${whole(load.rps)} req/s${load.mult ? ` at ${load.mult}x the peak` : ''}.` : ''
  return { size: `One balancer, charged by the hour only. The extra charge for traffic is not counted: its size is not known.${seen}`, aws: mk(t.aws), gcp: mk(t.gcp) }
}

const priceCache = (part, t, h, size) => {
  const nodes = Math.max(1, Math.round(part.props.nodes || 1))
  const need = size.cacheGib
  const known = need !== null
  const gib = known ? Math.max(1, Math.ceil(need)) : 1
  const what = known ? `${whole(size.items)} items = about ${gib} GiB` : size.items !== null ? `${whole(size.items)} items, size of an item not known` : 'working set not known'
  // AWS: the smallest node that holds it; every node on the canvas is one such node
  const sizes = t.aws.sizes
  const node = known ? sizes.find((s) => need <= s.gib) : sizes[0]
  const aws = node
    ? cell(nodes * node.nodeHourUsd * h, `${nodes} x ${unit(node.nodeHourUsd)} x ${h} h = ${dollars(cents(nodes * node.nodeHourUsd * h))}`, `${t.aws.product} ${node.name} (${node.gib} GiB)`)
    : none(`needs more than ${sizes[sizes.length - 1].gib} GiB: no larger size read`)
  // Google: one tier by the canvas (more than one node means a replica, so Standard) and the band that holds it
  const standard = nodes > 1
  const band = t.gcp.bands.find((b) => gib <= b.toGib)
  let gcp
  if (!band) gcp = none(`needs more than ${t.gcp.bands[t.gcp.bands.length - 1].toGib} GiB: no larger size read`)
  else {
    const basicRate = band.basicGibHourUsd
    // Why a fallback: only Basic M1 was read; for a bigger single node the Standard price is shown and the row says so
    const useStandard = standard || !num(basicRate)
    const rate = useStandard ? band.standardGibHourUsd : basicRate
    const tier = useStandard ? 'Standard' : 'Basic'
    const why = !standard && !num(basicRate) ? ' Basic price of this size not read: Standard shown.' : ''
    gcp = cell(gib * rate * h, `${gib} GiB x ${unit(rate)} x ${h} h = ${dollars(cents(gib * rate * h))}`, `${t.gcp.product} ${tier} ${band.name}`, why.trim() || null)
  }
  const choice = `${what} → ${aws.product ? aws.product.replace(`${t.aws.product} `, '') : 'no size'} / ${gcp.product ? gcp.product.replace(`${t.gcp.product} `, '') : 'no size'}`
  return { size: `${nodes} ${nodes === 1 ? 'node' : 'nodes'}: ${choice}${known ? '' : ` (${UNKNOWN_SIZE})`}`, aws, gcp }
}

const priceDatabase = (part, t, h, size) => {
  const shards = Math.max(1, Math.round(part.props.shards || 1))
  const replicas = Math.max(0, Math.round(part.props.replicas || 0))
  const copies = shards * (1 + replicas)
  // Why data counted once per copy: a replica keeps all of its shard's data
  const known = size.dataGb !== null
  const gb = known ? Math.max(1, Math.ceil(size.dataGb)) : 1
  const stored = gb * (1 + replicas)
  const awsC = t.aws
  const gcpC = t.gcp
  const awsMachine = copies * awsC.hourUsd * h
  const awsDisk = stored * awsC.storageGbMonthUsd
  const gcpHour = gcpC.vcpus * gcpC.vcpuHourUsd + gcpC.memoryGib * gcpC.memoryGibHourUsd
  const gcpMachine = copies * gcpHour * h
  const gcpDisk = stored * gcpC.storageGibMonthUsd
  const aws = cell(awsMachine + awsDisk, `${copies} x ${unit(awsC.hourUsd)} x ${h} h + ${stored} GB x ${unit(awsC.storageGbMonthUsd)} = ${dollars(cents(awsMachine + awsDisk))}`, awsC.product)
  const gcp = cell(gcpMachine + gcpDisk, `${copies} x (${gcpC.vcpus} x ${unit(gcpC.vcpuHourUsd)} + ${gcpC.memoryGib} x ${unit(gcpC.memoryGibHourUsd)}) x ${h} h + ${stored} GiB x ${unit(gcpC.storageGibMonthUsd)} = ${dollars(cents(gcpMachine + gcpDisk))}`, gcpC.product)
  const data = known ? `${whole(gb)} GB of data` : '1 GB of data'
  const set = `${copies} ${copies === 1 ? 'machine' : 'machines'} (${shards === 1 ? 'one shard' : `${shards} shards`}, ${replicas === 0 ? 'no replicas' : `${replicas} ${replicas === 1 ? 'replica' : 'replicas'} each`}), 2 vCPU, 8 GiB each, and ${data}`
  return { size: `${set}${known ? '' : ` (${UNKNOWN_SIZE})`}`, aws, gcp }
}

// ---- the whole estimate ----

// `loads`: the Estimate's rows ([{ id, load }], requests a second at `mult` x the peak), or [] when they are not worked out yet.
// Returns { rows, totals, ... }: one row per part, biggest first, then the parts with no price; totals are the sums of the priced rows per cloud.
export const priceEstimate = ({ judge, parts, loads = [], mult = null, prices }) => {
  const h = prices.hoursPerMonth
  const size = sizesOf(judge)
  const loadOf = new Map(loads.map((r) => [r.id, { rps: r.load, mult }]))
  const rows = parts.map((p) => {
    const t = prices.parts[p.block]
    if (!PRICED.has(p.block) || !t) return { id: p.id, name: p.name, kind: p.kind, priced: false, size: NOT_PRICED, cells: { aws: none(NOT_PRICED), gcp: none(NOT_PRICED), azure: none(NOT_PRICED) } }
    const r = p.block === 'server' ? priceServer(p, t, h) : p.block === 'load-balancer' ? priceBalancer(p, t, h, loadOf.get(p.id)) : p.block === 'cache' ? priceCache(p, t, h, size) : priceDatabase(p, t, h, size)
    // Why Azure is always the same cell: its prices were not read (the table says so); nothing is guessed
    const azure = t.azure ? none('not read yet') : none(t.azureNote || 'not read yet')
    return { id: p.id, name: p.name, kind: p.kind, priced: true, size: r.size, cells: { aws: r.aws, gcp: r.gcp, azure } }
  })
  // biggest first by the larger of the two clouds read; parts with no price last, in canvas order
  const top = (r) => Math.max(r.cells.aws.usd || 0, r.cells.gcp.usd || 0)
  const sorted = [...rows.filter((r) => r.priced)].sort((a, b) => top(b) - top(a) || a.name.localeCompare(b.name)).concat(rows.filter((r) => !r.priced))
  const totals = {}
  for (const c of CLOUDS) {
    const have = rows.filter((r) => num(r.cells[c.id].usd))
    totals[c.id] = have.length ? cents(have.reduce((s, r) => s + r.cells[c.id].usd, 0)) : null
  }
  return { rows: sorted, totals, hours: h, sizeKnown: { cache: size.cacheGib !== null, data: size.dataGb !== null } }
}
