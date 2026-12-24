// Why this file: the track page, the chapters in the order they are meant to be read
import * as backend from '../backend/index.js'
import { LESSONS, TRACK, outline } from '../learn/system-design/lessons.js'
import { trackOf, trackQuery } from '../learn/tracks.js'
import { Link } from '../Link.jsx'
import { useLoad } from '../useLoad.js'
import '../learn/learn.css'

export const trackPath = () => `/learn/${TRACK}${trackQuery(trackOf(TRACK))}`
export const lessonPath = (slug) => `/learn/${TRACK}/${slug}${trackQuery(trackOf(TRACK))}`
// Why on every page of an unopened track: nobody may take these words for the finished text
export const Draft = () => (trackOf(TRACK).open ? null : <p className="draft">Draft. The text on this page is not final.</p>)

export function Track() {
  const load = useLoad(() => backend.getLessons(), 'lessons')
  const progress = load.data ?? {}
  const of = (slug) => progress[`${TRACK}/${slug}`]
  const open = LESSONS.find((lesson) => !of(lesson.slug)?.done)
  const started = LESSONS.some((lesson) => of(lesson.slug))
  return (
    <div className="track">
      <h1>{trackOf(TRACK).title}</h1>
      <Draft />
      <p>{outline.note}</p>
      <p>
        <Link className="btn primary" to={lessonPath((open ?? LESSONS[0]).slug)}>
          {open ? (started ? 'Continue' : 'Start') : 'Read again'}
        </Link>
      </p>
      <ol className="chapters">
        {outline.chapters.map((chapter, at) => (
          <li key={chapter.title}>
            {/* numbered in the text, because the lessons name chapters and lessons by number */}
            <h2>{`${at + 1}. ${chapter.title}`}</h2>
            <p>{chapter.about}</p>
            {chapter.lessons.length ? (
              <ul>
                {chapter.lessons.map(({ slug, title }, nth) => (
                  <li key={slug}>
                    <Link className="lrow" to={lessonPath(slug)}>
                      <span>{`${nth + 1}. ${title}`}</span>
                      {/* a word, so the mark does not rely on colour */}
                      {of(slug)?.done && <em>Done</em>}
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="soonly">Being written</p>
            )}
          </li>
        ))}
      </ol>
    </div>
  )
}
