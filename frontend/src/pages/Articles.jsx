import { useEffect, useRef } from 'react'
import { Link, navigate } from '../router.js'
import { reducedMotion } from '../world/view-pref.js'
import { useContent } from '../content.jsx'
import { useProgress } from '../progress.jsx'
import { SECTIONS, lessonPath, sectionById, sectionPath, swipeTarget } from '../learn/sections.js'
import { isNew, splitTitle } from '../learn/order.js'
import { Loading, ErrorBox, EmptyState } from '../ui.jsx'

// The two-line headline and the lead of each section (copy from tech.katta.cc's learn page, worded for what this API holds)
const HEAD = {
  concepts: ['The ideas every design is built from', 'Each is a full article to read, with the problems that use it beside it.'],
  components: ['The tools interviewers name', 'What each is for, where it stops, and when to pick it.'],
  'interview-questions': ['How to answer, and the answers', 'How to answer a design question, and the written answer to each problem. Solve it first, then read how it is done.'],
  'real-systems': ['How apps you use are built', 'Real products, part by part.'],
}

// One numbered lesson row: done tick, number (group.item), the title split into a bold and a muted part, the dek, minutes, "New".
// Reading `read` from the shared progress means no row makes a request.
const LessonRow = ({ info, read, now }) => {
  const a = info.article
  const [head, rest] = splitTitle(a.title)
  return (
    <li>
      <Link className={`lesson${read ? ' done' : ''}`} to={lessonPath(a)}>
        <span className="st" role="img" aria-label={read ? 'Done' : 'Not started'}>{read ? '✓' : ''}</span>
        <span className="l-n mono">{info.no}</span>
        <span className="l-main">
          <b>{head}{rest && <span className="muted"> {rest}</span>}</b>
          <span className="l-dek">{a.dek}</span>
        </span>
        <span className="l-meta mono">
          {isNew(a.updated, now) && <span className="new">New</span>}
          {a.readingMinutes} min
        </span>
      </Link>
    </li>
  )
}

// /learn and /learn/:section (FRONTEND.md 3.5): breadcrumb, two-line headline, lead, section tabs with counts, a jump nav when the
// section has more than one group, and the numbered lessons by group. One shared list, so changing section makes no request.
export const Articles = ({ section }) => {
  const { articles, learn } = useContent()
  const { progress } = useProgress()
  const meta = sectionById(section)
  const groups = learn.sections.get(section) || []
  // "now" once per render: every row's New tag is judged against the same instant
  const now = Date.now()
  const [headline, lead] = HEAD[section]

  // Swipe sideways on the list to change section (phones; FRONTEND.md 3.5). Pointer events, and only for touch and pen: a mouse drag there is text selection.
  // The decision (threshold, vertical scrolls ignored) is swipeTarget's; this only remembers where the finger went down.
  const start = useRef(null)
  const onPointerDown = (e) => {
    start.current = e.pointerType === 'mouse' ? null : { x: e.clientX, y: e.clientY, t: e.timeStamp }
  }
  const onPointerUp = (e) => {
    const s = start.current
    start.current = null
    const to = s && swipeTarget(section, e.clientX - s.x, e.clientY - s.y, e.timeStamp - s.t)
    if (to) navigate(sectionPath(to))
  }
  // a cancelled gesture is the browser taking over for a vertical scroll, so it must not count as a swipe
  const onPointerCancel = () => { start.current = null }

  // the tab of the section now shown is brought into view in the sideways row (a swipe can land on a tab that was off screen); nearest keeps the page where it is
  const tabs = useRef(null)
  useEffect(() => {
    const tab = tabs.current && tabs.current.querySelector('[aria-current]')
    if (tab && tab.scrollIntoView) tab.scrollIntoView({ block: 'nearest', inline: 'center', behavior: reducedMotion() ? 'auto' : 'smooth' })
  }, [section])

  return (
    <div className="page" style={{ '--acc': `var(--${meta.colour})` }}>
      <nav className="crumbs mono" aria-label="Breadcrumb">
        <Link to="/home">Home</Link><span aria-hidden="true">/</span><Link to="/learn">Learn</Link><span aria-hidden="true">/</span><span aria-current="page">{meta.name}</span>
      </nav>
      {/* No <br /> between the spans: landing.css makes each one a block, so a break would add a blank line */}
      <h1 className="headline"><span className="thin">{meta.name}</span><span className="heavy">{headline}</span></h1>
      <p className="lead">{lead}</p>
      {/* a link row, not tabs: each section is its own address, and on phones it scrolls sideways */}
      <nav className="tabs-row" aria-label="Sections" ref={tabs}>
        {SECTIONS.map((s) => (
          <Link key={s.id} to={sectionPath(s.id)} aria-current={s.id === section ? 'page' : undefined}>
            {s.name}<span className="mono">{[...(learn.sections.get(s.id) || [])].reduce((n, g) => n + g.items.length, 0)}</span>
          </Link>
        ))}
      </nav>
      {groups.length > 1 && (
        <nav className="jump" aria-label="Groups">
          {groups.map((g) => <a key={g.key} href={`#g-${g.key}`} onClick={(e) => { e.preventDefault(); document.getElementById(`g-${g.key}`)?.scrollIntoView({ block: 'start' }) }}>{g.label}</a>)}
        </nav>
      )}
      {/* the swipe area: the lists and what stands in for them; touch-action keeps the vertical scroll the browser's own */}
      <div className="swipe-area" onPointerDown={onPointerDown} onPointerUp={onPointerUp} onPointerCancel={onPointerCancel}>
      {articles.loading && !articles.data && <Loading what="Loading articles" rows={6} />}
      {articles.error && <ErrorBox error={articles.error} onRetry={articles.retry} />}
      {articles.data && groups.length === 0 && <EmptyState title="Nothing in this section yet.">Articles appear here as they are published. <Link to="/learn">See the other sections</Link>.</EmptyState>}
      {groups.map((g) => (
        <section className="track-block" id={`g-${g.key}`} key={g.key} aria-label={g.label}>
          {groups.length > 1 && <div className="track-head"><h2>{g.label}</h2></div>}
          <ol className="lessons">
            {g.items.map((info) => <LessonRow key={info.article.slug} info={info} read={Boolean(progress.articles[info.article.slug])} now={now} />)}
          </ol>
        </section>
      ))}
      </div>
    </div>
  )
}
