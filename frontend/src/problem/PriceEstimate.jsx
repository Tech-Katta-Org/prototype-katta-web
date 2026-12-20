// PriceEstimate: a folded "Price estimate (information only)" on the result: one row per part of the design with a monthly price on each cloud, biggest first, and the
// total at the bottom (price.js sums them from prices.json). Why folded: it is a side note to the verdict, and it never changes the verdict, a test or any text above it.
import { useMemo, useState } from 'react'
import { partNames } from './names.js'
import { headroomOf } from './estimate.js'
import { CLOUDS, designParts, dollars, priceEstimate, rupees } from './price.js'
import prices from './prices.json'
import { useEstimate } from './useEstimate.js'

// One number: the dollars, the rupees beside it only when the table has a rate, and the sum written out under it. Why the cloud's name inside the cell: the three
// columns stack on a phone, and a bare number would not say whose it is.
const Money = ({ cloud, cell, rate, strong = false }) => (
  <div className={`price-cell price-${cloud.id}`} data-cloud={cloud.id}>
    <span className="price-cloud">{cloud.title}</span>
    {typeof cell.usd === 'number' ? (
      <>
        <span className={strong ? 'price-num price-total' : 'price-num'}>
          {dollars(cell.usd)}
          {rupees(cell.usd, rate) && <span className="muted"> ({rupees(cell.usd, rate)})</span>}
        </span>
        {cell.product && !strong && <span className="muted small price-sum">{cell.product}</span>}
        {cell.sum && !strong && <span className="muted small price-sum">{cell.sum}</span>}
        {cell.note && !strong && <span className="muted small price-sum">{cell.note}</span>}
      </>
    ) : (
      <span className="muted">{strong ? (cloud.id === 'azure' ? 'not read yet' : 'none priced') : cell.note || 'not priced yet'}</span>
    )}
  </div>
)

// Why null with no parts: a design that is only callers has nothing to price
export const PriceEstimate = ({ judge, doc, catalog, roles }) => {
  const [open, setOpen] = useState(false)
  // the measured load is the Estimate's own pass; it is worked out only while this block is open (the same gate as the Estimate block)
  const loads = useEstimate(judge, doc, catalog, roles, open)
  const names = useMemo(() => partNames(doc, catalog, roles), [doc, catalog, roles])
  const parts = useMemo(() => (catalog && doc ? designParts(doc, catalog, names) : []), [doc, catalog, names])
  const mult = headroomOf(judge)
  const est = useMemo(() => (parts.length ? priceEstimate({ judge, parts, loads, mult, prices }) : null), [judge, parts, loads, mult])
  if (!est) return null
  const rate = prices.inrPerUsd
  // each kind of part on the canvas, once, so the sources listed are the ones the rows used
  const kinds = [...new Set(est.rows.filter((r) => r.priced).map((r) => parts.find((p) => p.id === r.id).block))]
  return (
    <details className="price fold-row" data-testid="price-estimate" open={open} onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary>Price estimate (information only)</summary>
      <ul className="price-list">
        {est.rows.map((r) => (
          <li key={r.id} className={r.priced ? 'price-row' : 'price-row price-none'} data-testid="price-row">
            <p className="price-name"><strong>{r.name}</strong>{r.kind !== r.name && <span className="muted small"> {r.kind}</span>}</p>
            <p className="muted small price-size">{r.size}</p>
            {r.priced && <div className="price-cells">{CLOUDS.map((c) => <Money key={c.id} cloud={c} cell={r.cells[c.id]} rate={rate} />)}</div>}
          </li>
        ))}
        <li className="price-row price-totalrow" data-testid="price-total">
          <p className="price-name"><strong>Total a month</strong> <span className="muted small">the parts that have a price</span></p>
          <div className="price-cells">{CLOUDS.map((c) => <Money key={c.id} cloud={c} cell={{ usd: est.totals[c.id] }} rate={rate} strong />)}</div>
        </li>
      </ul>
      <p className="muted small">Estimate, {prices.region}, on-demand list prices read on {prices.checked}. Not part of the verdict. No free tier, discounts or taxes.</p>
      {kinds.length > 0 && (
        <p className="muted small price-sources">
          Sources:{' '}
          {kinds.map((k) => (
            <span key={k}>
              {prices.parts[k].title}:{' '}
              <a href={prices.parts[k].aws.link} target="_blank" rel="noopener noreferrer">AWS</a>,{' '}
              <a href={prices.parts[k].gcp.link} target="_blank" rel="noopener noreferrer">Google Cloud</a>.{' '}
            </span>
          ))}
          Azure: not read yet.
        </p>
      )}
    </details>
  )
}
