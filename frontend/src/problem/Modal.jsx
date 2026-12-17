// Modal: the small dialog shell shared by Settings and My notes. It exists so both get the same keyboard behaviour in one place: Escape closes, focus moves in when it
// opens and back to the button that opened it, and Tab stays inside while it is open (a dialog that lets focus wander behind it is unusable by keyboard).
import { useEffect, useRef } from 'react'

const FOCUSABLE = 'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

export const Modal = ({ title, onClose, children, wide = false }) => {
  const box = useRef(null)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  useEffect(() => {
    // remember the opener to give focus back, and start inside the dialog (the first control, not the close button, so typing can begin at once)
    const opener = document.activeElement
    const first = box.current && box.current.querySelector('[data-autofocus]')
    ;(first || (box.current && box.current.querySelector(FOCUSABLE)))?.focus()
    return () => opener && opener.focus && opener.focus()
  }, [])

  const onKeyDown = (e) => {
    if (e.key === 'Escape') {
      e.stopPropagation()
      onCloseRef.current()
      return
    }
    if (e.key !== 'Tab' || !box.current) return
    const items = [...box.current.querySelectorAll(FOCUSABLE)]
    if (items.length === 0) return
    const firstItem = items[0]
    const last = items[items.length - 1]
    if (e.shiftKey && document.activeElement === firstItem) {
      e.preventDefault()
      last.focus()
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault()
      firstItem.focus()
    }
  }

  return (
    // the scrim closes on a press of its own area only (not on a press inside the dialog)
    <div className="modal-wrap" onMouseDown={(e) => e.target === e.currentTarget && onClose()} onKeyDown={onKeyDown}>
      <div className={`modal ${wide ? 'wide' : ''}`} role="dialog" aria-modal="true" aria-label={title} ref={box}>
        <div className="modal-head">
          <h3>{title}</h3>
          <button type="button" className="icon-btn sm" onClick={onClose} aria-label={`Close ${title}`}>×</button>
        </div>
        {children}
      </div>
    </div>
  )
}
