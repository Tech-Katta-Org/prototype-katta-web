// LessonBar: the bar fixed to the bottom of an article, as tech.katta.cc's lesson bar (FRONTEND.md 3.6): the section, the previous /
// next arrows around "<group> 3/8" (which opens the group's lessons above the bar), Video, Share, the done tick and Next. Beside the
// sidebar on wide screens; on phones it takes the tab bar's place (CSS, body.has-lesson-bar). The actions it and the page's own
// "Mark complete" button share live in useLessonActions, so there is one place that decides what a tick does.
import { useEffect, useRef, useState } from 'react'
import * as api from '../api.js'
import { useAuth } from '../auth.jsx'
import { errorText } from '../hooks.js'
import { useProgress } from '../progress.jsx'
import { Link, navigate } from '../router.js'
import { requestSignIn } from '../shell/AccountControl.jsx'
import { lessonPath, sectionById, sectionPath } from './sections.js'
import { splitTitle } from './order.js'
import { uiScale } from '../scale.js'

const reduced = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches

// what a tick does: signed out it opens sign-in (nothing typed is lost, so nothing is blocked); signed in it saves the read mark.
// complete = tick, then on to the next lesson after the burst (at once with reduced motion); share = the share sheet or the link copied.
// `next` is the next lesson of this section (the pager's), null on the last one.
export const useLessonActions = (slug, next) => {
  const { user } = useAuth()
  const { progress, setLocal } = useProgress()
  const [note, setNote] = useState('')
  const [burst, setBurst] = useState(0)
  const timer = useRef(0)
  const read = Boolean(progress.articles[slug])
  // a timer left running would set state on a page that has gone
  useEffect(() => () => clearTimeout(timer.current), [])

  const say = (text, ms = 2300) => {
    setNote(text)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setNote(''), ms)
  }
  const markDone = async () => {
    if (!user) {
      requestSignIn()
      return false
    }
    if (read) return true
    try {
      setLocal('articles', slug, await api.putArticleRead(slug))
      say('Marked complete')
      return true
    } catch (err) {
      say(errorText(err), 5000)
      return false
    }
  }
  const complete = async (to) => {
    const was = read
    if (!(await markDone())) return
    if (!was && !reduced()) setBurst((n) => n + 1)
    // the burst needs its 0.7 s before the page goes; a lesson that was already done leaves at once
    setTimeout(() => navigate(next ? lessonPath(next.article) : to), was || reduced() ? 0 : 700)
  }
  const share = async () => {
    const url = window.location.href
    try {
      if (navigator.share) await navigator.share({ title: document.title, url })
      else {
        await navigator.clipboard.writeText(url)
        say('Copied the link')
      }
    } catch {
      // the sheet was closed, or there is no clipboard (a blocked permission): nothing to report
    }
  }
  return { read, note, burst, markDone, complete, share }
}

const Arrow = ({ d }) => (
  <svg viewBox="0 0 24 24" style={{ width: '1.125rem', height: '1.125rem' }} aria-hidden="true"><path d={d} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
)
const PLAY = <svg viewBox="0 0 24 24" style={{ width: '1.375rem', height: '1.375rem' }} aria-hidden="true"><path d="M8.5 5.5v13l11-6.5z" fill="currentColor" /></svg>

export const LessonBar = ({ info, prev, next, groupItems, actions, colour }) => {
  const { progress } = useProgress()
  const [open, setOpen] = useState(false)
  const barRef = useRef(null)
  const slug = info.article.slug
  const section = sectionById(info.section)
  const to = sectionPath(info.section)

  // Escape and a click outside close the list, as on tech.katta.cc; focus returns to the button on Escape
  useEffect(() => {
    if (!open) return undefined
    const away = (e) => { if (barRef.current && !barRef.current.contains(e.target)) setOpen(false) }
    document.addEventListener('click', away)
    return () => document.removeEventListener('click', away)
  }, [open])
  const onKey = (e) => {
    if (e.key === 'Escape' && open) {
      e.stopPropagation()
      setOpen(false)
      barRef.current?.querySelector('.lb-list')?.focus()
    }
  }
  const goVideo = (e) => {
    e.preventDefault()
    const v = document.getElementById('video')
    if (v) window.scrollTo({ top: v.getBoundingClientRect().top + window.scrollY - 90 * uiScale(), behavior: 'smooth' })
  }

  return (
    <nav className="lesson-bar" aria-label="Lesson" ref={barRef} onKeyDown={onKey}>
      <Link to={to} className="lb-sec"><i className="sq" style={{ '--c': `var(--${colour})` }} aria-hidden="true" />{section.name}</Link>
      <div className="lb-mid">
        {prev
          ? <Link className="lb-arrow" to={lessonPath(prev.article)} aria-label={`Previous: ${prev.article.title}`} title="Previous"><Arrow d="M15 6l-6 6 6 6" /></Link>
          : <span className="lb-arrow" aria-hidden="true"><Arrow d="M15 6l-6 6 6 6" /></span>}
        <button type="button" className="lb-list" aria-expanded={open} aria-controls="lb-pop" aria-label={`${info.groupLabel}: lesson ${info.pos} of ${info.groupCount}. Show the lessons`} onClick={() => setOpen(!open)}>
          <svg viewBox="0 0 24 24" style={{ width: '1.0rem', height: '1.0rem' }} aria-hidden="true"><path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
          <span className="lb-g">{info.groupLabel}</span><small className="mono">{info.pos}/{info.groupCount}</small>
        </button>
        {next
          ? <Link className="lb-arrow" to={lessonPath(next.article)} aria-label={`Next: ${next.article.title}`} title="Next"><Arrow d="M9 6l6 6-6 6" /></Link>
          : <span className="lb-arrow" aria-hidden="true"><Arrow d="M9 6l6 6-6 6" /></span>}
      </div>
      <div className="lb-end">
        <a className="lb-video" href="#video" onClick={goVideo}>{PLAY}Video</a>
        <button type="button" className="lb-icon" onClick={actions.share} aria-label="Share this lesson" title="Share">
          <svg viewBox="0 0 24 24" style={{ width: '1.125rem', height: '1.125rem' }} aria-hidden="true"><path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1.2 1.2M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1.2-1.2" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
        </button>
        <button type="button" className={`lb-icon lb-done${actions.read ? ' on' : ''}`} onClick={actions.markDone} aria-label={actions.read ? 'Done' : 'Mark done'} title={actions.read ? 'Done' : 'Mark done'} aria-disabled={actions.read ? 'true' : undefined}>
          <svg viewBox="0 0 24 24" style={{ width: '1.125rem', height: '1.125rem' }} aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </button>
        {next
          ? <Link className="btn primary sm lb-next" to={lessonPath(next.article)}>Next <span aria-hidden="true">→</span></Link>
          : <Link className="btn primary sm lb-next" to={to}>All {section.name.toLowerCase()}</Link>}
      </div>
      <div className="lb-pop" id="lb-pop" hidden={!open}>
        <p className="mono">{info.groupLabel} · {info.groupCount} lessons</p>
        <ol>
          {groupItems.map((g) => (
            <li key={g.article.slug}>
              <Link to={lessonPath(g.article)} aria-current={g.article.slug === slug ? 'page' : undefined} onClick={() => setOpen(false)}>
                <span className="mono">{g.no}</span><span>{splitTitle(g.article.title, g.article.slug)[0]}</span>
                {progress.articles[g.article.slug] && <span className="tk" role="img" aria-label="Done">✓</span>}
              </Link>
            </li>
          ))}
        </ol>
        <Link className="lb-all" to={to}>All {section.name.toLowerCase()}<span aria-hidden="true">→</span></Link>
      </div>
    </nav>
  )
}
