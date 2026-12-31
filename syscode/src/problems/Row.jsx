import { memo } from 'react'
import { Link } from '../Link.jsx'
import { store } from '../progress.js'
import { Icon } from '../shell/icons.jsx'
import { shownNumber } from './shown.js'

// the short words that fit the difficulty column
export const SHORT = { easy: 'Easy', medium: 'Med.', hard: 'Hard' }
// what the status column says to screen readers
const SAID = { solved: 'Solved', tried: 'Attempted', todo: 'Not started' }

// Why a mark and a word: status must not rely on colour alone
export function Status({ status, daily }) {
  if (daily)
    return (
      <span className="st daily">
        <Icon name="cal" />
        <span className="sr">Today's problem</span>
      </span>
    )
  return (
    <span className={status === 'solved' ? 'st ok' : `st ${status}`}>
      {status === 'solved' && <Icon name="check" />}
      {status === 'tried' && <i className="half" />}
      <span className="sr">{SAID[status]}</span>
    </span>
  )
}

// Why wrapped only when there is a mark: without LLD offered, the row is exactly what it was
export function Title({ halves, children }) {
  const title = <span className="title">{children}</span>
  if (!halves) return title
  return (
    <span className="halved">
      {title}
      <em className="halves">{halves} <span className="sr">passed</span></em>
    </span>
  )
}

// Why memo with plain values: a keystroke or one bookmark redraws only the rows that changed
export const Row = memo(function Row({ problem, status, marked, daily, next, tail, halves, onMarked }) {
  const { slug, title, topics, difficulty } = problem
  // Why a button beside the link: a control inside a link cannot be used on its own
  const mark = () => {
    store.setMark(slug, !marked)
    onMarked?.(marked)
  }
  return (
    <li className={next ? 'next' : undefined}>
      <Link className="row" to={`/problems/${slug}`}>
        <Status status={status} daily={daily} />
        <Title halves={halves}>
          {shownNumber(problem)}. {title}
        </Title>
        {/* Why replaceable: the profile says when it was solved, or the note, in the same column */}
        <span className="topic">{tail ?? topics[0]}</span>
        <span className={difficulty}>{SHORT[difficulty]}</span>
      </Link>
      <button type="button" className="icon later" aria-pressed={marked} aria-label={`Revise later: ${title}`} title="Revise later" onClick={mark}>
        <Icon name="mark" />
      </button>
    </li>
  )
})
