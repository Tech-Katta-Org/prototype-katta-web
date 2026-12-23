// meter: the cost meter above the HLD canvas (22-HLD-JUDGE-PLAN.md section 10, H9b): "≈ $X / month", labelled "estimate", with the table's date and a price per part.
// Why its own module: the loading (price table, problem texts, judge code) and the wording are plain JavaScript, so they are unit-tested without a browser and the
// component (HldCostMeter.jsx) only draws what meterView says.
import * as api from '../../api.js'

// Why one promise per cloud for the page: a table is the same for every problem and every reader (the route is public, with an ETag), so it is fetched once per page
// visit, and only when its cloud is chosen. A failed fetch is forgotten so the next choice or problem page really retries.
const tables = new Map()
const loadPrices = (cloud) => {
  if (!tables.has(cloud)) tables.set(cloud, api.getHldPrices(cloud).catch((err) => {
    tables.delete(cloud)
    throw err
  }))
  return tables.get(cloud)
}

// loadHldMeter(slug, cloud) -> { table, price(design) }: price() is the judge's own pricing (vendor/hld-judge.js createMeter) bound to the served table.
// Why the same two generated modules as Run (load.js): the meter needs the problem's traffic and hld.yaml counts before any Run, and they must be the very texts Run
// judges, so the AWS total is the base cost Run then has. Why a memo per slug: the spec is built once per problem per visit, not per edit nor per cloud; a failure is forgotten.
const pricers = new Map()
const loadPricer = (slug) => {
  if (!pricers.has(slug)) {
    pricers.set(slug, Promise.all([import('./vendor/problems.js'), import('./vendor/hld-judge.js')]).then(([data, judge]) => {
      const files = data.default[slug]
      if (!files) throw new Error(`no problems2 folder for ${slug}`)
      return judge.createMeter({ problemYaml: files.problemYaml, hldYaml: files.hldYaml })
    }).catch((err) => {
      pricers.delete(slug)
      throw err
    }))
  }
  return pricers.get(slug)
}
export const loadHldMeter = async (slug, cloud = DEFAULT_CLOUD) => {
  const [price, table] = await Promise.all([loadPricer(slug), loadPrices(cloud)])
  return { table, price: (design) => price(design, table) }
}

// Why a name table: the price table names its cloud by id ("aws"), and the reader should read the cloud's own name. Its order is the switch's order.
export const CLOUD_NAMES = Object.freeze({ aws: 'AWS', azure: 'Azure', gcp: 'Google Cloud' })
// Why AWS: the table the judge's base cost reads, so a reader who never touches the switch sees the judge's own number
export const DEFAULT_CLOUD = 'aws'

// The cloud the reader last chose, kept in this browser. Why read inside the try: a browser that blocks storage throws on the mere access, and must still show a price; why checked: an old or hand-made value
// must not ask the API for a table it does not have
const CLOUD_KEY = 'tk.hld-meter-cloud'
export const savedCloud = (storage = null) => {
  try {
    const saved = (storage || globalThis.localStorage).getItem(CLOUD_KEY)
    return Object.hasOwn(CLOUD_NAMES, saved) ? saved : DEFAULT_CLOUD
  } catch {
    return DEFAULT_CLOUD
  }
}
export const saveCloud = (cloud, storage = null) => {
  try {
    (storage || globalThis.localStorage).setItem(CLOUD_KEY, cloud)
  } catch {
    // Why nothing: the choice still holds for this visit
  }
}

// Why always two decimals: priceDesign rounds every part to cents, and a meter that sometimes drops the cents would look like a different number from the judge's
export const money = (usd) => `$${usd.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

// Why the unit price unrounded: table prices go below a cent ($0.0225 an hour), and rounding them would make "quantity × price" not add up to the line's sum
const unitPrice = (usd) => `$${usd}`

// Why three significant figures below 100: a quantity such as 0.73 million requests must stay readable, while 1,460 instance-hours needs no decimals
const amount = (q) => (q >= 100 ? Math.round(q).toLocaleString('en-US') : String(Number(q.toPrecision(3))))

// The headline. Why "at least" when the result is not complete: some charges are listed but not counted, or a part has no price, so the total is a lower bound, and
// saying "≈" alone would hide that (the API's `complete` flag exists for exactly this sentence).
export const totalText = (priced) => (priced.complete ? `≈ ${money(priced.total)} / month` : `at least ≈ ${money(priced.total)} / month`)

// Where the prices come from, in one line: the plan asks the meter to show the table's date, and one region per cloud is part of what the number means
export const sourceText = (table) => `${CLOUD_NAMES[table.cloud] || table.cloud} ${table.region}, prices read ${table.readOn}`

// A part's price, by the status words priceDesign promises to the meter (price/cost.js pricePart). Why "not priced" and never "$0.00": a part with no price is not free.
export const partText = (part) => {
  if (part.status === 'priced') return `${money(part.usd)} / month`
  if (part.status === 'partial') return `at least ${money(part.usd)} / month`
  if (part.status === 'free') return 'not billed'
  return 'not priced'
}

// One bill line of a part, with the table's own words for its unit. Why the table is passed: the result keeps the line's id and numbers, the table keeps its unit text
// and the reason a charge is not counted, and the reader needs both to check the sum against the cloud's page.
export const lineText = (line, row) => {
  const def = row ? row.lines.find((l) => l.id === line.id) : null
  const unit = def ? def.unit : line.id
  // Why no price when there is none: a text message costs what its country charges, so the table gives no number
  if (line.status === 'not_counted') return `${unit}${line.usd === null ? '' : ` at ${unitPrice(line.usd)}`}: not counted${def && def.why ? ` (${def.why})` : ''}`
  if (line.status === 'not_read') return `${unit}: price not read yet`
  return `${amount(line.quantity)} × ${unit} at ${unitPrice(line.usd)} = ${money(line.monthly)}`
}

// What the meter shows, from the load state and the priced drawing. Why one pure function: every wording branch (loading, failed, unreadable drawing, partial total) is
// tested without React. `priced` is createMeter's answer: an object, null for a drawing the judge cannot read, or undefined when pricing failed.
export const meterView = (state, priced) => {
  if (state.phase === 'error' || (state.phase === 'ready' && priced === undefined)) return { kind: 'error', text: 'Cost estimate unavailable' }
  if (state.phase !== 'ready') return { kind: 'loading', text: 'Working out the cost…' }
  const source = sourceText(state.meter.table)
  if (priced === null) return { kind: 'none', text: 'No cost yet: finish the drawing so the judge can read it', source }
  // callers drawn outside the system are not the reader's bill, so the breakdown leaves them out and lists only the parts that cost or should cost something
  const parts = priced.parts.filter((p) => p.status !== 'free')
  return { kind: 'priced', text: totalText(priced), source, parts }
}

// partPrices(view, nameOf) -> Map of canvas id to "Name: $X / month": the price a part shows when the pointer (or the keyboard) is on it on the canvas, which the owner's
// brief asks for besides the meter's own breakdown (22 section 10, H9b). Why from the finished view: the hover says exactly what the breakdown says, never a second sum.
// Why an empty map for any other view: while loading, on an unreadable drawing or a failed sum there is no price per part to show, and the canvas then shows nothing.
export const partPrices = (view, nameOf) => new Map(view.kind === 'priced' ? view.parts.map((p) => [p.id, `${nameOf(p.id)}: ${partText(p)}`]) : [])
