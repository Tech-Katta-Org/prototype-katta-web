// CodeReference: the "Code reference" of the Problem sidebar (first-user test, pain 1): every `katta` name with one line saying what it does. Why here and not only
// in the box over the file: the box lists what this file may reach; this lists what exists, so a reader can learn the whole small SDK without leaving the page.
import { CODE_REFERENCE } from './callGuide.js'

export const CodeReference = () => (
  <div className="code-ref" data-testid="code-reference">
    <p className="muted small">Import what you use: <code>from katta import db, cache, call</code></p>
    {CODE_REFERENCE.map((g) => (
      <section key={g.title}>
        <h3>{g.title}</h3>
        <ul>
          {g.items.map((i) => (
            <li key={i.name}>
              <code>{i.name}</code>
              <span className="small">{i.line}</span>
            </li>
          ))}
        </ul>
      </section>
    ))}
  </div>
)
