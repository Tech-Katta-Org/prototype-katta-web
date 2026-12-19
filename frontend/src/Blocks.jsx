// Blocks: the shared block renderer. Articles and problems are made of the same block types (backend/models/blocks.js),
// so one renderer serves both and a new block type is one case here. All text is rendered as plain text by React; the
// content has no markup (no markdown library, by decision), so nothing is ever injected as HTML.
import { useState } from 'react'
import { Link } from './router.js'
import { assetUrl } from './paths.js'
import { inlineMarks } from './inlineMarks.js'

// A content figure. The files under paths like /figures/... are not hosted anywhere yet, so a failed load must not leave a
// broken-image icon: it falls back to a bordered box with the alt text and caption, which is still readable.
const Figure = ({ b }) => {
  const [failed, setFailed] = useState(false)
  return (
    <figure className="figure">
      {failed ? (
        <div className="figure-missing" role="img" aria-label={b.alt}>{b.alt}</div>
      ) : (
        // the API only allows our own paths or https for src; a root-relative path is resolved under the hosting prefix
        <img src={assetUrl(b.src)} alt={b.alt} loading="lazy" onError={() => setFailed(true)} />
      )}
      {b.caption && <figcaption>{inline(b.caption)}</figcaption>}
    </figure>
  )
}

// Why: content marks code with backticks (`like this`) and stress with **bold** (and *em*); without this the reader sees the marks themselves. The pieces come
// from inlineMarks.js and are drawn as React elements, so no HTML from the content is ever injected.
const draw = (pieces) =>
  pieces.map((p, i) => {
    if (typeof p === 'string' || !p || typeof p !== 'object') return p
    if (p.t === 'code') return <code key={i}>{p.c}</code>
    if (p.t === 'b') return <strong key={i}>{draw(p.c)}</strong>
    return <em key={i}>{draw(p.c)}</em>
  })
// a text with no mark comes back as the same string, so most text is not wrapped in an array at all
export const inline = (t) => {
  const pieces = inlineMarks(t)
  return pieces.length === 1 && typeof pieces[0] === 'string' ? pieces[0] : draw(pieces)
}

// each block type is a small function of its fields, kept in one table so the list of types is easy to compare with the API's
const RENDERERS = {
  p: (b) => <p>{inline(b.x)}</p>,
  h3: (b) => <h3>{inline(b.x)}</h3>,
  list: (b) => {
    const Tag = b.ordered ? 'ol' : 'ul'
    return (
      <Tag>
        {b.items.map((item, i) => (
          <li key={i}>{inline(item)}</li>
        ))}
      </Tag>
    )
  },
  code: (b) => (
    <figure className="code">
      <figcaption>{b.lang}</figcaption>
      <pre>
        <code>{b.x}</code>
      </pre>
    </figure>
  ),
  figure: (b) => <Figure b={b} />,
  table: (b) => (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            {b.columns.map((c, i) => (
              <th key={i}>{c}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {b.rows.map((row, i) => (
            <tr key={i}>
              {row.map((cell, j) => (
                <td key={j}>{inline(cell)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  ),
  numbers: (b) => (
    <dl className="numbers">
      {b.items.map((it, i) => (
        <div key={i}>
          <dt>{it.label}</dt>
          <dd>
            <strong>{inline(it.value)}</strong>
            {it.note && <span className="muted"> {inline(it.note)}</span>}
          </dd>
        </div>
      ))}
    </dl>
  ),
  pitfall: (b) => (
    <aside className="pitfall">
      <strong>{inline(b.title)}</strong>
      <p>{inline(b.x)}</p>
    </aside>
  ),
  options: (b) => (
    <section className="options">
      <h4>{b.question}</h4>
      <div className="option-grid">
        {b.options.map((o, i) => (
          <div className="option" key={i}>
            <strong>{o.name}</strong>
            <p>{inline(o.how)}</p>
            {o.pros.length > 0 && (
              <ul className="pros">
                {o.pros.map((x, j) => (
                  <li key={j}>{inline(x)}</li>
                ))}
              </ul>
            )}
            {o.cons.length > 0 && (
              <ul className="cons">
                {o.cons.map((x, j) => (
                  <li key={j}>{inline(x)}</li>
                ))}
              </ul>
            )}
            {o.cloud && <p className="muted small">{o.cloud}</p>}
          </div>
        ))}
      </div>
      <p>
        <strong>Pick: {b.pick}.</strong> {inline(b.why)}
      </p>
    </section>
  ),
  // a lab sends the reader to the problem that practises the idea; the link keeps the hosting prefix through <Link>
  lab: (b) => (
    <aside className="lab">
      <p>{inline(b.x)}</p>
      <Link to={`/problems/${encodeURIComponent(b.problem)}`}>Try it: open the problem</Link>
    </aside>
  ),
}

export const Blocks = ({ blocks }) =>
  blocks.map((b, i) => {
    const render = RENDERERS[b.t]
    // a block type this page does not know is skipped, not fatal: the rest of the article stays readable
    return render ? <div className={`block block-${b.t}`} key={i}>{render(b)}</div> : null
  })
