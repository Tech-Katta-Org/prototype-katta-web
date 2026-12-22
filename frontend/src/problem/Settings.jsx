// Settings: the panel for an arrow or a group, and the fields of a part's Settings tab. It only calls the pure
// operations in canvas/doc.js through onChange, so every rule (limits, ranges, loops) lives there.
import { useEffect, useState } from 'react'
import * as ops from '../canvas/doc.js'
import { CardClose } from './CardClose.jsx'
import { limitsFor, sizeCapFor } from './caps.js'
import { partNames } from './names.js'

// A number box that lets the person type freely: the draft text is kept while typing and only a valid value inside the
// range is committed, so typing "5" on the way to "50" with min 10 does not snap to 10 mid-word. Blur restores the stored value.
const NumberField = ({ value, min, max, step, onCommit, label }) => {
  const [draft, setDraft] = useState(String(value))
  useEffect(() => setDraft(String(value)), [value])
  const n = Number(draft)
  const valid = draft.trim() !== '' && Number.isFinite(n) && n >= min && n <= max && (step !== 1 || Number.isInteger(n))
  return (
    <input
      type="number"
      aria-label={label}
      value={draft}
      min={min}
      max={max}
      step={step}
      className={valid ? '' : 'invalid'}
      onChange={(e) => {
        setDraft(e.target.value)
        const v = Number(e.target.value)
        if (e.target.value.trim() !== '' && Number.isFinite(v) && v >= min && v <= max && (step !== 1 || Number.isInteger(v))) onCommit(v)
      }}
      onBlur={() => setDraft(String(value))}
    />
  )
}

// "No group" plus every group, labelled by name or id; `exclude` keeps a group from being offered as its own parent
const ParentSelect = ({ doc, value, onChange, exclude = new Set(), label }) => (
  <label className="field">
    Parent group
    <select aria-label={label} value={value || ''} onChange={(e) => onChange(e.target.value)}>
      <option value="">None</option>
      {doc.groups.filter((g) => !exclude.has(g.id)).map((g) => (
        <option key={g.id} value={g.id}>{g.label || g.id} ({g.kind})</option>
      ))}
    </select>
  </label>
)

const PropControl = ({ def, node, onSet, judge, block }) => {
  const current = node.props && Object.hasOwn(node.props, def.key) ? node.props[def.key] : def.default
  if (def.kind === 'bool') {
    return (
      <label className="field inline">
        <input type="checkbox" checked={Boolean(current)} onChange={(e) => onSet(def, e.target.checked)} />
        {def.title}
        <span className="muted small"> (default {def.default ? 'on' : 'off'})</span>
      </label>
    )
  }
  // the problem's cap lowers the top of the range (caps.js), so the box never takes a number the judge would only cut down. A size of the HLD judge says the
  // problem's own range; the old judge's caps keep their hint line.
  const cap = sizeCapFor(judge, block, def.key)
  const sized = cap !== null
  const { min, max, hint } = sized ? { min: def.min, max: Math.max(def.min, Math.min(def.max, cap)), hint: '' } : limitsFor(def, judge?.sizeCaps ? null : judge)
  return (
    <label className="field">
      <span>
        {def.title}
        {/* a unit the title already says ("Nodes (nodes)", "Read replicas (replicas)") is not said twice */}
        {def.unit && !def.title.toLowerCase().includes(def.unit.toLowerCase()) && <span className="muted small"> ({def.unit})</span>}
      </span>
      <NumberField value={current} min={min} max={max} step={def.kind === 'int' ? 1 : 0.01} onCommit={(v) => onSet(def, v)} label={def.title} />
      <span className="muted small">default {def.default}, {sized ? <span data-testid="cap-hint">{min} to {max} in this problem</span> : `range ${min} to ${max}`}</span>
      {hint && <span className="muted small" data-testid="cap-hint">{hint}</span>}
    </label>
  )
}

// Runs a pure document operation through onChange and shows its refusal (limits, loops) instead of failing silently. One helper
// for the part card and this panel, so both report a refused edit the same way.
export const makeApply = (onChange, onNotice) => (fn) => {
  let error = null
  onChange((d) => {
    const r = fn(d)
    error = r.error || null
    return r.doc
  })
  onNotice(error)
}

// The fields of a part's Settings tab: label, parent group, the block's own settings, which client it is, and Delete. They are the
// old settings panel's content, moved under the part card's Settings tab (FRONTEND.md 6.1: "the block's props, as built").
// `judge` (optional): the problem's judge file, whose caps lower the top of a number setting. `shown` (optional): the settings to show, when the caller hides some (the part card hides a Client's traffic settings on a judged page, kit.js cardProps).
export const NodeFields = ({ doc, node, catalog, apply, onRemove, clients, shown, judge = null }) => {
  const defs = shown || catalog.propsOf(node.component)
  return (
    <>
      <label className="field">
        Label
        <input aria-label="Label" value={node.label || ''} maxLength={ops.LIMITS.nodeLabel} onChange={(e) => apply((d) => ops.setNodeLabel(d, node.id, e.target.value))} />
      </label>
      {/* which of the problem's clients this part is: the judge sends each client's requests from the part that holds its name */}
      {catalog.blockOf(node.component) === 'client' && clients.length > 0 && (
        <label className="field">
          Which client is this?
          <select aria-label="Client" value={node.app || ''} onChange={(e) => apply((d) => ops.setNodeApp(d, node.id, e.target.value || null))}>
            <option value="">Not chosen</option>
            {clients.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
          </select>
        </label>
      )}
      <ParentSelect doc={doc} value={node.parent} label="Parent group" onChange={(v) => apply((d) => ops.setNodeParent(d, node.id, v))} />
      {defs.map((def) => (
        <PropControl key={def.key} def={def} node={node} judge={judge} block={catalog.blockOf(node.component)} onSet={(d, v) => apply((doc2) => ops.setNodeProp(doc2, node.id, d, v))} />
      ))}
      <button className="btn danger" onClick={onRemove}>Delete part</button>
    </>
  )
}

// D5: the one-click patterns for the selection (canvas/assist.js patternsFor), as a row of buttons at the top of the card. Why at the top: they are the quickest
// way to improve a design, and a reader should see them before the fields. Nothing when none apply, so the card does not grow an empty row.
export const PatternButtons = ({ patterns, onPattern }) =>
  patterns && patterns.length > 0 && onPattern ? (
    <div className="row pattern-row" data-testid="patterns">
      {patterns.map((p) => (
        <button key={p.id} type="button" className="btn sm" disabled={!!p.disabled} title={p.title || undefined} onClick={() => onPattern(p.id)}>{p.label}</button>
      ))}
    </div>
  ) : null

// The panel for an arrow or a group. A part has the richer part card (PartCard.jsx), so this returns nothing for one.
export const Settings = ({ doc, selection, catalog, roles = null, onChange, onRemove, onNotice, onClose, patterns = [], onPattern = null }) => {
  if (!selection || selection.type === 'node') return null
  const apply = makeApply(onChange, onNotice)

  if (selection.type === 'edge') {
    const edge = doc.edges.find((e) => e.from === selection.from && e.to === selection.to)
    if (!edge) return null
    // the parts by the names the canvas and the results use: the ids ("n4") mean nothing to a reader
    const names = partNames(doc, catalog, roles)
    return (
      <div className="settings" data-testid="settings">
        {onClose && <CardClose onClose={onClose} />}
        <h4>Arrow {names.get(edge.from) || edge.from} → {names.get(edge.to) || edge.to}</h4>
        <PatternButtons patterns={patterns} onPattern={onPattern} />
        <label className="field">
          Label
          <input aria-label="Label" value={edge.label || ''} maxLength={ops.LIMITS.edgeLabel} onChange={(e) => apply((d) => ops.setEdgeLabel(d, edge.from, edge.to, e.target.value))} />
        </label>
        <button className="btn danger" onClick={onRemove}>Delete arrow</button>
      </div>
    )
  }

  const group = doc.groups.find((g) => g.id === selection.id)
  if (!group) return null
  const below = ops.descendantGroups(doc, group.id)
  return (
    <div className="settings" data-testid="settings">
      {onClose && <CardClose onClose={onClose} />}
      <h4>Group {group.id}</h4>
      <label className="field">
        Kind
        <select aria-label="Kind" value={group.kind} onChange={(e) => apply((d) => ops.setGroupKind(d, group.id, e.target.value))}>
          {ops.GROUP_KINDS.map((k) => <option key={k}>{k}</option>)}
        </select>
      </label>
      <label className="field">
        Label
        <input aria-label="Label" value={group.label || ''} maxLength={ops.LIMITS.nodeLabel} onChange={(e) => apply((d) => ops.setGroupLabel(d, group.id, e.target.value))} />
      </label>
      <div className="field">
        Size (width × depth)
        <span className="two">
          <NumberField value={group.size[0]} min={1} max={ops.LIMITS.coord} step={1} label="Width" onCommit={(v) => apply((d) => ops.setGroupSize(d, group.id, [v, group.size[1]]))} />
          <NumberField value={group.size[1]} min={1} max={ops.LIMITS.coord} step={1} label="Depth" onCommit={(v) => apply((d) => ops.setGroupSize(d, group.id, [group.size[0], v]))} />
        </span>
      </div>
      <ParentSelect doc={doc} value={group.parent} label="Parent group" exclude={new Set([group.id, ...below])} onChange={(v) => apply((d) => ops.setGroupParent(d, group.id, v))} />
      <button className="btn danger" onClick={onRemove}>Delete group</button>
    </div>
  )
}
