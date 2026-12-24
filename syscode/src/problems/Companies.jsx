import { useMemo, useState } from 'react'
import { Icon } from '../shell/icons.jsx'
import { COMPANIES_NOTE, COMPANIES_TITLE, companyCounts } from './companies.js'

// Why plain text: no company logos, and the line under it says there is no link to them
// Why `bare`: a sheet has its own box and name, and a search field there would be covered by the keyboard
export function Companies({ problems, value, pick, bare }) {
  const [q, setQ] = useState('')
  // counted once per list, not per keystroke
  const counts = useMemo(() => companyCounts(problems), [problems])
  const list = counts.filter(([name]) => name.toLowerCase().includes(q.trim().toLowerCase()))
  const body = (
    <>
      <ul className="companies">
        {list.map(([name, count]) => (
          <li key={name}>
            <button type="button" aria-pressed={value === name} onClick={() => pick(value === name ? '' : name)}>
              {name}
              <em>{count}</em>
            </button>
          </li>
        ))}
        {!list.length && <li>No company matches.</li>}
      </ul>
      <p className="fine">{COMPANIES_NOTE}</p>
    </>
  )
  if (bare) return body
  return (
    <section className="card">
      <h2>{COMPANIES_TITLE}</h2>
      <label className="search">
        <Icon name="search" />
        <input type="search" placeholder="Search companies" aria-label="Search companies" value={q} onChange={(e) => setQ(e.target.value)} />
      </label>
      {body}
    </section>
  )
}
