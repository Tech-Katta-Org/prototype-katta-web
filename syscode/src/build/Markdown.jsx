import { useMemo } from 'react'
import { Rich } from '../problem/Rich.jsx'
import { parseMarkdown } from './markdown.js'

const Block = ({ b }) => {
  if (b.t === 'h') {
    const Tag = `h${Math.min(b.level, 4)}`
    return (
      <Tag>
        <Rich text={b.x} />
      </Tag>
    )
  }
  if (b.t === 'code') return <pre>{b.x}</pre>
  if (b.t === 'table')
    return (
      // Why focusable: a wide table scrolls, and the keyboard must reach that too
      <div className="mdtable" tabIndex={0} role="group" aria-label="Table">
        <table>
          <thead>
            <tr>
              {b.head.map((c, i) => (
                <th key={i} scope="col">
                  <Rich text={c} />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {b.rows.map((row, r) => (
              <tr key={r}>
                {row.map((c, i) => (
                  <td key={i}>
                    <Rich text={c} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )
  if (b.t === 'p')
    return (
      <p>
        <Rich text={b.x} />
      </p>
    )
  const List = b.t
  return (
    <List>
      {b.items.map((x, i) => (
        <li key={i}>
          <Rich text={x} />
        </li>
      ))}
    </List>
  )
}

export function Markdown({ text }) {
  const blocks = useMemo(() => parseMarkdown(text), [text])
  return (
    <div className="md">
      {blocks.map((b, i) => (
        <Block key={i} b={b} />
      ))}
    </div>
  )
}
