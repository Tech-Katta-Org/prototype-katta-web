// ArticleBlocks: the body of an article, drawn as tech.katta.cc draws it (site3d/scripts/pages/article.js `block`). The blocks are
// tech.katta.cc's own (h2, h3, p, list, example, type, analogy, code, fig, table, more, lab), so this is a different set from the problem
// pages' (Blocks.jsx): the two never share a renderer, because the same letter ("lab", "code") means a different shape in each.
// All text is rendered as plain React text, so nothing from an article is ever injected as HTML.
import { Fragment } from 'react'
import { Link } from '../router.js'
import { Figure } from './Figure.jsx'
import { inline } from './inline.jsx'
import { labProblem } from './order.js'

// option labels arrive in capitals ("SQS, RABBITMQ"): sentence case, with names and acronyms restored (tech.katta.cc's PROPER table)
const PROPER = { sqs: 'SQS', sns: 'SNS', cdn: 'CDN', url: 'URL', sql: 'SQL', rabbitmq: 'RabbitMQ', kafka: 'Kafka', kinesis: 'Kinesis', pulsar: 'Pulsar', google: 'Google', 'pub/sub': 'Pub/Sub', api: 'API', cap: 'CAP', cdc: 'CDC', ai: 'AI', ind: 'IND', pak: 'PAK', vs: 'vs' }
export const sentence = (t) => {
  const s = String(t || '').toLowerCase().replace(/[a-z/]+/g, (w) => PROPER[w] || w)
  return s.charAt(0).toUpperCase() + s.slice(1)
}

// "Say it": the one line of what to say out loud in an interview, under a table or code block
const Say = ({ x }) => (x ? <p className="say"><span>Say it</span>{inline(x)}</p> : null)

// `ctx` carries what a block needs from the page: the example system, the figure numbers, and what a "try it" card links to
// WHY a function per kind in one table: the list of kinds is easy to compare with the API's (backend/models/Article.js) and with the test
// that proves every kind the content uses has an entry here
export const RENDERERS = {
  h2: (b, { id }) => <h2 id={id} data-h2>{inline(b.x)}</h2>,
  h3: (b) => <h3>{inline(b.x)}</h3>,
  p: (b) => <p>{inline(b.x)}</p>,
  list: (b) => <ul>{b.items.map((x, i) => <li key={i}>{inline(x)}</li>)}</ul>,
  table: (b) => (
    <figure className="tbl">
      {b.label && <figcaption>{inline(b.label)}</figcaption>}
      <div className="tbl-scroll" tabIndex={0}>
        <table>
          <thead><tr>{b.head.map((h, i) => <th key={i}>{inline(h)}</th>)}</tr></thead>
          <tbody>{b.rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{inline(c)}</td>)}</tr>)}</tbody>
        </table>
      </div>
      <Say x={b.say} />
    </figure>
  ),
  code: (b) => (
    <figure className="code">
      {b.label && <figcaption>{inline(b.label)}</figcaption>}
      <pre tabIndex={0}><code>{b.x}</code></pre>
      <Say x={b.say} />
    </figure>
  ),
  // a figure: its drawing when its module has one, else its caption alone; numbered in reading order, and one inside a fold has no number
  fig: (b, { n, example }) => <Figure id={b.id} n={n} cap={b.cap} example={example && example.name} />,
  more: (b, ctx) => (
    <details className="more">
      <summary>{inline(b.label)}</summary>
      <div>{(b.body || []).map((x, j) => <Block key={j} b={x} ctx={{ ...ctx, n: '', id: undefined }} />)}</div>
    </details>
  ),
  // the article's example system: a plain paragraph, its parts in a fold for whoever wants them (no card above the first section)
  example: (b, { example }) => {
    if (!example) return null
    return (
      <>
        <p className="example-line">{inline(example.text)}</p>
        {example.parts && example.parts.length > 0 && (
          <details className="more example-parts">
            <summary>{example.name}'s parts</summary>
            <div><dl>{example.parts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{inline(v)}</dd></div>)}</dl></div>
          </details>
        )}
      </>
    )
  },
  // a "try it" box: it links to this site's problem the card maps to (problem-links.json). A card with no equivalent here (tech.katta.cc's
  // challenges) is left out, and so is one inside a guide to a problem, whose first screen already has "Solve it on the canvas"
  lab: (b, { links, problems, article }) => {
    const slug = labProblem(b.to, links, problems)
    if (!slug || (article && article.section === 'interview-questions' && article.group !== 'start')) return null
    return (
      <aside className="try-lab">
        <p>{inline(b.x)}</p>
        <Link className="btn sm" to={`/problems/${encodeURIComponent(slug)}`}>{b.go || 'Try it'} <span aria-hidden="true">→</span></Link>
      </aside>
    )
  },
  type: (b) => (
    <article className="opt">
      <p className="opt-head">{b.name && <span className="mono">{b.name}</span>}<b>{sentence(b.kind || '')}</b></p>
      {b.what && <p>{inline(b.what)}</p>}
      <dl>
        {[['Good for', b.use], ['Watch out', b.avoid], ['Example', b.ex], ['Like', b.like]].filter(([, v]) => v).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{inline(v)}</dd></div>)}
      </dl>
      {b.more && b.more.length > 0 && <ul>{b.more.map((m, i) => <li key={i}>{inline(m)}</li>)}</ul>}
    </article>
  ),
  analogy: (b) => <aside className="analogy"><span className="mono">Think of it as</span><p>{inline(b.x)}</p></aside>,
}

// a block type this page does not know is drawn as its text if it has any, else skipped, so the rest of the article stays readable
const Block = ({ b, ctx }) => {
  const render = RENDERERS[b.t]
  if (render) return render(b, ctx)
  return b.x ? <p>{inline(b.x)}</p> : null
}

// The numbers of the body's own figures, in reading order from 1 (one inside a fold has none), by the block's index.
// WHY computed once per body and not while rendering: React may render blocks out of order, and a number must not depend on that.
export const figureNumbers = (body) => {
  const out = new Map()
  let n = 0
  body.forEach((b, i) => { if (b.t === 'fig') { n += 1; out.set(i, n) } })
  return out
}

// ids: the id of each h2 by block index (the contents link to them); ctx: { example, links, problems, article }
export const ArticleBlocks = ({ body, ids, ctx }) => {
  const numbers = figureNumbers(body)
  return body.map((b, i) => (
    <Fragment key={i}>
      <Block b={b} ctx={{ ...ctx, id: ids.get(i), n: numbers.get(i) || '' }} />
    </Fragment>
  ))
}
