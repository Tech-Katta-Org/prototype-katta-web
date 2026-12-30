import { useMemo } from 'react'
import { pictureOf } from './design.js'

// one box, and the room between two, in drawing units
const W = 150
const H = 46
const DX = 215
const DY = 66
const cut = (text, most) => (text.length > most ? `${text.slice(0, most - 1)}…` : text)

// Why drawn from the text: the reader sees at once whether the arrows are what they meant
export function Picture({ drawing }) {
  const { nodes, edges, columns, rows } = useMemo(() => pictureOf(drawing), [drawing])
  const width = (columns - 1) * DX + W
  const height = Math.max(rows * DY, 2 * DY)
  const at = new Map(nodes.map((n) => [n.id, { x: n.column * DX, y: height / 2 + n.row * DY }]))
  const say = `${nodes.length - 1} boxes: ${nodes.slice(1).map((n) => `${n.name}, ${n.what}`).join('; ')}.`
  return (
    <svg className="picture" viewBox={`-4 -4 ${width + 8} ${height + 8}`} style={{ maxWidth: width * 1.15 }} role="img" aria-label={say}>
      <defs>
        <marker id="tip" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0 0 8 4 0 8Z" />
        </marker>
      </defs>
      {edges.map(({ from, to }) => {
        const [a, b] = [at.get(from), at.get(to)]
        // forward from side to side; back or in the same column in an arc, so it does not run behind the boxes
        const on = b.x > a.x
        const [x1, x2] = on ? [a.x + W, b.x] : [a.x + W, b.x + W]
        const bend = on ? Math.max(30, (x2 - x1) / 2) : 46
        return <path key={`${from}>${to}`} className="line" markerEnd="url(#tip)" d={`M${x1} ${a.y}C${x1 + bend} ${a.y} ${on ? x2 - bend : x2 + bend} ${b.y} ${x2} ${b.y}`} />
      })}
      {nodes.map((n) => {
        const { x, y } = at.get(n.id)
        return (
          <g key={n.id} transform={`translate(${x} ${y - H / 2})`}>
            <rect className="box" width={W} height={H} rx="7" />
            <rect x="0" y="7" width="4" height={H - 14} rx="2" fill={`var(--k-${n.family})`} />
            <text className="name" x="14" y={n.what ? 19 : 28}>
              {cut(n.name, 18)}
            </text>
            {n.what && (
              <text className="what" x="14" y="35">
                {cut(n.what, 22)}
              </text>
            )}
          </g>
        )
      })}
    </svg>
  )
}
