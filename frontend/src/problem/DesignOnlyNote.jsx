// DesignOnlyNote: says that Run and Submit judge the design alone while there is no code to run, and that the reader can write the code too (owner, 2026-12-19).
// Why it is said before a Run and again on the result: a reader who sees "Design Accepted" must know that no code was tested, and that coding is open to them.
// `onCode` (optional) opens the first part still to code; without it (no part that takes code yet, a past submission) the note is text only.
export const DesignOnlyNote = ({ judged = false, onCode = null }) => (
  <div className="design-only" role="note" data-testid="design-only">
    <p>
      <strong>Design only.</strong>{' '}
      {judged ? 'The judge checked your design. No code was run.' : 'No code to run yet, so Run and Submit will check your design.'}{' '}
      {onCode ? 'You can code the parts too.' : 'You can also code each part you add.'}{' '}
      <span className="muted">Only a design with working code marks the problem solved.</span>
    </p>
    {onCode && <button type="button" className="btn ghost sm" onClick={onCode}>Write code</button>}
  </div>
)
