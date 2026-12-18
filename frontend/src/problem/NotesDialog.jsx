// NotesDialog: "My notes" (FRONTEND.md 12 question 7): one private note per problem. It is kept only in this browser (notes.js) and is never sent to the server, which the
// dialog says in words so nobody keeps something there they expect to find on another device. Every change is written at once, so closing never loses a word.
import { useState } from 'react'
import { Modal } from './Modal.jsx'
import { NOTE_LIMIT, clampNote, readNote, writeNote } from './notes.js'

export const NotesDialog = ({ slug, onClose, onChange }) => {
  const [text, setText] = useState(() => readNote(window.localStorage, slug))
  const [kept, setKept] = useState(true)
  const change = (value) => {
    const t = clampNote(value)
    setText(t)
    setKept(writeNote(window.localStorage, slug, t))
    onChange(t.trim() !== '')
  }
  return (
    <Modal title="My notes" onClose={onClose} wide>
      <p className="muted small">Only you can see this, and only in this browser: it is not sent anywhere or saved with your work.</p>
      <textarea data-autofocus aria-label="Your note for this problem" className="notes-box" value={text} maxLength={NOTE_LIMIT} onChange={(e) => change(e.target.value)} placeholder="Ideas, trade-offs, what to try next" />
      {/* an empty box looks broken to a first-time reader, so say what it is for */}
      {text.trim() === '' && <p className="muted small">No notes yet. Write anything you want to remember for this problem; it is saved as you type.</p>}
      <div className="muted small counter">
        {text.length.toLocaleString()} / {NOTE_LIMIT.toLocaleString()}
        {!kept && <span className="error"> This browser would not keep the note; it is held until you leave the page.</span>}
      </div>
    </Modal>
  )
}
