// Why this file: the card's rows about cloud services, apart so that the card stays readable
import { catalog } from './catalog.js'
import { CHOICES } from './groups.js'

const OFFERED = CHOICES.slice(1)
// whose documentation a link leads to
const DOCS = { aws: 'AWS docs', azure: 'Azure docs', gcp: 'Google Cloud docs' }

// Why made once: which services fill a block never changes. A block without any, as the client, gets no row
const CHOICES_OF = new Map()
for (const c of catalog.components) if (c.provider) CHOICES_OF.set(c.block, [...(CHOICES_OF.get(c.block) ?? []), c])

// Why a native select: it is compact, groups by cloud, and keyboards, screen readers and phones already know it
export function ServiceChoice({ part, block, onChange }) {
  const services = CHOICES_OF.get(block)
  if (!services) return null
  return (
    <label className="row">
      <span>Service</span>
      <select aria-label="Cloud service for this part" value={part.id} onChange={(e) => onChange(e.target.value)}>
        <option value={block}>Plain {catalog.byId.get(block).title}</option>
        {/* a drawing saved when more clouds were offered keeps its part until the reader picks another */}
        {part.provider && !OFFERED.some(([cloud]) => cloud === part.provider) && <option value={part.id}>{part.title}</option>}
        {OFFERED.map(([cloud, name]) => {
          const own = services.filter((s) => s.provider === cloud)
          return (
            own.length > 0 && (
              <optgroup key={cloud} label={name}>
                {own.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}
              </optgroup>
            )
          )
        })}
      </select>
    </label>
  )
}

// What a service is, where its maker documents it, and a few of its limits. `about` is null until the services' words have arrived
export function ServiceFacts({ part, about, plain }) {
  const limits = about?.limits
  return (
    <>
      {about && <p className="muted small">{about.summary}</p>}
      {about && (
        <a className="link small" href={about.docs} target="_blank" rel="noopener noreferrer" aria-label={`${DOCS[part.provider]}: ${part.title}, opens in a new tab`}>
          {DOCS[part.provider]}
        </a>
      )}
      {limits && (
        <details className="limits small">
          <summary>Limits</summary>
          <ul>
            {limits.facts.map(([text, url], i) => (
              <li key={text}>
                {text}{' '}
                <a className="link" href={url} target="_blank" rel="noopener noreferrer" aria-label={`Source of limit ${i + 1}, ${part.title}, opens in a new tab`}>
                  Source
                </a>
              </li>
            ))}
          </ul>
          <p className="muted">Read on {limits.read}</p>
        </details>
      )}
      {/* why said: the judge's numbers are the lowest of the three clouds, so a swap never changes a result */}
      <p className="muted small">Judged as a plain {plain}, with the same numbers.</p>
    </>
  )
}
