// Why this file: the track page and its lessons are one place, so they share one rail that says where the reader is
import { lazy, Suspense, useState } from 'react'
import * as backend from '../backend/index.js'
import { useLoad } from '../useLoad.js'
import { Skeleton } from '../Waiting.jsx'
import { TrackRail } from './TrackRail.jsx'
import './learn.css'

// Why lazy, each: the track page reads every summary and an article page reads none of them
const Article = lazy(() => import('../pages/Article.jsx').then((m) => ({ default: m.Article })))
const Track = lazy(() => import('../pages/Track.jsx').then((m) => ({ default: m.Track })))

// Why outside the page: each article makes this shell anew, and a rail the reader folded must stay folded
let folded = false

// `lesson` is the article's slug, and nothing on the track page
export function LearnShell({ track, lesson }) {
  // Why the pages do not wait for it: the names and the order are known, and only the marks come late
  const load = useLoad(() => backend.getLessons(), 'lessons')
  // Why beside the load: an article finished on this page must be marked in the rail at once
  const [finished, setFinished] = useState(null)
  const [narrow, setNarrow] = useState(folded)
  const fold = () => {
    folded = !narrow
    setNarrow(folded)
  }
  const of = (slug) => load.data?.[`${track}/${slug}`]
  const isDone = (slug) => slug === finished || Boolean(of(slug)?.done)
  return (
    <div className={narrow ? 'lshell folded' : 'lshell'}>
      <TrackRail track={track} current={lesson} isDone={isDone} folded={narrow} onFold={fold} />
      <div className="lmain">
        <Suspense fallback={<Skeleton rows={6} />}>
          {lesson ? <Article track={track} slug={lesson} isDone={isDone} onDone={() => setFinished(lesson)} /> : <Track track={track} isDone={isDone} isStarted={(slug) => Boolean(of(slug))} />}
        </Suspense>
      </div>
    </div>
  )
}
