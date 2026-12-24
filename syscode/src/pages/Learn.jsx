import { lazy } from 'react'
import { ART } from '../learn/art.js'
import { LearnRow } from '../learn/LearnRow.jsx'
import { TRACK } from '../learn/system-design/lessons.js'
import { TRACKS, showsLessons, trackOf } from '../learn/tracks.js'
import { Link } from '../Link.jsx'
import { Hero } from '../problems/TodayStrip.jsx'
import { Icon } from '../shell/icons.jsx'

// Why lazy: the list of lessons and the lessons are of no use to any other visit
const LearnShell = lazy(() => import('../learn/LearnShell.jsx').then((m) => ({ default: m.LearnShell })))

// Why the gate: until a track is open, only an address with ?draft=1 shows its lessons; only one track has any
export function Learn({ slug, lesson, draft }) {
  if (slug === TRACK && showsLessons(trackOf(slug), draft)) return <LearnShell key={lesson} lesson={lesson} />
  return <ComingSoon slug={slug} />
}

// Why so bare: it must be honest that nothing is here yet, so it takes no e-mail and names no date
function ComingSoon({ slug }) {
  // the router lets only listed slugs through, so the track is always there
  const { title, about, drawing } = trackOf(slug)
  return (
    <div className="coming">
      {/* today's black stage with this track's parts, so the page is plainly the same site */}
      <section className="today" aria-labelledby="coming-h">
        <div className="pitch">
          <p className="eyebrow">Coming soon</p>
          <h1 id="coming-h">{title}</h1>
          <p className="what">{about}</p>
          {/* the way back to what works today */}
          <Link className="btn solve" to="/">
            <Icon name="play" />
            Practise problems
          </Link>
        </div>
        {/* the dark picture in both looks, because the stage is always black */}
        <Hero doc={drawing} still={ART[slug].dark} />
      </section>
      <LearnRow tracks={TRACKS.filter((track) => track.slug !== slug)} label="Other tracks" />
    </div>
  )
}
