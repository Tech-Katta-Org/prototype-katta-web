// Why this file: panel sizes are a device setting like the look, remembered and kept in reach
import { read, readText, write, writeText } from './backend/store.js'
import { CLOUDS } from './flags.js'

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

// Why per device: 3D or 2D depends on the machine and the reader, not on the problem
export const readDim = () => readText('dim', (v) => v === '2d' || v === '3d', '3d')
export const saveDim = (dim) => writeText('dim', dim)

// Why per device: a reader who designs with one cloud does so on every problem; anything unknown means the plain parts
export const readCloud = () => readText('cloud', (v) => v === 'plain' || CLOUDS.includes(v), 'plain')
export const saveCloud = (cloud) => writeText('cloud', cloud)

// Why its own key and not the side bar's: looking up another cloud's price must not change which parts the side bar lists.
// AWS by default, because the judge's base cost reads that table
export const readPriceCloud = () => readText('price-cloud', (v) => CLOUDS.includes(v), 'aws')
export const savePriceCloud = (cloud) => writeText('price-cloud', cloud)
