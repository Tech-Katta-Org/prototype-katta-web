// HldCostMeter: the line above the HLD canvas that says what the drawing would cost a month (22-HLD-JUDGE-PLAN.md section 10, H9b, owner idea of 2026-12-21).
// Hovering it, or focusing it from the keyboard, opens the price of each part with its bill lines and the page each price was read from. The wording is meter.js;
// this file only loads and draws.
import { useEffect, useId, useMemo, useState } from 'react'
import { partNames } from '../../problem/names.js'
import { loadHldMeter, lineText, meterView, partText } from './meter.js'

// useHldMeter: the meter's load state and the priced drawing. Why priced in a memo on `design`: useHld rebuilds the design only when parts, zones or arrows change (a
// drop, a delete, a size or an arrow), never on a camera move, so the routes and the sum are worked out once per edit and not on every render.
// Why `undefined` when pricing throws: a bug in the sum must show "unavailable", not break the canvas under it.
export const useHldMeter = ({ slug, design }) => {
  const [state, setState] = useState({ phase: 'loading' })
  useEffect(() => {
    let live = true
    setState({ phase: 'loading' })
    loadHldMeter(slug).then(
      (meter) => live && setState({ phase: 'ready', meter }),
      () => live && setState({ phase: 'error' }),
    )
    return () => {
      live = false
    }
  }, [slug])
  const priced = useMemo(() => {
    if (state.phase !== 'ready' || !design) return undefined
    try {
      return state.meter.price(design)
    } catch {
      return undefined
    }
  }, [state, design])
  return { state, priced }
}

// The meter as drawn from a finished view (meterView). Why split from the hook: the render test draws each view without loading the judge or the network.
// `nameOf` turns a canvas id into the reader's name for the part; `table` is the served price table, for each line's unit words.
export const CostMeterView = ({ view, nameOf, table }) => {
  const tipId = useId()
  if (view.kind !== 'priced') {
    return (
      <div className="hld-meter" data-testid="hld-meter" role="status">
        <span className={view.kind === 'error' ? 'error small' : 'muted small'}>{view.text}</span>
        <span className="hld-meter-label">estimate</span>
        {view.source && <span className="muted small">{view.source}</span>}
      </div>
    )
  }
  return (
    <div className="hld-meter" data-testid="hld-meter" tabIndex={0} aria-describedby={tipId}>
      <strong className="hld-meter-total" data-testid="hld-meter-total">{view.text}</strong>
      <span className="hld-meter-label">estimate</span>
      <span className="muted small">{view.source}</span>
      <div className="hld-meter-parts" id={tipId} role="group" aria-label="Estimated cost per part">
        {view.parts.length === 0 ? (
          <p className="muted small">Add parts to the canvas to see what each one costs.</p>
        ) : (
          <ul className="price-list">
            {view.parts.map((p) => (
              <li key={p.id} className={p.status === 'unpriced' ? 'price-row price-none' : 'price-row'} data-testid="hld-meter-part">
                <p className="price-name">
                  <strong>{nameOf(p.id)}</strong> <span className="price-num">{partText(p)}</span>
                  {p.service && <span className="muted small"> {p.service}</span>}
                </p>
                {p.lines.map((l) => <p key={l.id} className="muted small price-sum">{lineText(l, table.kinds[p.priceKind])}</p>)}
                {p.source && <p className="muted small price-sources"><a href={p.source} target="_blank" rel="noopener noreferrer">Price page</a></p>}
              </li>
            ))}
          </ul>
        )}
        <p className="muted small">On-demand list prices, no free tier, discounts or taxes. Not part of the verdict.</p>
      </div>
    </div>
  )
}

// The meter for the problem page. `design` is useHld's judge input; `doc`, `catalog` and `roles` name the parts as the rest of the page does (names.js).
// Why the names memo reads only `doc.nodes`: a camera move gives a new document with the same nodes, and the names cannot change then.
export const HldCostMeter = ({ slug, design, doc, catalog, roles }) => {
  const { state, priced } = useHldMeter({ slug, design })
  const nodes = doc.nodes
  const names = useMemo(() => partNames({ nodes }, catalog, roles), [nodes, catalog, roles])
  const view = meterView(state, priced)
  return <CostMeterView view={view} nameOf={(id) => names.get(id) || id} table={state.phase === 'ready' ? state.meter.table : null} />
}
