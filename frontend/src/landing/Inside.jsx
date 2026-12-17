// Inside: "What's inside", three cards with the real counts from GET /v1/site (FRONTEND.md 3.3). The site request is shared with the whole
// app (one request per visit), so this adds none; with the API unreachable the cards still show their words, just without numbers.
import { Link } from '../router.js'
import { useSite } from '../site.js'
import { insideCards } from './inside.js'

export const Inside = () => {
  const { data } = useSite()
  const cards = insideCards(data ? data.counts : null)
  return (
    <section className="inside page" aria-labelledby="inside-h">
      <p className="kicker mono">What’s inside</p>
      <h2 className="headline sm" id="inside-h"><span className="thin">Everything for the interview,</span> <span className="heavy">in one place</span></h2>
      <ul className="inside-cards">
        {cards.map((c) => (
          <li key={c.id} className="inside-card">
            <p className="mono ic-k">{c.kicker}</p>
            <h3>{c.title}</h3>
            <p className="muted">{c.text}</p>
            {c.lines.length > 0 && (
              <ul className="ic-lines">
                {c.lines.map((l) => <li key={l.id}><Link to={l.to}><span>{l.label}</span><b>{l.n}</b></Link></li>)}
              </ul>
            )}
            <Link className="ic-go" to={c.to}>{c.cta}<span aria-hidden="true"> →</span></Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
