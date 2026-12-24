import { DEFAULT_LAYOUT, LIMITS, clampSplit } from '../layout.js'

// one arrow press, in percent
const STEP = 2

// Why a focusable separator: the panels can be resized by pointer, keyboard, and reset by double click
export function Splitter({ axis, value, set, label }) {
  // Why the parent: the share is of the box the splitter divides
  const size = (node) => node.parentElement.getBoundingClientRect()[axis === 'x' ? 'width' : 'height']
  const move = (node, next) => set(axis, clampSplit(axis, next, size(node)))
  const keys = (event) => {
    const [back, on] = axis === 'x' ? ['ArrowLeft', 'ArrowRight'] : ['ArrowUp', 'ArrowDown']
    const next = { [back]: value - STEP, [on]: value + STEP, Home: LIMITS[axis][0], End: LIMITS[axis][1] }[event.key]
    if (next === undefined) return
    event.preventDefault()
    move(event.currentTarget, next)
  }
  // Why capture: the drag goes on when the pointer outruns the thin line
  const down = (event) => {
    event.preventDefault()
    event.currentTarget.setPointerCapture(event.pointerId)
    event.currentTarget.focus()
  }
  const drag = (event) => {
    const node = event.currentTarget
    if (!node.hasPointerCapture(event.pointerId)) return
    const box = node.parentElement.getBoundingClientRect()
    move(node, axis === 'x' ? ((event.clientX - box.left) / box.width) * 100 : ((event.clientY - box.top) / box.height) * 100)
  }
  return (
    <div
      className={`split ${axis}`}
      role="separator"
      tabIndex={0}
      aria-label={label}
      aria-orientation={axis === 'x' ? 'vertical' : 'horizontal'}
      aria-valuenow={Math.round(value)}
      aria-valuemin={LIMITS[axis][0]}
      aria-valuemax={LIMITS[axis][1]}
      onKeyDown={keys}
      onPointerDown={down}
      onPointerMove={drag}
      onDoubleClick={(event) => move(event.currentTarget, DEFAULT_LAYOUT[axis])}
    />
  )
}
