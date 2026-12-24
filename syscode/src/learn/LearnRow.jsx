import { Link } from '../Link.jsx'
import { ART } from './art.js'
import { TRACKS } from './tracks.js'
// Why on its own line: test/tracks.test.mjs checks the list's import as it is written above
import { cardWords } from './tracks.js'
import { useLook } from './useLook.js'

// Why: a browser leaves a half-visible card where it is when Tab reaches it. Keyboard only, so a press on a cut card does not move it from under the pointer
function reveal({ currentTarget: card }) {
  if (!card.matches(':focus-visible')) return
  const box = card.getBoundingClientRect()
  const row = card.closest('ul').getBoundingClientRect()
  // 'start' is a snap point; 'nearest' would be snapped back and could stay cut
  if (box.left < row.left || box.right > row.right) card.scrollIntoView({ block: 'nearest', inline: 'start' })
}

// Why no script for scrolling: a list that overflows already answers to touch, trackpad, shift-wheel and Tab
export function LearnRow({ tracks = TRACKS, label = 'Learn' }) {
  const look = useLook()
  return (
    <section className="learn" aria-labelledby="learn-h">
      {/* headed like the topics and the companies, so the page's sections read as one family */}
      <h2 id="learn-h">{label}</h2>
      <ul>
        {tracks.map((track) => {
          const { slug, title } = track
          return (
          <li key={slug}>
            {/* the whole card is one link, so there is one Tab stop per track */}
            <Link className="lcard" to={`/learn/${slug}`} onFocus={reveal}>
              <b>{title}</b>
              {/* said on the card, so nobody clicks expecting a course */}
              <span>{cardWords(track)}</span>
              {/* only the current look is downloaded; the size is set so nothing jumps; alt is empty because the title says it */}
              <img src={ART[slug][look]} width="150" height="124" alt="" draggable="false" />
            </Link>
          </li>
          )
        })}
      </ul>
    </section>
  )
}
