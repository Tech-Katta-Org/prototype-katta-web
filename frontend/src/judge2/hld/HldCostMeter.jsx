// HldCostMeter: the line above the HLD canvas that says what the drawing would cost a month (22-HLD-JUDGE-PLAN.md section 10, H9b, owner idea of 2026-12-21).
// Hovering it, or focusing it from the keyboard, opens the price of each part with its bill lines and the page each price was read from. The wording is meter.js;
// this file only loads and draws.
import { useCallback, useEffect, useId, useMemo, useState } from 'react'
import { partNames } from '../../problem/names.js'
import { CLOUD_NAMES, loadHldMeter, lineText, meterView, partPrices, partText, saveCloud, savedCloud } from './meter.js'

// useHldMeter: the meter's load state and the priced drawing. Why priced in a memo on `design`: useHld rebuilds the design only when parts, zones or arrows change (a
// drop, a delete, a size or an arrow), never on a camera move, so the routes and the sum are worked out once per edit and not on every render.
// Why `undefined` when pricing throws: a bug in the sum must show "unavailable", not break the canvas under it.
// Why `on`: the problem page calls this hook on every problem (hooks cannot be conditional), and only the new HLD judge's page may fetch the judge chunk and the table.
export const useHldMeter = ({ slug, design, cloud, on = true }) => {
  const [state, setState] = useState({ phase: on ? 'loading' : 'off' })
  useEffect(() => {
    if (!on) {
      setState({ phase: 'off' })
      return undefined
    }
    let live = true
    setState({ phase: 'loading' })
    loadHldMeter(slug, cloud).then(
      (meter) => live && setState({ phase: 'ready', meter }),
      () => live && setState({ phase: 'error' }),
    )
    return () => {
      live = false
    }
  }, [slug, cloud, on])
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

// The cloud whose list prices the meter uses. Why a native select: three words on one line, and the phone's own picker opens for it. Why it is drawn in every state: a
// table that failed to load must not trap the reader on that cloud
const CloudSwitch = ({ cloud, onCloud }) => (
  <select className="hld-meter-cloud" aria-label="Prices of" data-testid="hld-meter-cloud" value={cloud} onChange={(e) => onCloud(e.target.value)}>
    {Object.entries(CLOUD_NAMES).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
  </select>
)

// The meter as drawn from a finished view (meterView). Why split from the hook: the render test draws each view without loading the judge or the network.
// `nameOf` turns a canvas id into the reader's name for the part; `table` is the served price table, for each line's unit words.
export const CostMeterView = ({ view, nameOf, table, cloud, onCloud }) => {
  const tipId = useId()
  if (view.kind !== 'priced') {
    return (
      <div className="hld-meter" data-testid="hld-meter" role="status">
        <span className={view.kind === 'error' ? 'error small' : 'muted small'}>{view.text}</span>
        <span className="hld-meter-label">estimate</span>
        {onCloud && <CloudSwitch cloud={cloud} onCloud={onCloud} />}
        {view.source && <span className="muted small">{view.source}</span>}
      </div>
    )
  }
  return (
    <div className="hld-meter" data-testid="hld-meter" tabIndex={0} aria-describedby={tipId}>
      <strong className="hld-meter-total" data-testid="hld-meter-total">{view.text}</strong>
      <span className="hld-meter-label">estimate</span>
      {onCloud && <CloudSwitch cloud={cloud} onCloud={onCloud} />}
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

// The meter and the canvas hover for the problem page, from one priced drawing. `design` is useHld's judge input; `doc`, `catalog` and `roles` name the parts as the
// rest of the page does (names.js). Why one hook for both: the line above the canvas and the price shown on a hovered part must read the same sum.
// Why the names memo reads only `doc.nodes`: a camera move gives a new document with the same nodes, and the names cannot change then.
export const useHldCost = ({ slug, design, doc, catalog, roles, on }) => {
  const [cloud, setCloud] = useState(() => savedCloud())
  const onCloud = useCallback((next) => {
    setCloud(next)
    saveCloud(next)
  }, [])
  const { state, priced } = useHldMeter({ slug, design, cloud, on })
  const nodes = doc ? doc.nodes : null
  const names = useMemo(() => (nodes ? partNames({ nodes }, catalog, roles) : new Map()), [nodes, catalog, roles])
  const nameOf = useMemo(() => (id) => names.get(id) || id, [names])
  const view = useMemo(() => (state.phase === 'off' ? null : meterView(state, priced)), [state, priced])
  const prices = useMemo(() => (view ? partPrices(view, nameOf) : new Map()), [view, nameOf])
  return { view, nameOf, table: state.phase === 'ready' ? state.meter.table : null, prices, cloud, onCloud }
}

// The meter line above the canvas, from useHldCost's answer
export const HldCostMeter = ({ cost }) => (cost.view ? <CostMeterView view={cost.view} nameOf={cost.nameOf} table={cost.table} cloud={cost.cloud} onCloud={cost.onCloud} /> : null)
