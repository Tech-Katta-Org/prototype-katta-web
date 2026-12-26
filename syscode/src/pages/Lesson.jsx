// Why this file: one lesson, read from top to bottom: a title, the video's place, the words with their drawings, a question, a drawing to change, and where to go next
import { useEffect, useState } from 'react'
import * as backend from '../backend/index.js'
import { LessonAside, OnThisPage, UsedIn } from '../learn/LessonAside.jsx'
import { LABS_OPEN } from '../learn/labs.js'
import { LessonBar, Neighbour } from '../learn/LessonBar.jsx'
import { LessonBoard } from '../learn/LessonBoard.jsx'
import { LessonCheck } from '../learn/LessonCheck.jsx'
import { LessonText } from '../learn/LessonText.jsx'
import { TRACK, loadLesson, neighbours, outline, placeOf } from '../learn/system-design/lessons.js'
import { trackOf } from '../learn/tracks.js'
import { Link } from '../Link.jsx'
import { href, navigate } from '../router.js'
import { Rich } from '../problem/Rich.jsx'
import { Icon } from '../shell/icons.jsx'
import { useLoad } from '../useLoad.js'
import { LoadError, Skeleton } from '../Waiting.jsx'
import { Draft, lessonPath, trackPath } from '../learn/paths.jsx'

// the parts of every lesson, by the ids of their headings
const PARTS = [
  ['steps-h', 'The lesson'],
  ['qc-h', 'Quick check'],
  ...(LABS_OPEN ? [['try-h', 'Change it yourself']] : []),
  ['end-h', 'The idea to keep'],
]
// Why: the shared bar and cards take a number with each name
const numbered = (lesson) => {
  const { chapter, lesson: nth } = placeOf(lesson.slug)
  return { ...lesson, no: `${chapter}.${nth}` }
}

// `onDone` tells the rail that this lesson is finished; `isDone` takes a lesson's slug
export function Lesson({ slug, isDone, onDone }) {
  // Why one load: the board takes the kept drawing when it is made
  const load = useLoad(async () => {
    const [lesson, lessons, drawing] = await Promise.all([loadLesson(slug), backend.getLessons(), backend.getLessonDrawing(TRACK, slug)])
    return { lesson, drawing, progress: lessons[`${TRACK}/${slug}`] ?? null }
  }, slug)
  // Why its own load: the lesson must read without it
  const wanted = load.data?.lesson.practise.slug
  const practice = useLoad(() => (wanted ? backend.getProblem(wanted) : Promise.resolve(null)), wanted)
  const [done, setDone] = useState(false)
  const [unsaved, setUnsaved] = useState(null)

  // Why on opening: the track page offers "Continue" for a lesson that was opened and not finished
  const fresh = load.status === 'ready' && !load.data.progress
  useEffect(() => {
    if (fresh) backend.saveLesson(TRACK, slug, { step: 0 }).catch((error) => setUnsaved(error.error))
  }, [fresh, slug])

  if (load.status === 'error') return <LoadError error={load.error} code={load.code} retry={load.retry} />
  if (load.status !== 'ready') return <Skeleton rows={6} />
  const { lesson, drawing, progress } = load.data
  const { previous, next } = neighbours(slug)
  const place = placeOf(slug)
  const chapter = outline.chapters[place.chapter - 1]
  const finished = done || Boolean(progress?.done)

  const save = async (patch) => {
    try {
      await backend.saveLesson(TRACK, slug, patch)
      setUnsaved(null)
      return true
    } catch (error) {
      setUnsaved(error.error)
      return false
    }
  }
  const finish = () => {
    setDone(true)
    onDone()
    return save({ done: new Date().toISOString() })
  }
  const used = [{ slug: lesson.practise.slug, title: practice.data?.title ?? 'Open the problem', difficulty: practice.data?.difficulty }]
  const onward = next ? lessonPath(TRACK, next.slug) : trackPath(TRACK)
  // Why it stays after a failed save: the message about it is on this page
  const finishAndGo = async () => {
    if (finished || (await finish())) navigate(href(onward))
  }

  return (
    <article className="lesson">
      <div className="lcol">
        <header className="lsheet">
          <p className="crumb">
            <Link className="link" to={trackPath(TRACK)}>
              <Icon name="left" />
              {trackOf(TRACK).title}
            </Link>
            {` / ${chapter.title}`}
          </p>
          <p className="lno">{`${place.chapter}.${place.lesson}`}</p>
          <h1>{lesson.title}</h1>
          <p className="ldek">{chapter.lessons[place.lesson - 1].idea}</p>
          {finished && <p className="done">Done</p>}
          <Draft track={TRACK} />
          {unsaved && (
            <p className="warn" role="status">
              {unsaved}
            </p>
          )}
        </header>
        {/* Why kept free: the lesson keeps its shape on the day its video comes */}
        <section className="lsheet lvideo" id="video" aria-labelledby="video-h">
          <p id="video-h">{`Video · ${place.chapter}.${place.lesson}`}</p>
          <div>
            <Icon name="play" />
            <b>The video for this lesson is on its way.</b>
            <span>Everything it will cover is in the text below.</span>
          </div>
        </section>
        <div className="lsheet lbody">
          {/* only where the list beside the text has no room */}
          <details className="ltoc">
            <summary>On this page</summary>
            <OnThisPage parts={PARTS} />
          </details>
          <LessonText lesson={lesson} />
          <LessonCheck check={lesson.check} />
          {LABS_OPEN && <LessonBoard slug={slug} task={lesson.try} saved={drawing} unitRates={practice.data?.description.unitRates} onPass={finish} />}

          <section className="lend" aria-labelledby="end-h">
            <h2 id="end-h">The idea to keep</h2>
            <p className="idea">
              <Rich text={lesson.idea} />
            </p>
            {lesson.method && (
              <p>
                <Rich text={lesson.method} />
              </p>
            )}
            {/* Why side by side: what to do next is as near as what to read next */}
            <div className="lafter">
              <div>
                <h3>Practise</h3>
                <p>
                  <Link className="link" to={`/problems/${lesson.practise.slug}`}>
                    {practice.data?.title ?? 'Open the problem'}
                  </Link>
                </p>
                <p>
                  <Rich text={lesson.practise.why} />
                </p>
              </div>
              <div>
                <h3>Read more</h3>
                <ul>
                  {[lesson.more, ...lesson.sources.map(({ text, url }) => ({ title: `Source: ${text}`, url }))].map(({ title, url }) => (
                    <li key={url}>
                      <a className="link" href={url} target="_blank" rel="noreferrer">
                        {title}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </section>
        </div>
        {/* only where there is no column beside the text */}
        <div className="lunder">
          <UsedIn problems={used} />
        </div>
        <button type="button" className="btn primary lfinish" onClick={finishAndGo}>
          {finished ? (next ? 'Next' : 'All lessons') : next ? 'Mark complete & next' : 'Mark complete'}
          <Icon name="right" />
        </button>
        <nav className="lmove" aria-label="Previous and next lesson">
          {previous && <Neighbour track={TRACK} name="Previous" item={numbered(previous)} />}
          {next && <Neighbour track={TRACK} name="Next" item={numbered(next)} />}
        </nav>
      </div>
      <LessonAside parts={PARTS} problems={used} />
      <LessonBar track={TRACK} video slug={slug} group={{ title: chapter.title, items: chapter.lessons.map(numbered) }} previous={previous} next={next} finished={finished} isDone={isDone} onDone={finish} />
    </article>
  )
}
