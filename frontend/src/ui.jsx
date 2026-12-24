// ui: the few small pieces every page shares (loading, error, chips), so states look the same everywhere
import { errorText } from './hooks.js'
import { difficultyLabel } from './problemList.js'

// Why bars as well as words: the words tell a screen reader what is happening, and the shimmering bars hold the space the content will fill,
// so the page does not jump when the data arrives. `rows` is how many bars to draw; aria-hidden because the words already say it.
export const Skeleton = ({ rows = 3 }) => (
  <div className="skel" aria-hidden="true">
    {Array.from({ length: rows }, (_, i) => <i key={i} className="skel-bar" style={{ '--w': `${i === rows - 1 ? 60 : 100 - (i % 3) * 8}%` }} />)}
  </div>
)

export const Loading = ({ what = 'Loading', rows = 3 }) => (
  <div className="state loading" role="status" aria-busy="true">
    <p className="muted small">{what}…</p>
    <Skeleton rows={rows} />
  </div>
)

// Why a Retry and a friendly line: an API that is down or a lost connection is common, and the reader needs a next step, not a raw error.
// `onRetry` is optional because some errors (a 4xx the API explained) are not fixed by asking again.
export const ErrorBox = ({ error, onRetry, children }) => (
  <div className="state error-box" role="alert">
    <p className="error">{errorText(error)}</p>
    {onRetry && <button type="button" className="btn sm" onClick={onRetry}>Retry</button>}
    {children}
  </div>
)

// Why one component: every empty list says what is missing and what to do next in the same voice; `children` is the action (a link or button).
export const EmptyState = ({ title, children }) => (
  <div className="state empty">
    <p><b>{title}</b></p>
    {children && <p className="muted">{children}</p>}
  </div>
)

// difficulty colours are classes so the stylesheet owns every colour
// capitalised through difficultyLabel, so the landing card, the lists and the problem page spell a difficulty the same way (K11)
export const DifficultyChip = ({ difficulty }) => <span className={`chip diff-${difficulty}`}>{difficultyLabel(difficulty)}</span>
export const TopicChips = ({ topics }) => topics.map((t) => (
  <span className="chip" key={t}>{t}</span>
))
// the tick used in lists and the drawer: a check for solved or read, a dot for attempted, blank space when there is none
const TICK_MARK = { solved: '✓', read: '✓', attempted: '●' }
// `accepted` only changes the hover word and the spoken one: an Accepted problem is a solved one, and the lists say which kind. Every stored Accepted is the old judge's, so the words say so.
export const Tick = ({ status, accepted = false }) =>
  status ? (
    <span className={`tick tick-${status}`} title={accepted ? 'accepted (old judge)' : status} aria-label={accepted ? 'Accepted (old judge)' : undefined}>{TICK_MARK[status] || '✓'}</span>
  ) : (
    <span className="tick" />
  )

// Why a word and not only a colour: the design half of a problem is done (Design Accepted), shown beside the status until the whole problem is Accepted. A screen reader reads the same words.
// Why `old`: a stored mark came from the old judge, which checked other things, so it must not read as a pass of the judge the page has now
// `solved`: the code passed too, so the hover words must not say it is still to be done
export const HldMark = ({ old = false, solved = false }) => <span className="hld-mark" title={solved ? 'The design passed' : 'The design passed; the code is not done yet'}>{old ? 'HLD done (old judge)' : 'HLD done'}</span>

// The LLD judge's Submit passed: the design and the code are done. Why its own word beside "HLD done": the two are passed separately
export const LldMark = () => <span className="hld-mark solved-mark" title="The design and the code passed every test">Solved</span>

// The problem status icon of the lists (problems list, dashboard): a tick in a ring for solved, a half-filled ring for attempted, an empty ring for nothing. `status` is
// statusOf's answer ('solved' | 'attempted' | 'todo'). Why drawn as SVG and not text glyphs: the half-circle character is missing from many fonts and fell back to a sliver, and an SVG
// is the same size and weight everywhere. Why `accepted` and `started` only change the words: the judge's Accepted is a solved problem (the same tick) and work held on this device is an
// attempt (the same half ring), and a reader or a screen reader is told which kind it is.
// `words` replaces the words where the caller knows better what was passed (an HLD pass is not the whole problem solved)
export const StatusMark = ({ status, accepted = false, started = false, words = '' }) => {
  const label = words || (status === 'solved' ? (accepted ? 'Accepted (old judge)' : 'Solved') : status === 'attempted' ? (started ? 'Started on this device' : 'Attempted') : 'Not started')
  return (
    <span className={`pmark pmark-${status}`} role="img" aria-label={label} title={label}>
      <svg viewBox="0 0 20 20" style={{ width: '1.125rem', height: '1.125rem' }} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="10" cy="10" r="7.5" />
        {status === 'solved' && <path d="M6.4 10.3l2.4 2.4 4.8-5" />}
        {status === 'attempted' && <path d="M10 2.5a7.5 7.5 0 0 1 0 15z" fill="currentColor" stroke="none" />}
      </svg>
    </span>
  )
}
