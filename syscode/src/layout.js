// Why this file: panel sizes are a device setting like the look, remembered and kept in reach
import { read, write } from './backend/store.js'

const KEY = 'layout'
// statement narrow, drawing wide: x is the statement's width, y the canvas's height, in percent (31-SYSCODE-PLAN.md section 4)
export const DEFAULT_LAYOUT = Object.freeze({ x: 30, y: 68 })
// no panel can be dragged out of reach
export const LIMITS = { x: [24, 60], y: [35, 82] }
// the statement is unreadable below this width
const MIN_LEFT = 400

// Why `size`: the statement's smallest share depends on how wide the screen is
export function clampSplit(axis, value, size) {
  const [low, high] = LIMITS[axis]
  const min = axis === 'x' && size ? Math.min(high, Math.max(low, Math.ceil((MIN_LEFT / size) * 100))) : low
  return Math.min(high, Math.max(min, Number.isFinite(value) ? value : DEFAULT_LAYOUT[axis]))
}

// Why clamped on read: storage is untrusted
export function readLayout() {
  const stored = read(KEY, (v) => v !== null && typeof v === 'object', {})
  return { x: clampSplit('x', stored.x), y: clampSplit('y', stored.y) }
}

export const saveLayout = (layout) => write(KEY, layout)
