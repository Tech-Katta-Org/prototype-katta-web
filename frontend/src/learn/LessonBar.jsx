// LessonBar: the fixed bar at the bottom of an article (FRONTEND.md 3.6): the section, "3 / 8 in <group>" with the group's lessons,
// previous / next in site order, Share and "Mark complete & next". It sits above the phone tab bar and beside the sidebar (CSS).
import { useRef, useState } from 'react'
import * as api from '../api.js'
import { useAuth } from '../auth.jsx'
import { errorText } from '../hooks.js'
import { useProgress } from '../progress.jsx'
import { Link, navigate } from '../router.js'
import { requestSignIn } from '../shell/AccountControl.jsx'
import { lessonPath, sectionById, sectionPath } from './sections.js'
import { splitTitle } from './order.js'

export const LessonBar = ({ info, groupItems }) => {
  const { user } = useAuth()
  const { progress, setLocal } = useProgress()
  const [listOpen, setListOpen] = useState(false)
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const timer = useRef(0)
  const slug = info.article.slug
  const read = Boolean(progress.articles[slug])
  const section = sectionById(info.section)

  // short feedback that clears itself; polite live region so a screen reader hears "Link copied"
  const say = (text, ms = 2500) => {
    setNote(text)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setNote(''), ms)
  }

  const share = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href)
      say('Link copied')
    } catch {
      // no clipboard (an insecure page, a blocked permission): say so instead of pretending
      say('Could not copy the link')
    }
  }

  // signed out the tick has nowhere to go, so the click opens sign-in (the work of reading is not lost: nothing was typed)
  const complete = async () => {
    if (!user) {
      requestSignIn()
      return
    }
    setBusy(true)
    try {
      if (!read) setLocal('articles', slug, await api.putArticleRead(slug))
      if (info.next) navigate(lessonPath(info.next.article))
      else say('Done. That was the last lesson.')
    } catch (err) {
      say(errorText(err), 5000)
    }
    setBusy(false)
  }

  return (
    <div className="lesson-bar" role="region" aria-label="Lesson controls">
      <Link to={sectionPath(info.section)} className="lb-sec">{section.name}</Link>
      <div className="lb-group">
        <button type="button" className="btn ghost sm" aria-expanded={listOpen} aria-controls="lb-list" onClick={() => setListOpen(!listOpen)}>
          {info.pos} / {info.groupCount}<span className="lb-in"> in {info.groupLabel}</span>
        </button>
        {listOpen && (
          <ol id="lb-list" className="lb-list" aria-label={`${info.groupLabel}: lessons`}>
            {groupItems.map((g) => (
              <li key={g.article.slug}>
                <Link to={lessonPath(g.article)} aria-current={g.article.slug === slug ? 'page' : undefined} onClick={() => setListOpen(false)}>
                  <span className="mono">{g.no}</span> {splitTitle(g.article.title)[0]}
                  {progress.articles[g.article.slug] && <span className="tk" role="img" aria-label="Done">✓</span>}
                </Link>
              </li>
            ))}
          </ol>
        )}
      </div>
      <span className="grow" />
      <span className="lb-note small" role="status">{note}</span>
      <button type="button" className="btn ghost sm" disabled={!info.prev} aria-label={info.prev ? `Previous: ${info.prev.article.title}` : 'Previous lesson'} onClick={() => info.prev && navigate(lessonPath(info.prev.article))}>‹</button>
      <button type="button" className="btn ghost sm" disabled={!info.next} aria-label={info.next ? `Next: ${info.next.article.title}` : 'Next lesson'} onClick={() => info.next && navigate(lessonPath(info.next.article))}>›</button>
      <button type="button" className="btn ghost sm" onClick={share}>Share</button>
      <button type="button" className="btn primary sm" onClick={complete} disabled={busy}>{read ? 'Next lesson' : 'Mark complete & next'}</button>
    </div>
  )
}
