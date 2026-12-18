// ui: the few small pieces every page shares (loading, error, chips), so states look the same everywhere
import { errorText } from './hooks.js'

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
export const ErrorBox = ({ error, onRetry }) => (
  <div className="state error-box" role="alert">
    <p className="error">{errorText(error)}</p>
    {onRetry && <button type="button" className="btn sm" onClick={onRetry}>Retry</button>}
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
export const DifficultyChip = ({ difficulty }) => <span className={`chip diff-${difficulty}`}>{difficulty}</span>
export const TopicChips = ({ topics }) => topics.map((t) => (
  <span className="chip" key={t}>{t}</span>
))
// the tick used in lists and the drawer: a check for solved or read, a dot for attempted, blank space when there is none
const TICK_MARK = { solved: '✓', read: '✓', attempted: '●' }
// `accepted` only changes the hover word and the spoken one: an Accepted problem is a solved one, and the lists say which kind
export const Tick = ({ status, accepted = false }) =>
  status ? (
    <span className={`tick tick-${status}`} title={accepted ? 'accepted' : status} aria-label={accepted ? 'Accepted' : undefined}>{TICK_MARK[status] || '✓'}</span>
  ) : (
    <span className="tick" />
  )
