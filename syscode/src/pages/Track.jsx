// Why this file: the track page, every article in the order it is meant to be read
import { ABOUT_GROUP, ABOUT_SECTION, DEKS } from '../data/article-deks.js'
import { ARTICLES, SECTIONS } from '../learn/articleIndex.js'
import { ART } from '../learn/art.js'
import { Draft, lessonPath } from '../learn/paths.jsx'
import { TRACK } from '../learn/system-design/track.js'
import { trackOf } from '../learn/tracks.js'
import { useLook } from '../learn/useLook.js'
import { Link } from '../Link.jsx'
import { Hero } from '../problems/TodayStrip.jsx'
import { Icon } from '../shell/icons.jsx'

// `isDone` and `isStarted` take an article's slug
export function Track({ isDone, isStarted }) {
  const look = useLook()
  const open = ARTICLES.find((article) => !isDone(article.slug))
  const next = open ?? ARTICLES[0]
  const started = ARTICLES.some((article) => isStarted(article.slug))
  return (
    <div className="track">
      <Draft />
      {/* the stage of the start page, so the track is plainly the same site */}
      <section className="today" aria-labelledby="track-h">
        <div className="pitch">
          <p className="eyebrow">{`${ARTICLES.length} articles`}</p>
          <h1 id="track-h">{trackOf(TRACK).title}</h1>
          <p className="what">{open ? `${started ? 'Next' : 'First'}: ${next.title}` : 'You have done every article.'}</p>
          <Link className="btn solve" to={lessonPath(next.slug)}>
            <Icon name="play" />
            {open ? (started ? 'Continue' : 'Start') : 'Read again'}
          </Link>
        </div>
        <Hero doc={trackOf(TRACK).drawing} still={ART[TRACK][look]} />
      </section>
      {SECTIONS.map((section) => (
        <section key={section.id} className="chapter" aria-labelledby={`s-${section.id}`}>
          <h2 id={`s-${section.id}`}>{section.name}</h2>
          {ABOUT_SECTION[section.id] && <p>{ABOUT_SECTION[section.id]}</p>}
          {section.groups.map((group) => (
            <div key={group.key} className="agroup">
              <h3>{group.title}</h3>
              {ABOUT_GROUP[group.key] && <p>{ABOUT_GROUP[group.key]}</p>}
              <ul className="lrows">
                {group.items.map(({ slug, title, no }) => (
                  <li key={slug}>
                    <Link className="lrow" to={lessonPath(slug)}>
                      <span className="lno">{no}</span>
                      <span className="lwhat">
                        <b>{title}</b>
                        <span>{DEKS[slug]}</span>
                      </span>
                      {/* a word, so the mark does not rely on colour */}
                      {isDone(slug) ? <em className="ldone">Done</em> : open?.slug === slug && <em>{isStarted(slug) ? 'Continue' : 'Up next'}</em>}
                      <Icon name="right" />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </section>
      ))}
    </div>
  )
}
