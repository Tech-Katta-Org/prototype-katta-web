// Why this file: the track page, the chapters in the order they are meant to be read
import { ART } from '../learn/art.js'
import { LESSONS, TRACK, outline } from '../learn/system-design/lessons.js'
import { trackOf, trackQuery } from '../learn/tracks.js'
import { Link } from '../Link.jsx'
import { Hero } from '../problems/TodayStrip.jsx'
import { Icon } from '../shell/icons.jsx'

export const trackPath = () => `/learn/${TRACK}${trackQuery(trackOf(TRACK))}`
export const lessonPath = (slug) => `/learn/${TRACK}/${slug}${trackQuery(trackOf(TRACK))}`
// Why on every page of an unopened track: nobody may take these words for the finished text
export const Draft = () => (trackOf(TRACK).open ? null : <p className="draft">Draft. The text on this page is not final.</p>)

// Why numbered before the split: the lessons name chapters by their place in the whole track
const CHAPTERS = outline.chapters.map((chapter, at) => ({ ...chapter, no: at + 1 }))
const READY = CHAPTERS.filter((chapter) => chapter.lessons.length)
const LATER = CHAPTERS.filter((chapter) => !chapter.lessons.length)

// `isDone` and `isStarted` take a lesson's slug
export function Track({ isDone, isStarted }) {
  const open = LESSONS.find((lesson) => !isDone(lesson.slug))
  const next = open ?? LESSONS[0]
  const started = LESSONS.some((lesson) => isStarted(lesson.slug))
  return (
    <div className="track">
      <Draft />
      {/* the black stage of the start page, so the track is plainly the same site */}
      <section className="today" aria-labelledby="track-h">
        <div className="pitch">
          <p className="eyebrow">{`${CHAPTERS.length} chapters, ${LESSONS.length} lessons ready`}</p>
          <h1 id="track-h">{trackOf(TRACK).title}</h1>
          <p className="what">{open ? `${started ? 'Next' : 'First'}: ${next.title}` : 'You have done every lesson that is ready.'}</p>
          <Link className="btn solve" to={lessonPath(next.slug)}>
            <Icon name="play" />
            {open ? (started ? 'Continue' : 'Start') : 'Read again'}
          </Link>
        </div>
        {/* the dark picture in both looks, because the stage is always black */}
        <Hero doc={trackOf(TRACK).drawing} still={ART[TRACK].dark} />
      </section>
      {READY.map((chapter) => (
        <section key={chapter.title} className="chapter" aria-labelledby={`ch-${chapter.no}`}>
          <h2 id={`ch-${chapter.no}`}>{`${chapter.no}. ${chapter.title}`}</h2>
          <p>{chapter.about}</p>
          <ul className="lrows">
            {chapter.lessons.map(({ slug, title, idea }, nth) => (
              <li key={slug}>
                <Link className="lrow" to={lessonPath(slug)}>
                  <span className="lno">{`${chapter.no}.${nth + 1}`}</span>
                  <span className="lwhat">
                    <b>{title}</b>
                    <span>{idea}</span>
                  </span>
                  {/* a word, so the mark does not rely on colour */}
                  {isDone(slug) ? <em className="ldone">Done</em> : open?.slug === slug && <em>{isStarted(slug) ? 'Continue' : 'Up next'}</em>}
                  <Icon name="right" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
      {LATER.length > 0 && (
        <section className="chapter" aria-labelledby="later-h">
          <h2 id="later-h">Being written</h2>
          {/* Why small and no links: a reader sees where the track goes, and nothing here looks ready */}
          <ul className="laters">
            {LATER.map((chapter) => (
              <li key={chapter.title}>
                <b>{`${chapter.no}. ${chapter.title}`}</b>
                <span>{chapter.about}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
      <p className="lnote">{outline.note}</p>
    </div>
  )
}
