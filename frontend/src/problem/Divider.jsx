// Divider: the 8 px strip between two panels. It drags with the pointer and moves with the arrow keys, so it is usable without a mouse (FRONTEND.md 4.1, 8).
import { GUTTER, dragH, dragV, limitsH, limitsV, nudge } from './layout.js'
import { toDesign, uiScale } from '../scale.js'

// axis 'h' separates the problem from the right side (the value is the problem's width, %); axis 'v' separates the design from the console (the value
// is the console's height, %). `boxRef` is the element whose size the percent is of: the split area for 'h', the right column for 'v'.
export const Divider = ({ axis, boxRef, value, onChange, label, disabled, hidden }) => {
  // The measure is taken at the moment of use (not stored), because the window may have been resized since the last drag.
  // why: the limits in layout.js (300 px for the problem, 360 for the design, ...) are design px, but on a wide screen the page is drawn bigger (the root font-size grows),
  // so the measured box and the pointer are converted to design px first; a percent is the same in either unit, so the result needs no converting back.
  const measure = () => {
    const r = boxRef.current.getBoundingClientRect()
    const u = uiScale()
    return axis === 'h' ? { start: r.left, size: toDesign(r.width, u) - GUTTER, u } : { start: r.top, size: toDesign(r.height, u) - GUTTER, u }
  }
  const onDown = (e) => {
    if (e.button !== undefined && e.button !== 0) return
    e.currentTarget.setPointerCapture(e.pointerId)
    const { start, size, u } = measure()
    const move = (ev) => {
      const pos = toDesign((axis === 'h' ? ev.clientX : ev.clientY) - start, u)
      onChange(axis === 'h' ? dragH(pos, size) : dragV(pos, size))
    }
    const up = () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
  }
  const onKey = (e) => {
    const { size } = measure()
    const limits = axis === 'h' ? limitsH(size) : limitsV(size)
    // for the vertical divider Up should grow the console (the value), as dragging it up does
    const key = axis === 'v' && (e.key === 'ArrowUp' || e.key === 'ArrowDown') ? (e.key === 'ArrowUp' ? 'ArrowRight' : 'ArrowLeft') : e.key
    const next = nudge(value, key, limits)
    if (next !== value || ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(e.key)) {
      e.preventDefault()
      onChange(next)
    }
  }
  // Next to a folded panel (or on a stacked layout) there is nothing for it to move: it stays as the gutter, but is not a control; in full size it is not there at all.
  if (disabled || hidden) return <div className={`divider divider-${axis} is-fixed ${hidden ? 'is-hidden' : ''}`} aria-hidden="true" />
  return (
    <div
      className={`divider divider-${axis}`}
      role="separator"
      aria-orientation={axis === 'h' ? 'vertical' : 'horizontal'}
      aria-label={label}
      aria-valuenow={Math.round(value)}
      aria-valuemin={0}
      aria-valuemax={100}
      tabIndex={0}
      onPointerDown={onDown}
      onKeyDown={onKey}
    />
  )
}
