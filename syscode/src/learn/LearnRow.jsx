import { Link } from '../Link.jsx'
import { Picture } from './Picture.jsx'
import { TRACKS } from './tracks.js'

// Why: a browser leaves a half-visible card where it is when Tab reaches it. Keyboard only, so a press on a cut card does not move it from under the pointer
function reveal({ currentTarget: card }) {
  if (!card.matches(':focus-visible')) return
  const box = card.getBoundingClientRect()
  const row = card.closest('ul').getBoundingClientRect()
  // 'start' is a snap point; 'nearest' would be snapped back and could stay cut
  if (box.left < row.left || box.right > row.right) card.scrollIntoView({ block: 'nearest', inline: 'start' })
}

// Why no script for scrolling: a list that overflows already answers to touch, trackpad, shift-wheel and Tab
export const LearnRow = () => (
  <section className="learn">
    {/* a heading only for screen readers: the cards name themselves on screen */}
    <h2 className="sr">Learn</h2>
    <ul>
      {TRACKS.map(({ slug, title, line }) => (
        <li key={slug}>
          {/* the whole card is one link, so there is one Tab stop per track */}
          <Link className={`lcard tint-${slug}`} to={`/learn/${slug}`} onFocus={reveal}>
            <span className="words">
              {/* said on the card, so nobody clicks expecting a course */}
              <em>Coming soon</em>
              <b>{title}</b>
              <span>{line}</span>
            </span>
            <Picture slug={slug} />
          </Link>
        </li>
      ))}
    </ul>
  </section>
)
