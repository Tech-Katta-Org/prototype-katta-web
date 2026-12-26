// Why this file: the meter's words for a priced drawing. Renovate's say the same (frontend/src/judge2/hld/meter.js), but that file imports renovate's API
// client, which syscode may not take in; test/cost.test.mjs compares the two so they cannot drift

// Why named: the table gives its cloud as an id, and this order is the switch's order
export const CLOUD_NAMES = Object.freeze({ aws: 'AWS', azure: 'Azure', gcp: 'Google Cloud' })

// Why always two decimals: the judge rounds to cents, and a dropped ".00" would look like another number
export const money = (usd) => `$${usd.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

// Why three figures below 100: 0.73 million requests stays readable, 1,460 hours needs no decimals
const amount = (q) => (q >= 100 ? Math.round(q).toLocaleString('en-US') : String(Number(q.toPrecision(3))))

// Why "at least": some charges are not counted or a part has no price, so the total is a lower bound and "≈" alone would hide that
export const totalText = (priced) => (priced.complete ? `≈ ${money(priced.total)} / month` : `at least ≈ ${money(priced.total)} / month`)

// Why region and date: list prices differ between regions and change over time, so the number means nothing without them
export const sourceText = (table) => `${CLOUD_NAMES[table.cloud] || table.cloud} ${table.region}, prices read ${table.readOn}`

// Why "not priced" and never $0: a part with no price is not free
export const partText = (part) => {
  if (part.status === 'priced') return `${money(part.usd)} / month`
  if (part.status === 'partial') return `at least ${money(part.usd)} / month`
  if (part.status === 'free') return 'not billed'
  return 'not priced'
}

// Why the table's own unit words: the reader checks the sum against the cloud's page. The unit price is left unrounded, or a price below a cent would not add up
export const lineText = (line, row) => {
  const def = row ? row.lines.find((l) => l.id === line.id) : null
  const unit = def ? def.unit : line.id
  // no number at all where the cloud has none, such as a text message priced per country
  if (line.status === 'not_counted') return `${unit}${line.usd === null ? '' : ` at $${line.usd}`}: not counted${def && def.why ? ` (${def.why})` : ''}`
  if (line.status === 'not_read') return `${unit}: price not read yet`
  return `${amount(line.quantity)} × ${unit} at $${line.usd} = ${money(line.monthly)}`
}

// Why worded in the worker and sent as plain text: the page then needs neither the price table nor this file's rules in its first download.
// `priced` is null for a drawing the judge cannot read, which must never read as $0
export const costOf = (priced, table) => {
  if (priced === null) return { kind: 'unread' }
  return {
    kind: 'priced',
    total: priced.total,
    text: totalText(priced),
    source: sourceText(table),
    // callers outside the system are not the reader's bill
    parts: priced.parts
      .filter((part) => part.status !== 'free')
      .map((part) => ({ id: part.id, price: partText(part), service: part.service, link: part.source, lines: part.lines.map((line) => lineText(line, table.kinds[part.priceKind])) })),
  }
}
