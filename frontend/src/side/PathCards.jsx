// PathCards: one "study plan" card per learning path (each article section, and optionally the problems), each with its progress bar and what to open next
// (FRONTEND.md 3.4, 3.7). On the problems list the row scrolls sideways; on the dashboard the same cards wrap into a grid. All numbers come from progressLine over the
// shared lists and ticks, so drawing the cards makes no request.
import { useMemo } from 'react'
import { Link } from '../router.js'
import { SECTIONS, lessonPath, sectionPath } from '../learn/sections.js'
import { splitTitle } from '../learn/order.js'
import { progressLine } from '../dashboard.js'
import { PLACES } from '../shell/places.js'

const colourOf = (id) => (PLACES.find((p) => p.id === id) || {}).colour || 'mist'

const Card = ({ to, colour, name, done, total, next, unit, flag }) => (
  <li className="path-li">
    {/* the pastel is only the card's accent edge and bar: the text stays the page's ink, so contrast holds in both themes */}
    <Link to={to} className="path-card" style={{ '--acc': `var(--${colour})`, '--acc-edge': `var(--${colour}-edge)` }}>
      <span className="path-top">
        <b>{name}</b>
        {flag && <span className="path-flag">{flag}</span>}
      </span>
      <span className="path-bar" role="img" aria-label={`${done} of ${total} ${unit}`}><i style={{ '--w': total ? done / total : 0 }} /></span>
      <span className="path-count mono">{done}<span className="muted">/{total}</span> <span className="muted">{unit}</span></span>
      <small className="muted path-next">{total > 0 && done >= total ? 'All done' : next ? `Next: ${next}` : ' '}</small>
    </Link>
  </li>
)

export const PathCards = ({ learn, articleMap, problems, problemMap, grid = false, withProblems = false, weakest = false }) => {
  const line = useMemo(() => progressLine(learn, articleMap, problems, problemMap), [learn, articleMap, problems, problemMap])
  // the first unread article of each section, found once per change of ticks (not per card render)
  const nextBySection = useMemo(() => {
    const out = {}
    for (const s of SECTIONS) {
      const first = (learn.sections.get(s.id) || []).flatMap((g) => g.items).find((i) => !articleMap[i.article.slug])
      out[s.id] = first ? { title: splitTitle(first.article.title)[0], to: lessonPath(first.article) } : null
    }
    return out
  }, [learn, articleMap])
  const firstOpen = useMemo(() => (problems || []).find((p) => !(problemMap[p.slug] && problemMap[p.slug].status === 'solved')), [problems, problemMap])

  return (
    <ul className={`path-row${grid ? ' grid' : ''}`} aria-label="Study paths">
      {line.parts.filter((p) => p.total > 0).map((p) => (
        <Card key={p.id} to={sectionPath(p.id)} colour={colourOf(p.id)} name={p.name} done={p.done} total={p.total} unit="read"
          next={nextBySection[p.id] && nextBySection[p.id].title} flag={weakest && line.weakest && line.weakest.id === p.id && p.done < p.total ? 'Weakest' : null} />
      ))}
      {withProblems && line.problems.total > 0 && (
        <Card to="/problems" colour="sky" name="Problems" done={line.problems.done} total={line.problems.total} unit="solved" next={firstOpen && firstOpen.title} />
      )}
    </ul>
  )
}
