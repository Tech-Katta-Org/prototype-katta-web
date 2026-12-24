// Why this file: without WebGL the step's drawing is lines, and its notes and trouble marks must still be there, in words
import { NODE_H, NODE_W, arrowHead, edgeLine } from '@renovate/canvas/geometry.js'
import { Chip } from '../canvas/Chip.jsx'
import { kindOf } from '../scene/kinds.js'

// room round the outermost boxes, in drawing units
const PAD = 1
// the longest text a box holds at its type size; a longer one is pressed to fit
const FITS = 11

const fitted = (text) => (text.length > FITS ? { textLength: NODE_W - 0.4, lengthAdjust: 'spacingAndGlyphs' } : {})

export function LessonFlat({ doc, notes, bad }) {
  const nodes = new Map(doc.nodes.map((n) => [n.id, n]))
  const xs = doc.nodes.map((n) => n.pos[0])
  const zs = doc.nodes.map((n) => n.pos[2])
  const left = Math.min(...xs) - NODE_W / 2 - PAD
  const top = Math.min(...zs) - NODE_H / 2 - PAD
  const viewBox = `${left} ${top} ${Math.max(...xs) + NODE_W / 2 + PAD - left} ${Math.max(...zs) + NODE_H / 2 + PAD - top}`
  return (
    <svg className="solflat lflat" viewBox={viewBox} aria-hidden="true">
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
      {doc.nodes.map(({ id, component, pos: [x, , z], label }) => (
        <g key={id} className={bad.includes(id) ? 'bad' : ''}>
          <rect x={x - NODE_W / 2} y={z - NODE_H / 2} width={NODE_W} height={NODE_H} rx="0.4" />
          <Chip x={x - NODE_W / 2 + 0.2} y={z - NODE_H / 2 + 0.2} colour={kindOf(component).colour} />
          <text className="name" x={x} y={z + (notes[id] ? -0.1 : 0.3)} {...fitted(label)}>
            {label}
          </text>
          {notes[id] && (
            <text className="note" x={x} y={z + 1} {...fitted(notes[id])}>
              {bad.includes(id) ? `! ${notes[id]}` : notes[id]}
            </text>
          )}
        </g>
      ))}
    </svg>
  )
}
