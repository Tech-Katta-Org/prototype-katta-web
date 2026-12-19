// Goals (K6): the problem's goals as a checklist at the top of the Description, so the reader sees what "done" means and which goals the design meets
// without reading the requirements as a wall of text. The rows are goals.js goalsOf's; this file only draws them. Open by default, a native <details> so it
// folds from the keyboard with no state.
import { MET, UNMET } from './goals.js'

// Why a mark and a word: colour and a symbol alone are not enough (the same rule as the contract table's "Not defined yet")
const MARK = { met: '✓', unmet: '✗', unchecked: '○' }
const WORD = { met: 'Met', unmet: 'Not met', unchecked: 'Not checked yet' }

// `onPart(id)` selects a part on the canvas, `onResult()` opens the latest result; a row's link uses whichever the row points at
// `note`: the label of a what-if Run (K7) whose result the rows show, so a measured row is never read as a normal Run's
export const Goals = ({ rows, onPart, onResult, note = null }) => {
  if (!rows || rows.length === 0) return null
  const met = rows.filter((r) => r.state === MET).length
  return (
    <details className="goals fold-row" open data-testid="goals">
      <summary>Goals <span className="muted small">{met} of {rows.length} met</span>{note && <span className="what-if-note small"> · {note}</span>}</summary>
      <ul className="goals-list">
        {rows.map((r) => (
          <li key={r.id} className={`goal goal-${r.state}`} data-state={r.state}>
            <span className="goal-mark" aria-hidden="true">{MARK[r.state]}</span>
            <span className="sr-only">{WORD[r.state]}: </span>
            <span className="goal-text">
              {r.label}
              {r.detail && <span className="muted small"> · {r.detail}</span>}
              {r.reason && <span className="goal-reason small"> {r.state === UNMET ? '— ' : ''}{r.reason}</span>}
              {r.state === UNMET && <GoalLink r={r} onPart={onPart} onResult={onResult} />}
            </span>
          </li>
        ))}
      </ul>
    </details>
  )
}

// The one link of a row not met: the part where it breaks, else the result that says why
const GoalLink = ({ r, onPart, onResult }) => {
  if (r.part && onPart) return <> <button type="button" className="link-btn small" onClick={() => onPart(r.part)}>Show {r.partName || 'the part'}</button></>
  if (r.toResult && onResult) return <> <button type="button" className="link-btn small" onClick={onResult}>See the result</button></>
  return null
}
