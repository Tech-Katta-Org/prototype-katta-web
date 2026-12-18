// SolvedRing: "solved out of total" as a ring split by difficulty, with the Easy / Medium / Hard counts beside it (FRONTEND.md 3.10).
// SVG so it is sharp at any size; the arc lengths are plain arithmetic on the counts, drawn in the difficulty colours the lists already use.
const R = 54
const CIRC = 2 * Math.PI * R
const BANDS = [
  { id: 'easy', name: 'Easy', colour: 'var(--ok-fill)' },
  { id: 'medium', name: 'Medium', colour: 'var(--warn-fill)' },
  { id: 'hard', name: 'Hard', colour: 'var(--alert-fill)' },
]

export const SolvedRing = ({ solved, attempting, acceptance }) => {
  const total = solved.all.total
  // Why each arc is a share of ALL problems and not of solved ones: an empty ring then reads "nothing solved yet" and a full one "everything", like the number in the middle.
  // The offsets stack the three arcs one after another around the ring.
  let used = 0
  const arcs = BANDS.map((b) => {
    const len = total ? (solved[b.id].solved / total) * CIRC : 0
    const arc = { ...b, len, offset: used }
    used += len
    return arc
  })
  const rate = acceptance.rate === null ? '–' : `${(acceptance.rate * 100).toFixed(1)}%`

  return (
    <div className="pf-solved">
      <div className="pf-ring" role="img" aria-label={`${solved.all.solved} of ${total} problems solved`}>
        <svg viewBox="0 0 128 128" width="128" height="128" aria-hidden="true">
          <circle className="pf-track" cx="64" cy="64" r={R} />
          {/* rotated so the first arc starts at the top (12 o'clock), the way a progress ring is read */}
          <g transform="rotate(-90 64 64)">
            {arcs.map((a) => a.len > 0 && (
              <circle key={a.id} cx="64" cy="64" r={R} fill="none" stroke={a.colour} strokeWidth="10" strokeDasharray={`${Math.max(a.len - 1.5, 0.5)} ${CIRC}`} strokeDashoffset={-a.offset} />
            ))}
          </g>
        </svg>
        <div className="pf-ring-mid">
          <b>{solved.all.solved}</b>
          <span className="muted small">/ {total} solved</span>
        </div>
      </div>
      <ul className="pf-bands">
        {BANDS.map((b) => (
          <li key={b.id}>
            <span className="pf-band-h"><i style={{ background: b.colour }} aria-hidden="true" />{b.name}</span>
            <b className="mono">{solved[b.id].solved}<span className="muted">/{solved[b.id].total}</span></b>
          </li>
        ))}
        <li className="pf-extra">
          <span className="muted small">Acceptance</span>
          <b className="mono">{rate}</b>
        </li>
        {attempting > 0 && (
          <li className="pf-extra">
            <span className="muted small">Attempting</span>
            <b className="mono">{attempting}</b>
          </li>
        )}
      </ul>
    </div>
  )
}
