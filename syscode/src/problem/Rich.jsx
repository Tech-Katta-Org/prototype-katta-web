import { parseRich } from './rich.js'

// Why elements, never HTML strings: React escapes every piece
const draw = (pieces) =>
  pieces.map((p, i) => {
    if (typeof p === 'string') return p
    if (p.t === 'code') return <code key={i}>{p.x}</code>
    const Tag = p.t
    return <Tag key={i}>{draw(p.x)}</Tag>
  })

export const Rich = ({ text }) => draw(parseRich(text))
