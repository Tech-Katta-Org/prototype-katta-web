// Why our own shapes and no provider marks: a card must never pass for a provider's logo

// Why one helper: every box is the same isometric solid; x, y is the middle of its top, r its half width, h its height
const Box = ({ x, y, r, h, tone }) => (
  <g className={tone}>
    <path d={`M${x - r} ${y}L${x} ${y + r / 2}V${y + r / 2 + h}L${x - r} ${y + h}Z`} className="left" />
    <path d={`M${x + r} ${y}L${x} ${y + r / 2}V${y + r / 2 + h}L${x + r} ${y + h}Z`} className="right" />
    <path d={`M${x} ${y - r / 2}L${x + r} ${y}L${x} ${y + r / 2}L${x - r} ${y}Z`} />
  </g>
)

// Why a different shape for each: the tracks must be told apart without colour
const SHAPES = {
  // several joined parts; the joins are drawn first so the boxes sit on them
  'system-design': (
    <>
      <path className="join" d="M17 25L40 42L63 25" />
      <Box x={17} y={19} r={11} h={8} tone="blue" />
      <Box x={63} y={19} r={11} h={8} tone="green" />
      <Box x={40} y={36} r={17} h={13} tone="purple" />
    </>
  ),
  // a cube
  aws: <Box x={40} y={19} r={23} h={23} tone="orange" />,
  // a drum, shaded in two halves like the boxes
  azure: (
    <g className="blue">
      <path className="left" d="M19 18V46A21 9 0 0 0 40 55V27A21 9 0 0 1 19 18Z" />
      <path className="right" d="M61 18V46A21 9 0 0 1 40 55V27A21 9 0 0 0 61 18Z" />
      <ellipse cx="40" cy="18" rx="21" ry="9" />
    </g>
  ),
  // two flat slabs, lower one first so the upper one covers it
  gcp: (
    <>
      <Box x={40} y={38} r={25} h={8} tone="green" />
      <Box x={40} y={19} r={25} h={8} tone="green" />
    </>
  ),
}

// Why aria-hidden: the title beside it already says which track this is
export const Picture = ({ slug }) => (
  <svg className="iso" viewBox="0 0 80 64" aria-hidden="true">
    {SHAPES[slug]}
  </svg>
)
