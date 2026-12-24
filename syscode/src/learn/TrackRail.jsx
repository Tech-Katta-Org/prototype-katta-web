// Why this file: the map of the track, the same on every page of it, so a reader always sees where they are and what comes next
import { useState } from 'react'
import { Link } from '../Link.jsx'
import { lessonPath, trackPath } from '../pages/Track.jsx'
import { Icon } from '../shell/icons.jsx'
import { LESSONS, TRACK, outline } from './system-design/lessons.js'
import { trackOf } from './tracks.js'

export function TrackRail({ current, isDone }) {
  // Why only a narrow screen uses it: there the map would push the lesson down, so it starts folded
  const [open, setOpen] = useState(false)
  const done = LESSONS.filter(({ slug }) => isDone(slug)).length
  return (
    <nav className={open ? 'lrail open' : 'lrail'} aria-label="Lessons of this track">
      <button type="button" className="btn lfold" aria-expanded={open} aria-controls="lrail-map" onClick={() => setOpen(!open)}>
        <Icon name="list" />
        All lessons
      </button>
      <div id="lrail-map" className="lmap">
        <Link className="lhome" to={trackPath()} aria-current={current ? undefined : 'page'}>
          {trackOf(TRACK).title}
        </Link>
        <p className="lcount">{`${done} of ${LESSONS.length} lessons done`}</p>
        {/* the words above say the same, so readers of the screen skip the bar */}
        <div className="lmeter" aria-hidden="true">
          <i style={{ width: `${(100 * done) / LESSONS.length}%` }} />
        </div>
        <ol>
          {outline.chapters.map((chapter, at) => (
            <li key={chapter.title} className={chapter.lessons.length ? undefined : 'later'}>
              <b>{`${at + 1}. ${chapter.title}`}</b>
              {/* said, because grey alone does not tell everybody */}
              {!chapter.lessons.length && <span className="sr">, being written</span>}
              {chapter.lessons.length > 0 && (
                <ol>
                  {chapter.lessons.map(({ slug, title }, nth) => (
                    <li key={slug}>
                      <Link className="litem" to={lessonPath(slug)} aria-current={slug === current ? 'page' : undefined}>
                        <span className="lno">{`${at + 1}.${nth + 1}`}</span>
                        <span>{title}</span>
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
              )}
            </li>
          ))}
        </ol>
      </div>
    </nav>
  )
}
