// ServesList: the Serves tab of a server's or function's card: which of the problem's endpoints this part answers. The HLD judge has no code to read, so this list is
// how it knows who serves what (21-JUDGE-REWRITE.md section 6.2). The boxes come from the problem's own endpoint list; a part starts with the endpoints its callers'
// arrows reach, and the first change the reader makes is theirs from then on.
import { useId } from 'react'

// `endpoints` is describeProblem's list ({ key, title }); `value` the endpoint keys ticked now; `filled` true while the ticks are the starting ones nobody has changed;
// `onChange(list)` gets the whole new list, in the problem's order (so two ticks in any order make the same drawing).
export const ServesList = ({ endpoints, value, filled, onChange }) => {
  const group = useId()
  const toggle = (key, on) => {
    const next = new Set(value)
    if (on) next.add(key)
    else next.delete(key)
    onChange(endpoints.map((e) => e.key).filter((k) => next.has(k)))
  }
  return (
    <fieldset className="serves" data-testid="serves-list" aria-describedby={`${group}-note`}>
      <legend className="muted small">This part answers</legend>
      {endpoints.map((e) => (
        <label key={e.key} className="field inline">
          <input type="checkbox" checked={value.includes(e.key)} onChange={(ev) => toggle(e.key, ev.target.checked)} />
          <span><code>{e.key}</code> <span className="muted small">{e.title}</span></span>
        </label>
      ))}
      <p id={`${group}-note`} className="muted small">
        {filled
          ? 'Filled in from your arrows: every endpoint whose caller reaches this part. Untick what it should not answer.'
          : 'Chosen by you. It stays as you set it when you redraw the arrows.'}
      </p>
    </fieldset>
  )
}
