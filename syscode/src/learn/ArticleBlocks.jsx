// Why this file: the body of an article is a list of blocks in tech.katta.cc's shapes, which are not the shapes of the problem pages, so they have a renderer of their own.
// Every word goes out as plain React text, so nothing in a content file can become HTML
import { Fragment } from 'react'
import { ArticleFigure } from './ArticleFigure.jsx'
import { inline } from './inline.jsx'
import { LABS_OPEN } from './labs.js'

// Why its own line under a table or code: it is the sentence to say aloud in an interview
const Say = ({ text }) =>
  text ? (
    <p className="asay">
      <span>Say it</span>
      {inline(text)}
    </p>
  ) : null

// Why scrolls by itself and takes focus: a wide block must not widen the page, and a keyboard must reach what is cut off
const Scroll = ({ name, children }) => (
  <div className="ascroll" role="region" aria-label={name} tabIndex={0}>
    {children}
  </div>
)

// Why one table of kinds: a test compares it with every kind the content uses and with the build's list
export const RENDERERS = {
  h2: (b, { id }) => <h2 id={id}>{inline(b.x)}</h2>,
  h3: (b) => <h3>{inline(b.x)}</h3>,
  p: (b) => <p>{inline(b.x)}</p>,
  list: (b) => (
    <ul className="alist">
      {b.items.map((item, i) => (
        <li key={i}>{inline(item)}</li>
      ))}
    </ul>
  ),
  table: (b) => (
    <figure className="atbl">
      {b.label && <figcaption>{inline(b.label)}</figcaption>}
      <Scroll name={b.label ?? 'Table'}>
        <table>
          <thead>
            <tr>
              {b.head.map((cell, i) => (
                <th key={i}>{inline(cell)}</th>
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
      </Scroll>
      <Say text={b.say} />
    </figure>
  ),
  code: (b) => (
    <figure className="acode">
      {b.label && <figcaption>{inline(b.label)}</figcaption>}
      <Scroll name={b.label ?? 'Code'}>
        <pre>{b.x}</pre>
      </Scroll>
      <Say text={b.say} />
    </figure>
  ),
  fig: (b, { n, drawings, example }) => <ArticleFigure id={b.id} from={drawings?.[b.id]} n={n} cap={b.cap} example={example.name} />,
  // Why no number inside: figures are counted in the reading order of the open text
  more: (b, ctx) => (
    <details className="amore">
      <summary>{inline(b.label)}</summary>
      <div>
        {b.body.map((inner, i) => (
          <Block key={i} block={inner} ctx={{ ...ctx, n: '', id: undefined }} />
        ))}
      </div>
    </details>
  ),
  // the made-up system the articles explain with: its sentence in the text, its parts folded for whoever wants them
  example: (_, { example }) => (
    <>
      <p>{inline(example.text)}</p>
      {example.parts?.length > 0 && (
        <details className="amore">
          <summary>{`${example.name}'s parts`}</summary>
          <dl>
            {example.parts.map(([name, what]) => (
              <div key={name}>
                <dt>{name}</dt>
                <dd>{inline(what)}</dd>
              </div>
            ))}
          </dl>
        </details>
      )}
    </>
  ),
  // one kind of a thing: its name, what it is, when to use it and when not
  type: (b) => (
    <article className="aopt">
      <p className="ahead">
        {b.name && <span>{b.name}</span>}
        <b>{b.kind}</b>
      </p>
      {b.what && <p>{inline(b.what)}</p>}
      <dl>
        {[['Good for', b.use], ['Watch out', b.avoid], ['Example', b.ex], ['Like', b.like]].map(
          ([name, text]) =>
            text && (
              <div key={name}>
                <dt>{name}</dt>
                <dd>{inline(text)}</dd>
              </div>
            ),
        )}
      </dl>
      {b.more?.length > 0 && (
        <ul className="alist">
          {b.more.map((item, i) => (
            <li key={i}>{inline(item)}</li>
          ))}
        </ul>
      )}
    </article>
  ),
  analogy: (b) => (
    <aside className="aanalogy">
      <span>Think of it as</span>
      <p>{inline(b.x)}</p>
    </aside>
  ),
  // Why nothing: labs are closed for now (labs.js), and nothing of one may be announced
  lab: (b) => (LABS_OPEN ? <p>{inline(b.x)}</p> : null),
}

// Why the fallback: a kind this page does not know must cost its drawing, not the article
function Block({ block, ctx }) {
  if (Object.hasOwn(RENDERERS, block.t)) return RENDERERS[block.t](block, ctx)
  return block.x ? <p>{inline(block.x)}</p> : null
}

export function ArticleBlocks({ article, example }) {
  const ids = new Map(article.headings.map(({ at, id }) => [at, id]))
  // Why counted before drawing: a number must not depend on the order React happens to render in
  let count = 0
  const numbers = article.body.map((block) => (block.t === 'fig' ? ++count : ''))
  return article.body.map((block, i) => (
    <Fragment key={i}>
      <Block block={block} ctx={{ example, drawings: article.drawings, id: ids.get(i), n: numbers[i] }} />
    </Fragment>
  ))
}
