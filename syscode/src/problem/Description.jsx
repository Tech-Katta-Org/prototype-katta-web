import { useState } from 'react'
import { Link } from '../Link.jsx'
import { halvesOf, useStore } from '../progress.js'
import { COMPANIES_NOTE, COMPANIES_TITLE, companiesOf } from '../problems/companies.js'
import { SHORT } from '../problems/Row.jsx'
import { Icon } from '../shell/icons.jsx'
import { Endpoint } from './Endpoint.jsx'
import { QuickCheck } from './QuickCheck.jsx'
import { Rich } from './Rich.jsx'
import { constraints, quickCheck } from './statement.js'

const LEVEL = { easy: 'Easy', medium: 'Medium', hard: 'Hard' }

// Why folded: topics and companies can give the approach away
function Chips({ title, names, note }) {
  const [open, setOpen] = useState(false)
  if (!names.length) return null
  return (
    <>
      <button type="button" className="chip" aria-expanded={open} onClick={() => setOpen(!open)}>
        {title}
        <Icon name="down" />
      </button>
      {open && (
        <p className="more">
          {names.map((name) => (
            <span key={name} className="chip">
              {name}
            </span>
          ))}
          {note && <small>{note}</small>}
        </p>
      )}
    </>
  )
}

const Story = ({ blocks }) =>
  blocks.map((b, i) => {
    if (b.t === 'p')
      return (
        <p key={i}>
          <Rich text={b.x} />
        </p>
      )
    const List = b.ordered ? 'ol' : 'ul'
    return (
      <List key={i} className="bullets">
        {b.items.map((item, j) => (
          <li key={j}>
            <Rich text={item} />
          </li>
        ))}
      </List>
    )
  })

// Why only problems that are in the list: a related slug without a page would be a dead link
function Similar({ slugs }) {
  const found = useStore().problems.filter((p) => slugs.includes(p.slug))
  if (!found.length) return null
  return (
    <details className="fold">
      <summary>Similar problems</summary>
      <div>
        {found.map((p) => (
          <Link key={p.slug} className="similar" to={`/problems/${p.slug}`}>
            <span>
              {p.number}. {p.title}
            </span>
            <span className={p.difficulty}>{SHORT[p.difficulty]}</span>
          </Link>
        ))}
      </div>
    </details>
  )
}

// Why in this order: the story, then each call, then the limits a design must hold
export function Description({ problem, extra }) {
  const { number, slug, title, difficulty, topics, related, description } = problem
  const { progress } = useStore()
  // Why two marks: HLD and LLD are passed apart, and one "Solved" would not say which
  const passed = halvesOf(slug, progress)
  const check = quickCheck(description.endpoints)
  return (
    <article className="prose">
      <div className="ptitle">
        <h1>
          {number}. {title}
        </h1>
        {/* Why one box: the two marks then stand on one line, as in the list */}
        {(passed.hld || passed.lld) && (
          <span className="solvedtags">
            {['hld', 'lld'].map(
              (half) =>
                passed[half] && (
                  <span key={half} className="solvedtag">
                    {half.toUpperCase()} passed <Icon name="check" />
                  </span>
                ),
            )}
          </span>
        )}
      </div>
      <div className="meta">
        <span className={`chip ${difficulty}`}>{LEVEL[difficulty]}</span>
        <Chips title="Topics" names={topics} />
        <Chips title={COMPANIES_TITLE} names={companiesOf(title)} note={COMPANIES_NOTE} />
      </div>
      <Story blocks={description.story} />
      {description.endpoints.map((ep) => (
        <Endpoint key={ep.key} ep={ep} />
      ))}
      {check && <QuickCheck check={check} />}
      <h3>Constraints</h3>
      <ul className="bullets">
        {constraints(description).map((line, i) => (
          <li key={i}>
            <Rich text={line} />
          </li>
        ))}
      </ul>
      <Similar slugs={related.problems} />
      {extra}
    </article>
  )
}
