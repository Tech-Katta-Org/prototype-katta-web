// KeyboardParts: the canvas's keyboard mode and its text alternative (FRONTEND.md 8). One real button per part sits in the page's tab order: Tab walks the parts, the arrow keys
// move the part that has focus, and Enter opens its card. The list is hidden until it has focus (so it never covers the drawing) but is always there for a screen reader, with the
// arrows listed in words, which is also the text alternative of the 3D view.
import * as ops from '../canvas/doc.js'
import { movedPos, partName, textAlternative } from './canvasKeys.js'

// `highlight` is the part the keyboard is on (drawn as selected by the canvas without opening its card); `onEnter` selects it for real, which opens the card.
export const KeyboardParts = ({ doc: drawing, catalog, names = null, highlight, onHighlight, onChange, onEnter, onNotice }) => {
  const titleOf = (id) => (catalog.byId.get(id) ? catalog.byId.get(id).title : id)
  // the spoken names are the ones the canvas draws ("App server 1"): an unlabelled part takes its numbered name here only, never in the saved drawing
  const doc = names ? { ...drawing, nodes: drawing.nodes.map((n) => (n.label ? n : { ...n, label: names.get(n.id) })) } : drawing
  const alt = textAlternative(doc, titleOf)

  const onKeyDown = (e, node) => {
    // a key with Ctrl or Cmd belongs to the page shortcuts (undo, save), not to the part
    if (e.ctrlKey || e.metaKey || e.altKey) return
    if (e.key === 'Enter') {
      e.preventDefault()
      onEnter(node.id)
      return
    }
    if (e.key === 'Delete') {
      // stopped here so the stage's own Delete (which removes the mouse selection) does not also fire for a part the mouse never chose
      e.preventDefault()
      e.stopPropagation()
      onChange((d) => ops.removeNode(d, node.id).doc)
      return
    }
    const pos = movedPos(node, e.key, e.shiftKey)
    if (!pos) return
    // the arrows must not also scroll the page
    e.preventDefault()
    let error = null
    onChange((d) => {
      const r = ops.moveNode(d, node.id, pos)
      error = r.error || null
      return r.doc
    })
    onNotice(error)
  }

  return (
    <div className="kb-parts">
      <ul aria-label="Parts: Tab to move between them, arrow keys move a part, Enter opens its card">
        {doc.nodes.map((n) => (
          <li key={n.id}>
            <button
              type="button"
              className="kb-part"
              aria-label={`${partName(n, titleOf)}, ${titleOf(n.component)}${highlight === n.id ? ', selected' : ''}`}
              onFocus={() => onHighlight(n.id)}
              onBlur={() => onHighlight(null)}
              onKeyDown={(e) => onKeyDown(e, n)}
            >
              {partName(n, titleOf)}
            </button>
          </li>
        ))}
      </ul>
      {alt.arrows.length > 0 && (
        <ul className="sr-only" aria-label="Arrows">
          {alt.arrows.map((a) => <li key={a.key}>{a.text}</li>)}
        </ul>
      )}
    </div>
  )
}
