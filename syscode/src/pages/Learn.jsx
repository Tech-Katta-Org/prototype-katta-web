import { Picture } from '../learn/Picture.jsx'
import { TRACKS, trackOf } from '../learn/tracks.js'
import { Link } from '../Link.jsx'

// Why so bare: it must be honest that nothing is here yet, so it takes no e-mail and names no date
export function Learn({ slug }) {
  // the router lets only listed slugs through, so the track is always there
  const { title, about } = trackOf(slug)
  return (
    <div className="coming">
      {/* the card's tint again, so the visitor sees they landed on what they pressed */}
      <div className={`stand tint-${slug}`}>
        <Picture slug={slug} />
      </div>
      <h1>{title}</h1>
      <p>
        <strong>Coming soon.</strong> {about}
      </p>
      {/* the way back to what works today */}
      <Link className="btn primary" to="/">
        Practise problems
      </Link>
      <ul aria-label="Other tracks">
        {TRACKS.filter((track) => track.slug !== slug).map((track) => (
          <li key={track.slug}>
            <Link className="link" to={`/learn/${track.slug}`}>
              {track.title}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
