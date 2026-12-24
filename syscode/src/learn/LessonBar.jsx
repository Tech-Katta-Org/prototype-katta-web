// Why this file: the bar at the foot of a lesson: on a long page the way on, back and to the video is always at hand
import { useEffect, useRef, useState } from 'react'
import { Link } from '../Link.jsx'
import { lessonPath, trackPath } from '../pages/Track.jsx'
import { Icon } from '../shell/icons.jsx'
import { trackOf } from './tracks.js'
import { TRACK } from './system-design/lessons.js'

// how long "Link copied" stays, in ms: long enough to read twice
const NOTE_FOR = 2500

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const toVideo = () => document.getElementById('video').scrollIntoView({ block: 'start', behavior: calm() ? 'auto' : 'smooth' })

// Why a grey arrow and not none: the list between the arrows stays in the same place on the first and the last lesson
function Arrow({ to, icon, name }) {
  if (!to) {
    return (
      <span className="lbicon" aria-hidden="true">
        <Icon name={icon} />
      </span>
    )
  }
  return (
    <Link className="lbicon" to={lessonPath(to.slug)} aria-label={`${name}: ${to.title}`}>
      <Icon name={icon} />
    </Link>
  )
}

// `place` is { chapter, lesson }, counted from 1; `isDone` takes a slug
export function LessonBar({ slug, place, chapter, previous, next, finished, isDone, onDone }) {
  const [open, setOpen] = useState(false)
  const [note, setNote] = useState('')
  const middle = useRef(null)

  // Why both: a list over the text must close the ways a menu does, by Escape and by a click beside it
  useEffect(() => {
    if (!open) return
    const away = (event) => !middle.current.contains(event.target) && setOpen(false)
    const keys = (event) => {
      if (event.key !== 'Escape') return
      setOpen(false)
      middle.current.querySelector('button').focus()
    }
    addEventListener('click', away)
    addEventListener('keydown', keys)
    return () => {
      removeEventListener('click', away)
      removeEventListener('keydown', keys)
    }
  }, [open])

  useEffect(() => {
    if (!note) return
    const timer = setTimeout(() => setNote(''), NOTE_FOR)
    return () => clearTimeout(timer)
  }, [note])

  const share = async () => {
    try {
      if (navigator.share) return await navigator.share({ title: document.title, url: location.href })
      await navigator.clipboard.writeText(location.href)
      setNote('Link copied')
    } catch (error) {
      // closing the share sheet is a choice and not a failure
      if (error.name !== 'AbortError') setNote('Copy the address from the browser')
    }
  }

  return (
    <nav className="lbar" aria-label="Lesson">
      <Link className="lbtrack" to={trackPath()}>
        {trackOf(TRACK).title}
      </Link>
      <div className="lbmid" ref={middle}>
        <Arrow to={previous} icon="left" name="Previous" />
        <button type="button" className="lblist" aria-expanded={open} aria-controls="lb-pop" aria-label={`${chapter.title}: lesson ${place.lesson} of ${chapter.lessons.length}, show the list`} onClick={() => setOpen(!open)}>
          <Icon name="list" />
          <span>{chapter.title}</span>
          <small>{`${place.lesson}/${chapter.lessons.length}`}</small>
        </button>
        <Arrow to={next} icon="right" name="Next" />
        <div className="lbpop" id="lb-pop" hidden={!open}>
          <ol>
            {chapter.lessons.map((lesson, nth) => (
              <li key={lesson.slug}>
                <Link className="litem" to={lessonPath(lesson.slug)} aria-current={lesson.slug === slug ? 'page' : undefined}>
                  <span className="lno">{`${place.chapter}.${nth + 1}`}</span>
                  <span>{lesson.title}</span>
                  {isDone(lesson.slug) && (
                    <em>
                      <Icon name="check" />
                      <span className="sr">Done</span>
                    </em>
                  )}
                </Link>
              </li>
            ))}
          </ol>
          <Link className="lhome" to={trackPath()}>
            All lessons
          </Link>
        </div>
      </div>
      <div className="lbend">
        <span className="lbnote" role="status">
          {note}
        </span>
        <button type="button" className="lbvideo" onClick={toVideo}>
          <Icon name="play" />
          Video
        </button>
        <button type="button" className="lbicon" aria-label="Share this lesson" onClick={share}>
          <Icon name="link" />
        </button>
        {/* Why not disabled once done: a disabled button would drop the keyboard's focus */}
        <button type="button" className={finished ? 'lbicon on' : 'lbicon'} aria-label={finished ? 'Done' : 'Mark as done'} aria-disabled={finished} onClick={() => finished || onDone()}>
          <Icon name="check" />
        </button>
        <Link className="btn primary" to={next ? lessonPath(next.slug) : trackPath()}>
          {next ? 'Next' : 'All lessons'}
          <Icon name="right" />
        </Link>
      </div>
    </nav>
  )
}
