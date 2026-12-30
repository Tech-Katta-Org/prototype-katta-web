// Why this file: the one quiet line above the drawing that says what it would cost a month, with the price of each part on demand
import { Component, useEffect, useMemo, useRef, useState } from 'react'
import { catalog } from '../canvas/catalog.js'
import { describer } from '../canvas/describe.js'
import { CLOUDS } from '../flags.js'
import { readPriceCloud, savePriceCloud } from '../layout.js'
import { useCost } from './useCost.js'
import { CLOUD_NAMES } from './words.js'

// every state but a price, in one short line each; none of them says $0
const SAID = { loading: 'Working out the cost…', empty: 'Add parts to see a cost estimate.', unread: 'No cost estimate for this drawing yet.', error: 'Cost estimate unavailable.' }

// Why a boundary of its own: a fault in the meter must cost the reader this line only, never the drawing or Run
class Quiet extends Component {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    return this.state.failed ? <div className="meter quiet">{SAID.error}</div> : this.props.children
  }
}

export const CostLine = (props) => (
  <Quiet>
    <Meter {...props} />
  </Quiet>
)

function Meter({ slug, doc, words, hidden }) {
  const [cloud, setCloud] = useState(readPriceCloud)
  const cost = useCost({ slug, doc, endpoints: words.endpoints, cloud, hidden })
  const pick = (next) => {
    setCloud(next)
    savePriceCloud(next)
  }
  return <CostView cost={cost} cloud={cloud} onCloud={pick} doc={doc} words={words} hidden={hidden} />
}

// Why apart from the hook: a test draws each state without a worker
export function CostView({ cost, cloud, onCloud, doc, words, hidden }) {
  // 'peek' while the pointer or the keyboard is on the total, 'pinned' after a press or a tap, so a hover never takes away what a press asked for
  const [open, setOpen] = useState(null)
  const wrap = useRef(null)
  const total = useRef(null)
  const panel = useRef(null)
  const priced = cost.kind === 'priced'
  const shown = priced && !hidden && open !== null

  // Why closed with the price: the list must not come back by itself when a price returns
  useEffect(() => {
    if (!priced || hidden) setOpen(null)
  }, [priced, hidden])

  // Why capture, as the key list does: Escape must close this before it lets go of a part or leaves full screen
  useEffect(() => {
    if (!shown) return
    const shut = (event) => {
      if (event.key !== 'Escape' || document.querySelector('dialog[open]')) return
      event.preventDefault()
      event.stopPropagation()
      // the focus must not be left on something that goes away; set first, so that the focus handler's peek is closed again
      if (panel.current?.contains(document.activeElement)) total.current.focus()
      setOpen(null)
    }
    // a touch screen has no pointer to move away
    const away = (event) => !wrap.current.contains(event.target) && setOpen(null)
    addEventListener('keydown', shut, true)
    addEventListener('pointerdown', away, true)
    return () => {
      removeEventListener('keydown', shut, true)
      removeEventListener('pointerdown', away, true)
    }
  }, [shown])

  // Why measured: the panel cuts off what leaves it, so the list may only be as tall as the room under the line
  useEffect(() => {
    if (!shown) return
    const box = panel.current.closest('.panel')
    if (!box) return
    const room = Math.min(box.getBoundingClientRect().bottom, innerHeight) - panel.current.getBoundingClientRect().top - 8
    panel.current.style.maxHeight = `${Math.max(160, room)}px`
  }, [shown, cost])

  // Why only while open: the names walk the whole drawing
  const names = useMemo(() => {
    if (!shown) return null
    const describe = describer(doc, words)
    return new Map(doc.nodes.filter((node) => catalog.byId.has(node.component)).map((node) => [node.id, describe(node).title]))
  }, [shown, doc.nodes, words])

  const peek = () => setOpen((was) => was ?? 'peek')
  // a touch "enters" too, and its click would then close what it opened
  const enter = (event) => event.pointerType === 'mouse' && peek()
  const leave = (event) => event.pointerType === 'mouse' && !wrap.current.contains(document.activeElement) && setOpen((was) => (was === 'peek' ? null : was))

  return (
    <div className="meter">
      {priced ? (
        <div className="meterwrap" ref={wrap} onPointerEnter={enter} onPointerLeave={leave} onBlur={(event) => !event.currentTarget.contains(event.relatedTarget) && setOpen(null)}>
          <button ref={total} type="button" className="metertotal" aria-expanded={shown} aria-controls="meterparts" onFocus={peek} onClick={() => setOpen((was) => (was === 'pinned' ? null : 'pinned'))}>
            <strong>{cost.text}</strong> <span>estimate</span>
          </button>
          {shown && (
            // Why focusable: a long list is scrolled with the arrow keys
            <div ref={panel} id="meterparts" className="meterparts card" role="group" aria-label="Estimated cost per part" tabIndex={0}>
              <ul>
                {cost.parts.map((part) => (
                  <li key={part.id}>
                    <p className="metername">
                      <strong>{names.get(part.id) ?? part.id}</strong>
                      <span>{part.price}</span>
                    </p>
                    {part.service && <p className="quiet">{part.service}</p>}
                    {part.lines.map((line) => (
                      <p key={line} className="quiet">
                        {line}
                      </p>
                    ))}
                    {part.link && (
                      <p>
                        <a href={part.link} target="_blank" rel="noopener noreferrer">
                          Price page
                        </a>
                      </p>
                    )}
                  </li>
                ))}
              </ul>
              <p className="quiet">{cost.source}</p>
              <p className="quiet">On-demand list prices, no free tier, discounts or taxes. Not part of the verdict.</p>
            </div>
          )}
        </div>
      ) : (
        // Why no live region: the line changes with every edit, and a screen reader must not be talked over each time
        <span className="quiet">{SAID[cost.kind]}</span>
      )}
      {/* drawn in every state: a table that failed must not hold the reader on that cloud */}
      {CLOUDS.length > 1 && (
        <select aria-label="Prices of" value={cloud} onChange={(event) => onCloud(event.target.value)}>
          {CLOUDS.map((id) => (
            <option key={id} value={id}>
              {CLOUD_NAMES[id]}
            </option>
          ))}
        </select>
      )}
    </div>
  )
}
