// SubmissionsTab: the reader's last 50 submissions on this problem (FRONTEND.md 7.4). Each row says the verdict (a colour and always the word), how many visible tests passed,
// whether the hidden ones did, the score band and when. Opening one shows its stored result, canvas and files read-only, with "Restore this version", which asks first.
import { useEffect, useState } from 'react'
import * as api from '../api.js'
import { Loading } from '../ui.jsx'
import { toneOf } from './result.js'
import { TestResult } from './TestResult.jsx'
import { canvasSummary, phaseLabel, rowHidden, rowVerdict, scoreText, submitErrorText, visibleCount, whenText } from './submit.js'

// one row: a real button, so a keyboard opens it
const Row = ({ row, onOpen }) => {
  const done = row.status === 'done'
  return (
    <li>
      <button type="button" className="sub-row" onClick={() => onOpen(row.id)}>
        <span className="sub-verdict-cell">
          <span className={`sub-verdict tone-${done ? toneOf(row.verdict) : 'info'}`}>{rowVerdict(row)}</span>
          {/* which half was judged, in words; nothing for an old row that has none */}
          {phaseLabel(row) && <span className="sub-phase small muted" data-testid="sub-phase">{phaseLabel(row)}</span>}
          {/* the honest mark (API-DESIGN 3.1.2): said in words under the verdict, never by colour alone */}
          {row.solvedWithSolution && <span className="sub-assisted small" data-testid="sub-assisted">Solved with solution</span>}
        </span>
        <span className="sub-cell">{visibleCount(row) && `${visibleCount(row)} visible`}</span>
        <span className="sub-cell">{rowHidden(row)}</span>
        <span className="sub-cell">{scoreText(row.score)}</span>
        <span className="sub-when muted small">{whenText(row.createdAt)}</span>
      </button>
    </li>
  )
}

// The canvas of a stored submission as words. Its own component so a test can render it with arrows that read the same.
// Arrows are keyed by position: two arrows can say the same words ("App server calls SQL database" from two servers with no labels), so the text alone is not a unique
// key (React then drops or repeats rows). The list never reorders, so the position is a safe key.
export const CanvasSummary = ({ summary }) => (
  <ul className="sub-canvas" aria-label="Parts and arrows of this submission">
    {summary.parts.map((p) => <li key={p.id}>{p.name} <span className="muted small">{p.kind}</span></li>)}
    {summary.arrows.map((a, i) => <li key={i}>{a}</li>)}
    {summary.parts.length === 0 && <li className="muted">No parts</li>}
  </ul>
)

// One stored submission, read only: its result as the Result tab shows it, the parts and arrows of its canvas as words, and each file's code in a box that cannot be edited.
const Detail = ({ slug, id, catalog, onBack, onRestore }) => {
  const [data, setData] = useState({ state: 'loading' })
  useEffect(() => {
    let live = true
    setData({ state: 'loading' })
    api.getSubmission(slug, id).then(
      (r) => live && setData({ state: 'ready', submission: r.submission }),
      (err) => live && setData({ state: 'error', message: submitErrorText(err) }),
    )
    return () => {
      live = false
    }
  }, [slug, id])

  if (data.state === 'loading') return <Loading what="Opening the submission" />
  if (data.state === 'error') return <div><button type="button" className="btn sm" onClick={onBack}>Back to the list</button><p className="error" role="alert">{data.message}</p></div>
  const s = data.submission
  // a row still queued or running has no canvas yet; the list shows it, and Result follows it
  if (s.status !== 'done') return <div><button type="button" className="btn sm" onClick={onBack}>Back to the list</button><p className="muted">This submission is still being judged ({s.status}).</p></div>
  const summary = canvasSummary(s.canvas, (cid) => (catalog.byId.get(cid) ? catalog.byId.get(cid).title : cid))
  const files = (s.files && s.files.files) || {}
  const doc = { nodes: (s.canvas && s.canvas.nodes) || [], groups: (s.canvas && s.canvas.groups) || [], edges: (s.canvas && s.canvas.edges) || [] }
  return (
    <div className="sub-detail" data-testid="submission-detail">
      <div className="sub-actions">
        <button type="button" className="btn sm" onClick={onBack}>Back to the list</button>
        <button type="button" className="btn sm primary" onClick={() => onRestore(s)}>Restore this version</button>
      </div>
      <p className="muted small">{whenText(s.createdAt)} · read only{s.solvedWithSolution ? ' · Solved with solution' : ''}</p>
      <TestResult run={{ phase: 'done', result: s }} doc={doc} files={{ files }} onSelect={() => {}} onOpenFile={() => {}} submitted />
      <h4>Canvas</h4>
      <CanvasSummary summary={summary} />
      <h4>Files</h4>
      {Object.keys(files).length === 0 && <p className="muted small">No files</p>}
      {Object.entries(files).map(([path, text]) => (
        <details key={path} className="sub-file">
          <summary>{path}</summary>
          <pre tabIndex={0} aria-label={`Code of ${path}, read only`}>{text}</pre>
        </details>
      ))}
    </div>
  )
}

export const SubmissionsTab = ({ slug, signedIn, list, catalog, onRestore }) => {
  const [open, setOpen] = useState(null)
  // a different problem is a different list: an opened submission of the old one must not stay on screen
  useEffect(() => setOpen(null), [slug])
  if (!signedIn) return <p className="muted">Sign in to see your submissions here.</p>
  if (open) return <Detail slug={slug} id={open} catalog={catalog} onBack={() => setOpen(null)} onRestore={onRestore} />
  if (list.state === 'loading' && list.rows.length === 0) return <Loading what="Loading your submissions" />
  if (list.state === 'error') return <p className="error" role="alert">{list.message || 'Could not load your submissions.'}</p>
  if (list.rows.length === 0) return <p className="muted">No submissions yet. Submit your design to see the verdict here.</p>
  return (
    <ul className="sub-list" aria-label="Your last submissions, newest first">
      {list.rows.map((r) => <Row key={r.id} row={r} onOpen={setOpen} />)}
    </ul>
  )
}
