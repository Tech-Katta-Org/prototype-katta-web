// Why this file: the map of the track, the same on every page of it, so a reader always sees where they are and what comes next
import { Link } from '../Link.jsx'
import { Icon } from '../shell/icons.jsx'
import { articleOf, articlesOf, sectionsOf } from './articleIndex.js'
import { lessonPath, trackPath } from './paths.jsx'
import { trackOf } from './tracks.js'

export function TrackRail({ track, current, isDone, folded, onFold }) {
  const articles = articlesOf(track)
  const done = articles.filter(({ slug }) => isDone(slug)).length
  // Why one group unfolded: 31 names at once hide where the reader is; it is the open article's, or the next unread one's
  const here = (current ? articleOf(track, current) : (articles.find(({ slug }) => !isDone(slug)) ?? articles[0])).group
  return (
    <nav className="lrail" aria-label="Articles of this track">
      <div id="lrail-map" className="lmap" hidden={folded}>
        <Link className="lhome" to={trackPath(track)} aria-current={current ? undefined : 'page'}>
          {trackOf(track).title}
        </Link>
        <p className="lcount">{`${done} of ${articles.length} done`}</p>
        {/* the words above say the same, so readers of the screen skip the bar */}
        <div className="lmeter" aria-hidden="true">
          <i style={{ width: `${(100 * done) / articles.length}%` }} />
        </div>
        {sectionsOf(track).map((section) => (
          <section key={section.id}>
            <h2>{section.name}</h2>
            {section.groups.map((group) => (
              <details key={group.key} open={group === here}>
                <summary>{group.title}</summary>
                <ol>
                  {group.items.map(({ slug, short, no }) => (
                    <li key={slug}>
                      <Link className="litem" to={lessonPath(track, slug)} aria-current={slug === current ? 'page' : undefined}>
                        <span className="lno">{no}</span>
                        <span>{short}</span>
                        {isDone(slug) && (
                          <em>
                            <Icon name="check" />
                            <span className="sr">Done</span>
                          </em>
                        )}
                      </Link>
                    </li>
                  ))}
                </ol>
              </details>
            ))}
          </section>
        ))}
      </div>
      <button type="button" className="lfold" aria-expanded={!folded} aria-controls="lrail-map" onClick={onFold}>
        <Icon name="layout" />
        <span className={folded ? 'sr' : undefined}>{folded ? 'Unfold the list' : 'Fold'}</span>
      </button>
    </nav>
  )
}
