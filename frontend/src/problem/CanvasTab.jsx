// CanvasTab: the Canvas tab's layout and the small amount of state around the editor (notices, the add-group form). The selection is owned by the page,
// because the run results now live in the console panel and a click on an issue there must select a part here.
import { useCallback, useState } from 'react'
import * as ops from '../canvas/doc.js'
import { CanvasEditor } from './CanvasEditor.jsx'
import { Settings } from './Settings.jsx'
import { Sidebar } from './Sidebar.jsx'

// the add-group form is plain controlled inputs; its values only become a group when the person presses Add
const AddGroup = ({ onAdd }) => {
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState({ kind: 'region', label: '', w: 20, d: 12 })
  if (!open) return <button className="btn" onClick={() => setOpen(true)}>Add group</button>
  return (
    <span className="add-group">
      <select aria-label="Group kind" value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value })}>
        {ops.GROUP_KINDS.map((k) => <option key={k}>{k}</option>)}
      </select>
      <input aria-label="Group label" placeholder="Label" maxLength={ops.LIMITS.nodeLabel} value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })} />
      <input aria-label="Group width" type="number" min="1" max={ops.LIMITS.coord} value={form.w} onChange={(e) => setForm({ ...form, w: e.target.value })} />
      ×
      <input aria-label="Group depth" type="number" min="1" max={ops.LIMITS.coord} value={form.d} onChange={(e) => setForm({ ...form, d: e.target.value })} />
      <button className="btn primary" onClick={() => { onAdd({ kind: form.kind, label: form.label, size: [Number(form.w) || 20, Number(form.d) || 12] }); setOpen(false) }}>Add</button>
      <button className="btn ghost" onClick={() => setOpen(false)}>Cancel</button>
    </span>
  )
}

export const CanvasTab = ({ doc, onChange, catalog, run, selection, onSelect: setSelection }) => {
  const [notice, setNotice] = useState(null)

  // Delete and Backspace remove the selection, except while typing in a field (Backspace edits text there)
  const removeSelection = useCallback(() => {
    if (!selection) return
    onChange((d) => {
      if (selection.type === 'node') return ops.removeNode(d, selection.id).doc
      if (selection.type === 'group') return ops.removeGroup(d, selection.id).doc
      return ops.removeEdge(d, selection.from, selection.to).doc
    })
    setSelection(null)
  }, [selection, onChange])
  // Delete and Backspace remove the selection, but only when the key was pressed inside the canvas area (a window listener also
  // fired while the Answer tab was showing and focus sat on a button) and never while typing in a field, where Backspace edits text
  const onKeyDown = (e) => {
    if (e.key !== 'Delete' && e.key !== 'Backspace') return
    const t = e.target
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return
    if (!selection) return
    e.preventDefault()
    removeSelection()
  }
  // The area takes focus when the canvas is pressed so the keys above reach it; a press on a field inside it (the settings
  // panel) keeps its own focus
  const onStagePointerDown = (e) => {
    if (!/^(INPUT|SELECT|TEXTAREA|BUTTON|OPTION)$/.test(e.target.tagName)) e.currentTarget.focus({ preventScroll: true })
  }

  const addGroup = (spec) => {
    let created = null
    let error = null
    onChange((d) => {
      // a new group starts at the origin and is then dragged where it belongs
      const r = ops.addGroup(d, { ...spec, pos: [0, 0] })
      created = r.id
      error = r.error || null
      return r.doc
    })
    setNotice(error)
    if (created) setSelection({ type: 'group', id: created })
  }

  return (
    <div className="canvas-tab">
      <Sidebar catalog={catalog} />
      <div className="canvas-main">
        <div className="canvas-toolbar">
          <AddGroup onAdd={addGroup} />
          <span className="muted small">
            {doc.nodes.length}/{ops.LIMITS.nodes} parts · {doc.edges.length}/{ops.LIMITS.edges} arrows · {doc.groups.length}/{ops.LIMITS.groups} groups
          </span>
          {notice && <span className="error small" role="alert">{notice}</span>}
          <span className="muted small hint">Drag a component in · drag from a part's right dot to connect · Delete removes</span>
        </div>
        {/* the settings float over the drawing only (not the run results below it), so a long issue is never covered */}
        <div className="canvas-stage" tabIndex={0} onKeyDown={onKeyDown} onPointerDown={onStagePointerDown} onDrop={(e) => e.currentTarget.focus({ preventScroll: true })} aria-label="Canvas">
          <CanvasEditor doc={doc} onChange={onChange} catalog={catalog} selection={selection} onSelect={(s) => { setSelection(s); setNotice(null) }} run={run.phase === 'done' ? run.result : null} onNotice={setNotice} />
          {selection && <Settings doc={doc} selection={selection} catalog={catalog} onChange={onChange} onRemove={removeSelection} onNotice={setNotice} />}
        </div>
      </div>
    </div>
  )
}
