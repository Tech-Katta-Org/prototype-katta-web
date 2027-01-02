import { useContext, useEffect, useMemo, useState } from 'react'
import { capFor, limitsFor, sizeCapFor } from '@renovate/problem/caps.js'
import { CODE_BLOCKS, SIZE_PROPS, defaultServes } from '@renovate/judge2/hld/design.js'
import { unitLine } from '@renovate/judge2/hld/unitText.js'
import { WORKER_MAX } from '../problem/statement.js'
import { Icon } from '../shell/icons.jsx'
import { duplicate, remove, reverse, setCaller, setServes, setService, setSize } from './actions.js'
import { catalog } from './catalog.js'
import { describer, sizeName } from './describe.js'
import { fitCard } from './room.js'
import { useDetails } from './details.js'
import { ServiceChoice, ServiceFacts } from './Service.jsx'
import { EngineCard } from '../engine/EngineCard.jsx'
import { EngineContext } from '../engine/context.js'
import { InsideContext } from '../inside/context.js'
import { STATELESS, copyToZone, nameZone, setZone, sizeZone } from './zones.js'

// Why both: most sizes are a press or two away, but some problems need well over a hundred copies
export function Stepper({ label, value, min, max, step = 1, onChange }) {
  // what is being typed, or null; kept apart so that a half-typed number is never judged or saved
  const [typed, setTyped] = useState(null)
  // Why on leaving or Enter: typing 168 is then one change and one undo, not three
  const settle = () => {
    setTyped(null)
    const next = parseInt(typed, 10)
    if (Number.isNaN(next)) return
    const inside = Math.max(min, Math.min(max, next))
    if (inside !== value) onChange(inside)
  }
  return (
    <div className="row">
      <span>{label}</span>
      <span className="stepper">
        <button type="button" aria-label={`Fewer: ${label}`} disabled={value <= min} onClick={() => onChange(Math.max(min, Math.min(max, value - step)))}>
          −
        </button>
        {/* Why not type=number: the wheel would change the size while the card is scrolled. Why a title and a boxed look: solvers pressed + 200 times,
            not seeing that the number can be typed */}
        <input inputMode="numeric" title={`Type a number from ${min.toLocaleString('en-US')} to ${max.toLocaleString('en-US')}`} aria-label={label} value={typed ?? value} onChange={(e) => setTyped(e.target.value.replace(/\D/g, ''))} onFocus={(e) => e.target.select()} onBlur={settle} onKeyDown={(e) => e.key === 'Enter' && settle()} />
        <button type="button" aria-label={`More: ${label}`} disabled={value >= max} onClick={() => onChange(Math.min(max, value + step))}>
          +
        </button>
      </span>
    </div>
  )
}

// Why the problem's cap shows up front: a setting above it changes nothing when judged
export function sizeFields(node, caps) {
  const block = catalog.blockOf(node.component)
  const judge = { sizeCaps: caps }
  return Object.entries(SIZE_PROPS[block] ?? {}).flatMap(([prop, size]) => {
    const def = catalog.propsOf(node.component).find((p) => p.key === prop)
    if (!def) return []
    const own = limitsFor(def, null)
    const cap = sizeCapFor(judge, block, prop) ?? capFor(judge, prop)
    const capped = cap !== null && cap < own.max ? Math.max(own.min, cap) : own.max
    // Why lower for a worker: the code judge takes no more (statement.js WORKER_MAX)
    const max = block === 'worker' && prop === 'instances' ? Math.min(capped, WORKER_MAX) : capped
    const hint = max < capped ? `A background worker has at most ${max.toLocaleString('en-US')} copies` : max < own.max ? `This problem allows at most ${cap}` : ''
    return [{ def, label: sizeName(prop, size), value: node.props?.[prop] ?? def.default, min: own.min, max, hint }]
  })
}

// the parts that can answer an endpoint; with only one there is nothing to choose
export const servers = (doc) => doc.nodes.filter((n) => CODE_BLOCKS.includes(catalog.blockOf(n.component)))

export function servesOf(doc, node, endpoints) {
  return node.serves ?? defaultServes(doc, catalog, endpoints).get(node.id) ?? []
}

function PartCard({ editor, doc, node, words, problem }) {
  const part = catalog.byId.get(node.component)
  const block = catalog.blockOf(node.component)
  // a service's words arrive when its card first opens; its id, not a yes, so that picking another service tries a failed load again
  const details = useDetails(part?.provider ? part.id : '')
  const { callers, endpoints } = words
  const fields = sizeFields(node, problem.caps)
  const rate = unitLine(block, problem.unitRates?.[block])
  const zones = doc.groups.filter((g) => g.kind === 'zone')
  const choose = block !== 'client' && CODE_BLOCKS.includes(block) && servers(doc).length > 1 && endpoints.length > 0
  const serves = choose ? servesOf(doc, node, endpoints) : []
  return (
    <>
      <ServiceChoice part={part} block={block} onChange={(component) => setService(editor, node.id, component)} />
      {part?.provider ? (
        // keyed so that the limits of the next service start closed
        <ServiceFacts key={part.id} part={part} about={details?.[part.id]} plain={catalog.byId.get(block).title} />
      ) : (
        <p className="muted small">{part?.summary}</p>
      )}
      {fields.map(({ def, label, value, min, max, hint }) => (
        <div key={def.key}>
          {block === 'coordination-service' ? (
            // Why a choice of two: a cluster that votes has 3 or 5 members
            <label className="row">
              <span>{label}</span>
              <select value={value} onChange={(e) => setSize(editor, node.id, def, Number(e.target.value))}>
                {[3, 5].filter((n) => n <= max).map((n) => <option key={n}>{n}</option>)}
              </select>
            </label>
          ) : (
            <Stepper label={label} value={value} min={min} max={max} onChange={(v) => setSize(editor, node.id, def, v)} />
          )}
          {hint && <p className="muted small">{hint}</p>}
        </div>
      ))}
      {rate && <p className="muted small">{rate}</p>}
      {/* why said in HLD already: HLD counts a CDN as caching, and origin parts sized for that fail in LLD until the rules exist. Not in a lesson, which has no LLD */}
      {block === 'cdn' && problem.sheet && <p className="muted small">In LLD it caches nothing until you write its rules in cdn.yaml.</p>}
      {block === 'client' ? (
        <label className="row">
          <span>Caller</span>
          <select value={node.app ?? ''} onChange={(e) => setCaller(editor, node.id, e.target.value)}>
            <option value="">None</option>
            {callers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </label>
      ) : (
        <label className="row zone">
          <span>Zone</span>
          <select value={zones.some((g) => g.id === node.parent) ? node.parent : ''} onChange={(e) => setZone(editor, node.id, e.target.value)}>
            {/* the judge counts a part outside every zone as spread over all of them */}
            <option value="">None (spread over all zones)</option>
            {zones.map((g) => <option key={g.id} value={g.id}>{g.label || g.id}</option>)}
            <option value="new">New zone</option>
          </select>
        </label>
      )}
      {choose && (
        <fieldset>
          <legend>Serves</legend>
          {endpoints.map((e) => (
            <label key={e.key} className="check">
              <input type="checkbox" checked={serves.includes(e.key)} onChange={(event) => setServes(editor, node.id, endpoints.map((x) => x.key).filter((k) => (k === e.key ? event.target.checked : serves.includes(k))))} />
              {e.title || e.key}
            </label>
          ))}
        </fieldset>
      )}
      {/* why the focus moves first: the card goes while an arrow is drawn, and the focus must not fall to the page */}
      <button
        type="button"
        className="btn"
        onClick={(event) => {
          event.currentTarget.closest('.draw')?.focus()
          editor.startConnect(node.id)
        }}
      >
        <Icon name="link" />
        Connect from here
      </button>
      <button type="button" className="btn" onClick={() => duplicate(editor, node.id)}>
        <Icon name="plus" />
        Duplicate
      </button>
      {STATELESS.includes(block) && (
        <button type="button" className="btn" onClick={() => copyToZone(editor, node.id)}>
          <Icon name="zone" />
          Copy to a second zone
        </button>
      )}
    </>
  )
}

// Why read from the drawing each time: undo, another view and the keyboard all change what the card shows
export function Card({ editor, state, words, problem, locks }) {
  const { doc, selected } = state
  const engine = useContext(EngineContext)
  const inside = useContext(InsideContext)
  const describe = useMemo(() => describer(doc, words), [doc, words])
  // Why held as state: the card comes and goes with the choice, and its height must be set each time it comes
  const [card, setCard] = useState(null)
  useEffect(() => (card ? fitCard(card) : undefined), [card])
  // Why none while an arrow is drawn: the card covers the right-hand parts, and a press meant for one of them did nothing
  if (!selected || state.connecting) return null
  const node = selected.kind === 'part' && doc.nodes.find((n) => n.id === selected.id)
  const zone = selected.kind === 'zone' && doc.groups.find((g) => g.id === selected.id)
  const [from, to] = selected.kind === 'arrow' ? selected.id.split('>') : []
  const nameOf = (id) => describe(doc.nodes.find((n) => n.id === id)).title
  const title = node ? describe(node).title : zone ? zone.label || zone.kind : 'Arrow'
  // Why back to the item: Escape in the card returns to where Enter came from; in 3D, with no such item, Escape lets go as before
  const back = (event) => {
    if (event.key !== 'Escape') return
    const item = [...event.currentTarget.parentElement.querySelectorAll('.flat [role=button]')].find((el) => (el.dataset.part ?? el.dataset.arrow ?? el.dataset.zone) === selected.id)
    if (!item) return
    event.preventDefault()
    item.focus()
  }
  // Why the focus moves first: the button goes with the card, and the focus must not fall to the page
  const close = (event) => {
    event.currentTarget.closest('.draw')?.focus()
    editor.select(null)
  }
  return (
    <div ref={setCard} className="card settings" tabIndex={-1} role="group" aria-label={`Settings: ${title}`} onKeyDown={back}>
      <div className="row">
        <b>{title}</b>
        <button type="button" className="icon" aria-label="Close" onClick={close}>
          <Icon name="x" />
        </button>
      </div>
      {/* Why said here, before a size or a part is changed: the code screen locks on any change to a passed drawing, and nobody expected it */}
      {locks && <p className="muted small">After a change here, LLD needs the drawing to pass HLD again. Your code is kept.</p>}
      {/* Why first in the card: after a run, how the part did is what it is opened for */}
      {node && inside?.load.get(node.id) && (
        <>
          <p className={`in-state in-${inside.load.get(node.id).state}`}>In the run: {inside.load.get(node.id).word}</p>
          <button type="button" className="btn" onClick={() => inside.open(inside.load.get(node.id).name)}>
            <Icon name="search" />
            Look inside
          </button>
        </>
      )}
      {node && engine && node.component !== 'client' && <EngineCard key={node.id} editor={editor} doc={doc} node={node} engine={engine} marked={Boolean(state.marks?.[node.id])} />}
      {node && !(engine && node.component !== 'client') && <PartCard key={node.id} editor={editor} doc={doc} node={node} words={words} problem={problem} />}
      {from && (
        <>
          <p className="muted">
            {nameOf(from)} to {nameOf(to)}
          </p>
          <button type="button" className="btn" onClick={() => reverse(editor, from, to)}>
            <Icon name="shuffle" />
            Reverse
          </button>
        </>
      )}
      {zone && (
        <>
          <label className="row">
            <span>Name</span>
            <input type="text" value={zone.label ?? ''} maxLength={40} onChange={(e) => nameZone(editor, zone.id, e.target.value)} onBlur={editor.seal} />
          </label>
          <Stepper label="Width" value={zone.size[0]} min={7} max={100} step={2} onChange={(v) => sizeZone(editor, zone.id, [v, zone.size[1]])} />
          <Stepper label="Depth" value={zone.size[1]} min={4} max={100} step={2} onChange={(v) => sizeZone(editor, zone.id, [zone.size[0], v])} />
          <p className="muted small">Deleting a zone keeps its parts.</p>
        </>
      )}
      <button type="button" className="btn danger" onClick={() => remove(editor)}>
        <Icon name="trash" />
        Delete
      </button>
    </div>
  )
}
