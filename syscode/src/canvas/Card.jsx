import { useMemo } from 'react'
import { capFor, limitsFor, sizeCapFor } from '@renovate/problem/caps.js'
import { CODE_BLOCKS, SIZE_PROPS, defaultServes } from '@renovate/judge2/hld/design.js'
import { unitLine } from '@renovate/judge2/hld/unitText.js'
import { Icon } from '../shell/icons.jsx'
import { duplicate, remove, reverse, setCaller, setServes, setSize } from './actions.js'
import { catalog } from './catalog.js'
import { describer, sizeName } from './describe.js'
import { STATELESS, copyToZone, nameZone, setZone, sizeZone } from './zones.js'

// Why plus and minus: sizes are small numbers, and typing one needs no keyboard on a phone
function Stepper({ label, value, min, max, step = 1, onChange }) {
  return (
    <div className="row">
      <span>{label}</span>
      <span className="stepper">
        <button type="button" aria-label={`Fewer: ${label}`} disabled={value <= min} onClick={() => onChange(Math.max(min, Math.min(max, value - step)))}>
          −
        </button>
        <output aria-label={label}>{value}</output>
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
    const max = cap !== null && cap < own.max ? Math.max(own.min, cap) : own.max
    return [{ def, label: sizeName(prop, size), value: node.props?.[prop] ?? def.default, min: own.min, max, hint: max < own.max ? `This problem allows at most ${cap}` : '' }]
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
  const { callers, endpoints } = words
  const fields = sizeFields(node, problem.caps)
  const rate = unitLine(block, problem.unitRates?.[block])
  const zones = doc.groups.filter((g) => g.kind === 'zone')
  const choose = block !== 'client' && CODE_BLOCKS.includes(block) && servers(doc).length > 1 && endpoints.length > 0
  const serves = choose ? servesOf(doc, node, endpoints) : []
  return (
    <>
      <p className="muted small">{part?.summary}</p>
      {fields.map(({ def, label, value, min, max, hint }) => (
        <div key={def.key}>
          {node.component === 'coordination-service' ? (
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
      {block === 'client' ? (
        <label className="row">
          <span>Caller</span>
          <select value={node.app ?? ''} onChange={(e) => setCaller(editor, node.id, e.target.value)}>
            <option value="">None</option>
            {callers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </label>
      ) : (
        <label className="row">
          <span>Zone</span>
          <select value={zones.some((g) => g.id === node.parent) ? node.parent : ''} onChange={(e) => setZone(editor, node.id, e.target.value)}>
            <option value="">None</option>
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
      <button type="button" className="btn" onClick={() => editor.startConnect(node.id)}>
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
export function Card({ editor, state, words, problem }) {
  const { doc, selected } = state
  const describe = useMemo(() => describer(doc, words), [doc, words])
  if (!selected) return null
  const node = selected.kind === 'part' && doc.nodes.find((n) => n.id === selected.id)
  const zone = selected.kind === 'zone' && doc.groups.find((g) => g.id === selected.id)
  const [from, to] = selected.kind === 'arrow' ? selected.id.split('>') : []
  const nameOf = (id) => describe(doc.nodes.find((n) => n.id === id)).title
  const title = node ? describe(node).title : zone ? zone.label || zone.kind : 'Arrow'
  return (
    <div className="card settings" role="group" aria-label={`Settings: ${title}`}>
      <div className="row">
        <b>{title}</b>
        <button type="button" className="icon" aria-label="Close" onClick={() => editor.select(null)}>
          <Icon name="x" />
        </button>
      </div>
      {node && <PartCard key={node.id} editor={editor} doc={doc} node={node} words={words} problem={problem} />}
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
