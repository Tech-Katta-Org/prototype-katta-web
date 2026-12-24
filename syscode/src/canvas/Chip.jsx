// Why a file of its own: the 2D canvas and a solution's flat drawing mark a part the same way: a black chip with the part's colour in it, as the 3D parts are
export const Chip = ({ x, y, colour }) => (
  <g className="chip">
    <rect x={x} y={y} width="0.66" height="0.66" rx="0.17" style={{ fill: 'var(--chip-body)', stroke: 'var(--chip-edge)', strokeWidth: 0.04, strokeDasharray: 'none' }} />
    <rect x={x + 0.15} y={y + 0.15} width="0.36" height="0.36" rx="0.09" style={{ fill: `var(--k-${colour})`, stroke: 'none' }} />
  </g>
)
