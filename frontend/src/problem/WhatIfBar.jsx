// WhatIfBar (K7): the console's "Try it" controls. They set how the next Run is judged (traffic and one failed part); Run itself stays the one button, so a
// reader learns one way to judge. Why the state lives in the page: Run reads it there (whatIf.js builds the judge copy).
import { MULTS, isWhatIf } from './whatIf.js'

// `value` is { mult, fail } (fail '' for none); `parts` [{ id, name }] from failableParts; `onChange` gets the next value
export const WhatIfBar = ({ value, parts, onChange }) => (
  <div className="what-if" role="group" aria-label="Try it: what-if controls" data-testid="what-if">
    <span className="what-if-title">Try it</span>
    <span className="what-if-mults" role="radiogroup" aria-label="Traffic">
      {MULTS.map((m) => (
        <button key={m} type="button" role="radio" aria-checked={value.mult === m} className={`chip${value.mult === m ? ' on' : ''}`} onClick={() => onChange({ ...value, mult: m })}>
          {m === 1 ? '1x' : `${m}x peak`}
        </button>
      ))}
    </span>
    <label className="what-if-fail">
      Fail a part{' '}
      <select value={value.fail} onChange={(e) => onChange({ ...value, fail: e.target.value })}>
        <option value="">None</option>
        {parts.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
      </select>
    </label>
    {/* Why the hint changes: the reader must know the next Run is a what-if, not a normal Run, before pressing it */}
    <span className="muted small">{isWhatIf(value) ? 'Run judges this what-if. It is not a Submit.' : 'Pick a traffic or a part to fail, then Run.'}</span>
  </div>
)
