// Why this file: a closed gate in one short line under the bar's buttons, where a phone shows it at once
export function GateLine({ gate, onHld }) {
  // Why the focus moves: this button leaves the screen with the mode, and the focus must not fall to the top of the page
  const back = (event) => {
    event.currentTarget.closest('.actions').querySelector('.mode button').focus()
    onHld()
  }
  return (
    <div className="gatebar">
      <p role="status">{gate?.message ?? 'Checking your design.'}</p>
      {gate && (
        <button type="button" className="btn primary" onClick={back}>
          Go to HLD
        </button>
      )}
      {gate?.kept && <p className="quiet">Your code is kept.</p>}
    </div>
  )
}
