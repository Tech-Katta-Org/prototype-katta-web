// SubmissionsTab: the reader's past Submits on this problem, for HLD, for LLD and to the old judge, newest first: verdict, time, counts and the failed tests' titles.
// It only draws: submissionsList.js reads and merges the two lists. It sits beside the two judges and imports neither.
import { Loading } from '../ui.jsx'
import { countsOf, failedOf, useSubmissions, when } from './submissionsList.js'

const Row = ({ row }) => (
  <li data-testid="submission-row">
    <p>
      <span className={row.passed ? 'ok-text' : 'error'} aria-hidden="true">{row.passed ? '✓' : row.status && row.status !== 'done' ? '·' : '✗'}</span>{' '}
      <strong>{row.title}</strong> <span className="muted small">{row.label || `Submit for ${row.kind}`}, {when(row.createdAt)}{countsOf(row)}</span>
    </p>
    {row.failed?.length > 0 && <p className="small muted">{failedOf(row)}</p>}
  </li>
)

// `open`: the tab is on screen, so the lists are read again each time it is opened (a Submit may have been made since, on either screen)
export const SubmissionsTab = ({ slug, signedIn, userId, open, stamp }) => {
  const list = useSubmissions({ slug, on: signedIn && open, userId, stamp })
  if (!signedIn) return <p className="muted">Sign in to see your submissions.</p>
  if (!list.rows) return list.error ? <p className="error" role="alert">Could not read your submissions. Open the tab again to retry.</p> : <Loading what="Reading your submissions" />
  if (!list.rows.length) return <p className="muted">No Submit yet.</p>
  return (
    <div data-testid="submissions">
      {list.error && <p className="error small" role="alert">Some could not be read. Open the tab again to retry.</p>}
      <ul className="submissions">
        {list.rows.map((row) => <Row key={row.id} row={row} />)}
      </ul>
      <p className="muted small">The newest 20 Submits for HLD and for LLD are kept.</p>
    </div>
  )
}
