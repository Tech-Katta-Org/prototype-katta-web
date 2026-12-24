// Why this file: the track page and its lessons are one place, so they share one rail that says where the reader is
import { lazy, Suspense, useState } from 'react'
import * as backend from '../backend/index.js'
import { Track } from '../pages/Track.jsx'
import { useLoad } from '../useLoad.js'
import { Skeleton } from '../Waiting.jsx'
import { TRACK } from './system-design/lessons.js'
import { TrackRail } from './TrackRail.jsx'
import './learn.css'

// Why lazy: a lesson carries the canvas, which the list of lessons does not need
const Lesson = lazy(() => import('../pages/Lesson.jsx').then((m) => ({ default: m.Lesson })))

// `lesson` is null on the track page
export function LearnShell({ lesson }) {
  // Why the pages do not wait for it: the names and the order are known, and only the marks come late
  const load = useLoad(() => backend.getLessons(), 'lessons')
  // Why beside the load: a lesson finished on this page must be marked in the rail at once
  const [finished, setFinished] = useState(null)
  const of = (slug) => load.data?.[`${TRACK}/${slug}`]
  const isDone = (slug) => slug === finished || Boolean(of(slug)?.done)
  return (
    <div className={lesson ? 'lshell reading' : 'lshell'}>
      <TrackRail current={lesson} isDone={isDone} />
      <div className="lmain">
        {lesson ? (
          <Suspense fallback={<Skeleton rows={6} />}>
            <Lesson slug={lesson} onDone={() => setFinished(lesson)} />
          </Suspense>
        ) : (
          <Track isDone={isDone} isStarted={(slug) => Boolean(of(slug))} />
        )}
      </div>
    </div>
  )
}
