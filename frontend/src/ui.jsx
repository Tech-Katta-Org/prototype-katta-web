// ui: the few small pieces every page shares (loading, error, chips), so states look the same everywhere
import { errorText } from './hooks.js'

export const Loading = ({ what = 'Loading' }) => <p className="state muted">{what}…</p>
export const ErrorBox = ({ error }) => (
  <p className="state error" role="alert">
    {errorText(error)}
  </p>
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
