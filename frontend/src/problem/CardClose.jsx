// CardClose: the × of a card that is a bottom sheet on a phone. Why it exists: on a desktop a click on the empty drawing deselects and so closes the card, but on a
// phone the sheet covers half the drawing and the empty strip left is small, so the card needs a button of its own. CSS shows it on phones only.
export const CardClose = ({ onClose }) => (
  <button type="button" className="icon-btn sm card-close" onClick={onClose} aria-label="Close the card" title="Close">×</button>
)
