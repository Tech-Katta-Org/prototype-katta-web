// Why this file: whose parts the side bar lists, as one small choice of four
import { CHOICES } from './groups.js'

// Why radio buttons by hand: arrow keys move and pick, and Tab stops once, as a reader expects of one choice
export function CloudChoice({ value, onChange }) {
  const keys = (event) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key]
    if (!step) return
    // handled here: the drawing must not take the same arrow press
    event.preventDefault()
    const next = (CHOICES.findIndex(([id]) => id === value) + step + CHOICES.length) % CHOICES.length
    onChange(CHOICES[next][0])
    event.currentTarget.children[next].focus()
  }
  return (
    <div className="pcloud" role="radiogroup" aria-label="Parts of" onKeyDown={keys}>
      {CHOICES.map(([id, name]) => (
        <button key={id} type="button" role="radio" aria-checked={value === id} tabIndex={value === id ? 0 : -1} onClick={() => onChange(id)}>
          {name}
        </button>
      ))}
    </div>
  )
}
