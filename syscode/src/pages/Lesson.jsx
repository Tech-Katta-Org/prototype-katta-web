// Why this file: one lesson, read from top to bottom: steps with a drawing, a question, a drawing to change, and where to go next
import { useEffect, useRef, useState } from 'react'
import * as backend from '../backend/index.js'
import { LessonBoard } from '../learn/LessonBoard.jsx'
import { LessonCheck } from '../learn/LessonCheck.jsx'
import { LessonStage } from '../learn/LessonStage.jsx'
import { TRACK, loadLesson, neighbours, outline, placeOf } from '../learn/system-design/lessons.js'
import { trackOf } from '../learn/tracks.js'
import { Link } from '../Link.jsx'
import { Rich } from '../problem/Rich.jsx'
import { Icon } from '../shell/icons.jsx'
import { useLoad } from '../useLoad.js'
import { LoadError, Skeleton } from '../Waiting.jsx'
import { Draft, lessonPath, trackPath } from './Track.jsx'

// Why constants: the stage redraws when these change, and a new empty object per render would look like a change
const NONE = Object.freeze({})
const NO_IDS = Object.freeze([])

// Why apart from the page: it works on any lesson, and keeps the page short
function Steps({ lesson, first, onStep }) {
  const [at, setAt] = useState(() => Math.min(first, lesson.steps.length - 1))
  const section = useRef(null)
  const step = lesson.steps[at]
  const go = (next) => {
    if (next < 0 || next >= lesson.steps.length) return
    setAt(next)
    onStep(next)
  }
  // Why only away from the drawings and fields: arrows turn a drawing, move a part and move a text cursor there
  useEffect(() => {
    const keys = (event) => {
      const by = { ArrowLeft: -1, ArrowRight: 1 }[event.key]
      if (!by || event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return
      if (event.target.closest?.('input, textarea, select, .lboard, .lstage, .user, [popover]')) return
      // not while the reader is further down the page, where a step would change unseen
      const box = section.current.getBoundingClientRect()
      if (box.bottom < 100 || box.top > innerHeight - 100) return
      go(at + by)
    }
    addEventListener('keydown', keys)
    return () => removeEventListener('keydown', keys)
  })
  return (
    <section className="lsteps" aria-labelledby="steps-h" ref={section}>
      {/* unseen: the first words say it, but the rail and a screen reader need a heading to go to */}
      <h2 id="steps-h" className="sr">
        Steps
      </h2>
      <LessonStage doc={lesson.drawings[step.draw]} notes={step.notes ?? NONE} bad={step.bad ?? NO_IDS} />
      <div className="lwords">
        <div aria-live="polite">
          {step.text.map((text, i) => (
            <p key={`${at}-${i}`}>
              <Rich text={text} />
            </p>
          ))}
        </div>
        <div className="lnav">
          {/* Why not disabled: a disabled button drops the keyboard's focus at the first and last step */}
          <button type="button" className="btn" aria-disabled={at === 0} onClick={() => go(at - 1)}>
            Back
          </button>
          <span>
            Step {at + 1} of {lesson.steps.length}
          </span>
          <button type="button" className="btn primary" aria-disabled={at === lesson.steps.length - 1} onClick={() => go(at + 1)}>
            Next
          </button>
        </div>
      </div>
    </section>
  )
}

// `onDone` tells the rail that this lesson is finished
export function Lesson({ slug, onDone }) {
  // Why one load: the board takes the kept drawing when it is made, and the steps the kept place
  const load = useLoad(async () => {
    const [lesson, lessons, drawing] = await Promise.all([loadLesson(slug), backend.getLessons(), backend.getLessonDrawing(TRACK, slug)])
    return { lesson, drawing, progress: lessons[`${TRACK}/${slug}`] ?? { step: 0, done: null } }
  }, slug)
  // Why its own load: the lesson must read without it
  const wanted = load.data?.lesson.practise.slug
  const practice = useLoad(() => (wanted ? backend.getProblem(wanted) : Promise.resolve(null)), wanted)
  const [done, setDone] = useState(false)
  const [unsaved, setUnsaved] = useState(null)

  if (load.status === 'error') return <LoadError error={load.error} code={load.code} retry={load.retry} />
  if (load.status !== 'ready') return <Skeleton rows={6} />
  const { lesson, drawing, progress } = load.data
  const { previous, next } = neighbours(slug)
  const place = placeOf(slug)
  const finished = done || Boolean(progress.done)

  const save = async (patch) => {
    try {
      await backend.saveLesson(TRACK, slug, patch)
      setUnsaved(null)
    } catch (error) {
      setUnsaved(error.error)
    }
  }
  const finish = () => {
    setDone(true)
    onDone()
    save({ done: new Date().toISOString() })
  }

  return (
    <article className="lesson">
      <p className="crumb">
        <Link className="link" to={trackPath()}>
          {trackOf(TRACK).title}
        </Link>
        {` / ${place.chapter}. ${outline.chapters[place.chapter - 1].title}`}
      </p>
      <h1>
        <span className="lno">{`${place.chapter}.${place.lesson}`}</span> {lesson.title}
      </h1>
      <Draft />
      {unsaved && (
        <p className="warn" role="status">
          {unsaved}
        </p>
      )}
      <Steps lesson={lesson} first={progress.step} onStep={(step) => save({ step })} />
      <LessonCheck check={lesson.check} />
      <LessonBoard slug={slug} task={lesson.try} saved={drawing} unitRates={practice.data?.description.unitRates} onPass={finish} />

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
      <nav className="lmove" aria-label="Previous and next lesson">
        {previous && (
          <Link className="btn" to={lessonPath(previous.slug)}>
            <Icon name="left" />
            {previous.title}
          </Link>
        )}
        {finished ? (
          <p className="done" role="status">
            You have done this lesson.
          </p>
        ) : (
          <button type="button" className="btn" onClick={finish}>
            Mark as done
          </button>
        )}
        <Link className="btn primary" to={next ? lessonPath(next.slug) : trackPath()}>
          {next ? `Next: ${next.title}` : 'Back to all lessons'}
        </Link>
      </nav>
    </article>
  )
}
