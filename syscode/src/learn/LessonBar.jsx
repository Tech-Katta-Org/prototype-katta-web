// Why this file: the bar at the foot of an article or a lesson: on a long page the way on, back and to the video is always at hand
import { useEffect, useRef, useState } from 'react'
import { Link } from '../Link.jsx'
import { Icon } from '../shell/icons.jsx'
import { lessonPath, trackPath } from './paths.jsx'
import { trackOf } from './tracks.js'

// how long "Link copied" stays, in ms: long enough to read twice
const NOTE_FOR = 2500

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const toVideo = () => document.getElementById('video').scrollIntoView({ block: 'start', behavior: calm() ? 'auto' : 'smooth' })

// Why a grey arrow and not none: the list between the arrows stays in the same place on the first and the last page
function Arrow({ track, to, icon, name }) {
  if (!to) {
    return (
      <span className="lbicon" aria-hidden="true">
        <Icon name={icon} />
      </span>
    )
  }
  return (
    <Link className="lbicon" to={lessonPath(track, to.slug)} aria-label={`${name}: ${to.title}`}>
      <Icon name={icon} />
    </Link>
  )
}

// Why here: the cards at the end of the page lead to the same two places as the arrows. `item` is { slug, title, no }
export function Neighbour({ track, name, item }) {
  return (
    <Link className={name === 'Next' ? 'lnear lnext' : 'lnear'} to={lessonPath(track, item.slug)}>
      <small>{name}</small>
      <span>
        <span className="lno">{item.no}</span> <b>{item.title}</b>
      </span>
    </Link>
  )
}

// `group` is { title, items: [{ slug, title, short, no }] }, the list the open page belongs to; `isDone` takes a slug; `video` says whether the page has a video's place to go to
export function LessonBar({ track, video, slug, group, previous, next, finished, isDone, onDone }) {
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
    <nav className="lbar" aria-label="Article">
      <Link className="lbtrack" to={trackPath(track)}>
        {trackOf(track).title}
      </Link>
      <div className="lbmid" ref={middle}>
        <Arrow track={track} to={previous} icon="left" name="Previous" />
        <button type="button" className="lblist" aria-expanded={open} aria-controls="lb-pop" aria-label={`${group.title}: article ${group.items.findIndex((item) => item.slug === slug) + 1} of ${group.items.length}, show the list`} onClick={() => setOpen(!open)}>
          <Icon name="list" />
          <span>{group.title}</span>
          <small>{`${group.items.findIndex((item) => item.slug === slug) + 1}/${group.items.length}`}</small>
        </button>
        <Arrow track={track} to={next} icon="right" name="Next" />
        <div className="lbpop" id="lb-pop" hidden={!open}>
          <ol>
            {group.items.map((item) => (
              <li key={item.slug}>
                <Link className="litem" to={lessonPath(track, item.slug)} aria-current={item.slug === slug ? 'page' : undefined}>
                  <span className="lno">{item.no}</span>
                  <span>{item.short ?? item.title}</span>
                  {isDone(item.slug) && (
                    <em>
                      <Icon name="check" />
                      <span className="sr">Done</span>
                    </em>
                  )}
                </Link>
              </li>
            ))}
          </ol>
          <Link className="lhome" to={trackPath(track)}>
            All articles
          </Link>
        </div>
      </div>
      <div className="lbend">
        <span className="lbnote" role="status">
          {note}
        </span>
        {video && (
          <button type="button" className="lbvideo" onClick={toVideo}>
            <Icon name="play" />
            Video
          </button>
        )}
        <button type="button" className="lbicon" aria-label="Share this article" onClick={share}>
          <Icon name="link" />
        </button>
        {/* Why not disabled once done: a disabled button would drop the keyboard's focus */}
        <button type="button" className={finished ? 'lbicon on' : 'lbicon'} aria-label={finished ? 'Done' : 'Mark as done'} aria-disabled={finished} onClick={() => finished || onDone()}>
          <Icon name="check" />
        </button>
        <Link className="btn primary" to={next ? lessonPath(track, next.slug) : trackPath(track)}>
          {next ? 'Next' : 'All articles'}
          <Icon name="right" />
        </Link>
      </div>
    </nav>
  )
}
