// Why SVG and no image files: the picture is made from the contest's id (art.js), follows the theme's colours and weighs nothing
import { useMemo } from 'react'
import { artOf, VIEW } from './art.js'
import './art.css'

// Why one box maker: servers, queues and the balancer are all isometric blocks; `w` is half its width, `h` its height
const Block = ({ x, y, w, h }) => {
  const d = w / 2
  return (
    <>
      <path className="aleft" d={`M${x - w} ${y - h}l${w} ${d}v${h}l${-w} ${-d}z`} />
      <path className="aright" d={`M${x} ${y - h + d}l${w} ${-d}v${h}l${-w} ${d}z`} />
      <path className="atop" d={`M${x} ${y - h - d}l${w} ${d}l${-w} ${d}l${-w} ${-d}z`} />
    </>
  )
}

// Why one drawing per kind of part: art.js says what stands where, this says how it looks
const DRAW = {
  server: ({ x, y, tall }) => (
    <>
      <Block x={x} y={y} w={18} h={28 + tall * 8} />
      <path className="alight" d={`M${x + 4} ${y - 12}l10 -5M${x + 4} ${y - 20}l10 -5`} />
    </>
  ),
  // Why a cylinder: the sign everyone reads as a database
  database: ({ x, y }) => (
    <>
      <path className="aright" d={`M${x - 20} ${y - 26}v24c0 13 40 13 40 0v-24z`} />
      <ellipse className="atop" cx={x} cy={y - 26} rx="20" ry="9" />
      <path className="alight" d={`M${x - 20} ${y - 14}c0 13 40 13 40 0`} />
    </>
  ),
  queue: ({ x, y }) => [-1, 0, 1].map((i) => <Block key={i} x={x + i * 15} y={y + i * 7.5} w={8} h={12} />),
  balancer: ({ x, y }) => (
    <>
      <Block x={x} y={y} w={26} h={12} />
      <path className="alight" d={`M${x - 12} ${y - 12}l12 -6l12 6l-12 6z`} />
    </>
  ),
}

// Why `still` for thumbnails: many small pictures must not all move
export function ContestArt({ id, still = false }) {
  const { hue, nodes, links } = useMemo(() => artOf(id), [id])
  return (
    <svg className={`art h${hue}${still ? ' still' : ''}`} viewBox={`0 0 ${VIEW.width} ${VIEW.height}`} aria-hidden="true" focusable="false">
      <path className="afloor" d="M200 14L392 110L200 206L8 110z" />
      {links.map((l, i) => (
        <path key={i} className="alink" d={`M${l.x1} ${l.y1}L${l.x2} ${l.y2}`} />
      ))}
      {nodes.map(({ type, ...node }, i) => {
        const Part = DRAW[type]
        return <Part key={i} {...node} />
      })}
      {/* Why over the parts: packets are what moves; `--dx` carries each one to its link's end */}
      {!still &&
        links.map((l, i) => (
          <circle key={i} className="apacket" cx={l.x1} cy={l.y1} r="3.5" style={{ '--dx': `${l.x2 - l.x1}px`, '--dy': `${l.y2 - l.y1}px`, animationDelay: `${l.delay}s` }} />
        ))}
    </svg>
  )
}
