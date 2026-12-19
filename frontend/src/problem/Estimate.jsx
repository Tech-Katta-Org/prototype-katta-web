// Estimate (K8): a folded block under the Goals with each part's expected load at the problem's headroom traffic against its capacity, from the core's own scale
// model (estimate.js), recomputed after edits with no Run. Folded by default, and computed only while open, so a reader who never opens it pays nothing.
import { useState } from 'react'
import { estimateText, headroomOf } from './estimate.js'
import { useEstimate } from './useEstimate.js'

export const Estimate = ({ judge, doc, catalog, roles }) => {
  const [open, setOpen] = useState(false)
  const rows = useEstimate(judge, doc, catalog, roles, open)
  if (!judge || !judge.traffic || !Array.isArray(judge.functions) || judge.functions.length === 0) return null
  const h = headroomOf(judge)
  return (
    <details className="estimate fold-row" data-testid="estimate" open={open} onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary>Estimate <span className="muted small">load at {h}x peak ({Math.round(judge.traffic.peakRps * h).toLocaleString('en-US')} req/s) per part</span></summary>
      {open && rows.length === 0 && <p className="muted small">Working it out…</p>}
      <ul className="estimate-list">
        {/* Why the status as a class and in the words: colour alone is not enough */}
        {rows.map((r) => <li key={r.id} className={`estimate-${r.status}`} data-status={r.status}>{estimateText(r)}</li>)}
      </ul>
      <p className="muted small">The same model as the scale tests, before your code exists, so a rough guide: Run checks it for real.</p>
    </details>
  )
}
