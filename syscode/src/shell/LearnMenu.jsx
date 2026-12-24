import { TRACKS } from '../learn/tracks.js'
import { Link } from '../Link.jsx'
import { usePlaced } from '../problems/Dropdown.jsx'

// Why the browser's popover: Escape, a press outside and focus back on the button come with it
export function LearnMenu({ page, slug }) {
  const { button, pop } = usePlaced()
  return (
    <>
      {/* current on every learn page, because the link itself is out of sight in the menu */}
      <button ref={button} type="button" className="learnfold" popovertarget="learnpop" aria-current={page === 'learn' ? 'true' : undefined}>
        Learn
      </button>
      <div ref={pop} id="learnpop" className="drop places" popover="auto" aria-label="Learn">
        {TRACKS.map((track) => (
          // closed on a choice: the page changes under the box, which would otherwise stay open
          <Link key={track.slug} to={`/learn/${track.slug}`} aria-current={page === 'learn' && slug === track.slug ? 'page' : undefined} onClick={() => pop.current.hidePopover()}>
            {track.title}
          </Link>
        ))}
      </div>
    </>
  )
}
