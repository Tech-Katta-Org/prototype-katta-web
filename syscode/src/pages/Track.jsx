// Why this file: the track page, every article in the order it is meant to be read
import { TRACK_WORDS } from '../data/article-deks.js'
import { articlesOf, sectionsOf } from '../learn/articleIndex.js'
import { ART } from '../learn/art.js'
import { Draft, lessonPath } from '../learn/paths.jsx'
import { trackOf } from '../learn/tracks.js'
import { useLook } from '../learn/useLook.js'
import { Link } from '../Link.jsx'
import { Hero } from '../problems/TodayStrip.jsx'
import { Icon } from '../shell/icons.jsx'

// `isDone` and `isStarted` take an article's slug
export function Track({ track, isDone, isStarted }) {
  const look = useLook()
  const articles = articlesOf(track)
  const { deks, aboutGroup, aboutSection } = TRACK_WORDS[track]
  const open = articles.find((article) => !isDone(article.slug))
  const next = open ?? articles[0]
  const started = articles.some((article) => isStarted(article.slug))
  return (
    <div className="track">
      <Draft track={track} />
      {/* the stage of the start page, so the track is plainly the same site */}
      <section className="today" aria-labelledby="track-h">
        <div className="pitch">
          <p className="eyebrow">{`${articles.length} ${articles.length === 1 ? 'article' : 'articles'}`}</p>
          <h1 id="track-h">{trackOf(track).title}</h1>
          <p className="what">{open ? `${started ? 'Next' : 'First'}: ${next.title}` : 'You have done every article.'}</p>
          <Link className="btn solve" to={lessonPath(track, next.slug)}>
            <Icon name="play" />
            {open ? (started ? 'Continue' : 'Start') : 'Read again'}
          </Link>
        </div>
        <Hero doc={trackOf(track).drawing} still={ART[track][look]} />
      </section>
      {sectionsOf(track).map((section) => (
        <section key={section.id} className="chapter" aria-labelledby={`s-${section.id}`}>
          <h2 id={`s-${section.id}`}>{section.name}</h2>
          {aboutSection[section.id] && <p>{aboutSection[section.id]}</p>}
          {section.groups.map((group) => (
            <div key={group.key} className="agroup">
              <h3>{group.title}</h3>
              {aboutGroup[group.key] && <p>{aboutGroup[group.key]}</p>}
              <ul className="lrows">
                {group.items.map(({ slug, title, no }) => (
                  <li key={slug}>
                    <Link className="lrow" to={lessonPath(track, slug)}>
                      <span className="lno">{no}</span>
                      <span className="lwhat">
                        <b>{title}</b>
                        <span>{deks[slug]}</span>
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
