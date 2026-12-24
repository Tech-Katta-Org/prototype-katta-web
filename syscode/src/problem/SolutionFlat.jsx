// Why this file: without WebGL the reader still gets the solution's own drawing, as lines
import { NODE_H, NODE_W, arrowHead, edgeLine } from '@renovate/canvas/geometry.js'
import { catalog } from '../canvas/catalog.js'
import { Chip } from '../canvas/Chip.jsx'
import { describer } from '../canvas/describe.js'
import { kindOf } from '../scene/kinds.js'

// room round the outermost boxes, in drawing units
const PAD = 1
// the longest name a box holds at its type size; a longer one is pressed to fit
const FITS = 9
// the room from one line of a name to the next, in drawing units
const LINE = 0.95

// Why two lines: plain names such as "Bookings database" pressed into one line cannot be read. The break leaves the longer line shortest
export const linesOf = (name) => {
  const words = name.split(' ')
  if (name.length <= FITS || words.length < 2) return [name]
  const pairs = words.slice(1).map((_, i) => [words.slice(0, i + 1).join(' '), words.slice(i + 1).join(' ')])
  return pairs.sort((a, b) => Math.max(a[0].length, a[1].length) - Math.max(b[0].length, b[1].length))[0]
}

export function SolutionFlat({ doc, callers }) {
  // the same names as the 3D drawing: a caller's own, and a short one for a service
  const say = describer(doc, { catalog, callers })
  const nodes = new Map(doc.nodes.map((n) => [n.id, n]))
  // every box as [x, z, width, height] of its middle, parts and zones alike, to find the drawing's edges
  const boxes = [...doc.nodes.map((n) => [n.pos[0], n.pos[2], NODE_W, NODE_H]), ...doc.groups.map((g) => [g.pos[0], g.pos[2], ...g.size])]
  const left = Math.min(...boxes.map(([x, , w]) => x - w / 2)) - PAD
  const top = Math.min(...boxes.map(([, z, , h]) => z - h / 2)) - PAD
  const width = Math.max(...boxes.map(([x, , w]) => x + w / 2)) + PAD - left
  const height = Math.max(...boxes.map(([, z, , h]) => z + h / 2)) + PAD - top
  return (
    <svg className="solflat" viewBox={`${left} ${top} ${width} ${height}`} aria-hidden="true">
      {doc.groups.map((g) => (
        <g key={g.id}>
          <rect className="zone" x={g.pos[0] - g.size[0] / 2} y={g.pos[2] - g.size[1] / 2} width={g.size[0]} height={g.size[1]} rx="0.4" />
          <text className="zone" x={g.pos[0] - g.size[0] / 2 + 0.5} y={g.pos[2] - g.size[1] / 2 + 1.2}>
            {g.label}
          </text>
        </g>
      ))}
      {doc.edges.map((e) => {
        const line = edgeLine(nodes.get(e.from), nodes.get(e.to))
        const head = arrowHead(line, 0.8, 0.6)
        return (
          <g key={`${e.from}>${e.to}`}>
            <line x1={line.x1} y1={line.z1} x2={head.x2} y2={head.z2} />
            <polygon points={head.points} />
          </g>
        )
      })}
      {doc.nodes.map((node) => {
        const {
          id,
          component,
          pos: [x, , z],
        } = node
        // a service looks like the plain part it fills
        const block = catalog.blockOf(component)
        const name = say(node).short
        return (
          <g key={id}>
            <rect x={x - NODE_W / 2} y={z - NODE_H / 2} width={NODE_W} height={NODE_H} rx="0.4" />
            <Chip x={x - NODE_W / 2 + 0.2} y={z - NODE_H / 2 + 0.2} colour={kindOf(block, catalog.byId.get(block).category).colour} />
            {linesOf(name).map((line, i, all) => (
              <text key={i} className="name" x={x} y={z + 0.3 + (i - (all.length - 1) / 2) * LINE} {...(line.length > FITS ? { textLength: NODE_W - 0.6, lengthAdjust: 'spacingAndGlyphs' } : {})}>
                {line}
              </text>
            ))}
          </g>
        )
      })}
    </svg>
  )
}
